// Generic GTFS-Realtime VehiclePositions poller. Covers every catalog feed that speaks GTFS-RT.

import GtfsRealtimeBindings from 'gtfs-realtime-bindings';
import { config } from '../config.ts';
import type { VehicleFix } from '../types.ts';
import type { AdapterContext, SourceAdapter } from './types.ts';
import { ingest } from '../predictions.ts';

const { FeedMessage, VehiclePosition } = GtfsRealtimeBindings.transit_realtime;
const STOPPED_AT = VehiclePosition.VehicleStopStatus.STOPPED_AT;

/** A feed whose header timestamp is older than this is reported as stale. */
const STALE_AFTER_S = 180;

export function gtfsRtAdapter(): SourceAdapter {
  let timer: NodeJS.Timeout | null = null;
  let stopped = false;
  let etag: string | null = null, lastModified: string | null = null;
  let failures = 0, polls = 0, lastPoll = 0, inFlight = false;
  let ctxRef: AdapterContext | null = null;

  async function poll(ctx: AdapterContext) {
    if (stopped || inFlight) return;
    // A rate-limited key: wait for room in its budget rather than overspend it.
    const wait = ctx.budget?.wait() ?? 0;
    if (wait > 0) {
      ctx.health({ detail: `waiting for room in its key's budget (${ctx.budget!.label})` });
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => poll(ctx), wait * 1000);
      return;
    }
    ctx.budget?.spend();
    inFlight = true;
    lastPoll = Date.now();
    const rt = ctx.source;
    const url = ctx.url;
    const headers: Record<string, string> = { 'User-Agent': config.userAgent, ...ctx.headers };
    if (etag) headers['If-None-Match'] = etag;
    if (lastModified) headers['If-Modified-Since'] = lastModified;
    const base = Math.max(ctx.intervalS(), rt.minIntervalS ?? 0);
    let next = base;
    polls++;
    try {
      const res = await fetch(url, { headers, signal: AbortSignal.timeout(20_000) });
      if (res.status === 304) {
        ctx.health({ lastPoll: Date.now() / 1000, polls });
      } else if (!res.ok) {
        failures++;
        // Back off on rate limiting and server errors, with jitter, up to 5 minutes.
        next = Math.min(300, base * 2 ** Math.min(failures, 5)) * (0.8 + Math.random() * 0.4);
        const ra = Number(res.headers.get('retry-after'));
        if (ra > 0) next = Math.max(next, ra);
        ctx.health({ state: res.status === 401 || res.status === 403 ? 'no-key' : 'http-error', detail: `HTTP ${res.status}`, lastPoll: Date.now() / 1000, polls, failures });
      } else {
        etag = res.headers.get('etag');
        lastModified = res.headers.get('last-modified');
        const buf = new Uint8Array(await res.arrayBuffer());
        let msg;
        try { msg = FeedMessage.decode(buf); } catch (e) {
          failures++;
          ctx.health({ state: 'decode-error', detail: (e as Error).message.slice(0, 120), lastPoll: Date.now() / 1000, polls, failures });
          return;
        }
        failures = 0;
        const now = Date.now() / 1000;
        const headerTs = Number(msg.header.timestamp ?? 0) || now;
        // Feeds that send predictions alongside positions: keep them for departures.
        if (msg.entity.some((e) => e.tripUpdate)) ingest(ctx.feed.id, ctx.source.id, msg.entity, Math.min(now, headerTs));
        const fixes: VehicleFix[] = [];
        // Upcoming stops per trip, for vehicles reported by progress rather than position.
        const upcoming = new Map<string, [string, number][]>();
        for (const e of msg.entity) {
          const t = e.tripUpdate;
          if (!t?.trip?.tripId || e.isDeleted) continue;
          const next: [string, number][] = [];
          for (const u of t.stopTimeUpdate ?? []) {
            const at = Number(u.arrival?.time ?? u.departure?.time ?? 0);
            if (!u.stopId || !at || at < now - 60) continue;
            next.push([u.stopId, at]);
            if (next.length === 3) break;
          }
          if (next.length) upcoming.set(t.trip.tripId, next);
        }
        for (const e of msg.entity) {
          const v = e.vehicle;
          if (!v || e.isDeleted) continue;
          if (!v.position) {
            // No coordinates: place it by its last stop and upcoming arrivals, if the feed gives them.
            const tripId = v.trip?.tripId || undefined;
            const next = tripId ? upcoming.get(tripId) : undefined;
            const at = v.currentStatus === STOPPED_AT && v.stopId ? v.stopId : undefined;
            if (!next && !at) continue;
            fixes.push({
              feed: ctx.feed.id,
              // Entity ids in such feeds are often per-message; the trip is the stable identity.
              vid: (ctx.feed.realtime!.length > 1 ? ctx.source.id + '/' : '') + (v.vehicle?.id || tripId || e.id),
              label: v.vehicle?.label || undefined, tripId, routeId: v.trip?.routeId || undefined,
              directionId: v.trip?.directionId ?? undefined, lat: NaN, lon: NaN, ts: Math.min(now, headerTs),
              stopId: v.stopId || undefined, stopped: !!at && (!next || next[0][0] === at),
              progress: { at, atTs: Number(v.timestamp ?? 0) || undefined, next: next ?? [] },
            });
            continue;
          }
          const { latitude: lat, longitude: lon } = v.position;
          if (!Number.isFinite(lat) || !Number.isFinite(lon) || (lat === 0 && lon === 0)) continue;
          fixes.push({
            feed: ctx.feed.id,
            vid: (ctx.feed.realtime!.length > 1 ? ctx.source.id + '/' : '') + (v.vehicle?.id || e.id),
            label: v.vehicle?.label || undefined,
            tripId: v.trip?.tripId || undefined,
            routeId: v.trip?.routeId || undefined,
            directionId: v.trip?.directionId ?? undefined,
            lat, lon,
            bearing: v.position.bearing ?? undefined,
            speed: v.position.speed ?? undefined,
            ts: Math.min(now, Number(v.timestamp ?? 0) || headerTs),
            stopId: v.stopId || undefined,
            stopped: v.currentStatus === STOPPED_AT,
          });
        }
        const age = Math.max(0, now - headerTs);
        ctx.emit(fixes, true);
        ctx.health({
          state: age > STALE_AFTER_S ? 'stale' : fixes.length ? 'ok' : 'empty',
          detail: undefined, lastOk: now, lastPoll: now, headerAge: Math.round(age), vehicles: fixes.length, polls, failures,
        });
      }
    } catch (e) {
      failures++;
      next = Math.min(300, base * 2 ** Math.min(failures, 5)) * (0.8 + Math.random() * 0.4);
      ctx.health({ state: 'network-error', detail: (e as Error).message.slice(0, 120), lastPoll: Date.now() / 1000, polls, failures });
    } finally {
      inFlight = false;
      if (!stopped) { if (timer) clearTimeout(timer); timer = setTimeout(() => poll(ctx), next * 1000); }
    }
  }

  return {
    kind: 'gtfs-rt',
    start(ctx) {
      ctxRef = ctx;
      // Spread first polls so hundreds of feeds don't fire at once.
      timer = setTimeout(() => poll(ctx), Math.random() * (ctx.startSpreadS ?? 15) * 1000);
    },
    stop() { stopped = true; if (timer) clearTimeout(timer); },
    poke() {
      // Poll now unless we just did (never faster than the normal interval).
      // Never faster than the normal interval or the feed's own minimum (e.g. a key's rate limit).
      const minS = Math.max(config.pollIntervalS, ctxRef?.source.minIntervalS ?? 0);
      if (!ctxRef || stopped || inFlight || Date.now() - lastPoll < minS * 1000) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => poll(ctxRef!), 0);
    },
  };
}

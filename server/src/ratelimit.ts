// Request budgets for API keys with a rate limit (Swiftly: 100 requests per 15 minutes for all
// of its ~50 feeds together; 511 SF Bay: 60 an hour). Every source using a key shares its
// budget: places someone is watching get most of it, the rest rotate slowly through what's left.
// Requests are logged to disk, so restarting the server can't overspend a window.

import fs from 'node:fs';
import path from 'node:path';
import { config } from './config.ts';

/** Known limits by key variable (requests / seconds). Override with <VAR>_RATE=100/900. */
const KNOWN: Record<string, string> = {
  KEY_API_GOSWIFT_LY: '100/900',
  KEY_API_511_ORG: '60/3600',
};
/** Spend at most this share of a limit (clock skew, a stray retry). */
const SAFETY = 0.92;
/** Share of the budget for watched places when some are watched (the rest keeps the others alive). */
const WATCHED_SHARE = 0.7;

export interface Budgeted { watched(): boolean }

export class KeyBudget {
  private log: number[] = [];
  private readonly sources = new Set<Budgeted>();
  private readonly file: string;
  private saveTimer: NodeJS.Timeout | null = null;

  constructor(readonly env: string, readonly max: number, readonly windowS: number) {
    this.file = path.join(config.cacheDir, 'ratelimit', `${env}.json`);
    try { this.log = JSON.parse(fs.readFileSync(this.file, 'utf8')); } catch { this.log = []; }
    this.prune(Date.now());
  }

  get label() { return `${this.max} requests per ${this.windowS >= 3600 ? `${this.windowS / 3600} h` : `${this.windowS / 60} min`}`; }

  add(s: Budgeted) { this.sources.add(s); }

  private prune(now: number) {
    const from = now - this.windowS * 1000;
    while (this.log.length && this.log[0] < from) this.log.shift();
  }

  /** Seconds until a request may be made (0: now). */
  wait(now = Date.now()): number {
    this.prune(now);
    if (this.log.length < Math.floor(this.max * SAFETY)) return 0;
    return Math.max(1, (this.log[0] + this.windowS * 1000 - now) / 1000);
  }

  spend(now = Date.now()) {
    this.log.push(now);
    if (!this.saveTimer) this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      fs.mkdirSync(path.dirname(this.file), { recursive: true });
      fs.writeFileSync(this.file, JSON.stringify(this.log));
    }, 2000);
  }

  /** How often a source should poll now, given how many share the budget and who is watched. */
  intervalFor(s: Budgeted): number {
    const rate = (this.max * SAFETY) / this.windowS; // requests per second
    let watched = 0;
    for (const x of this.sources) if (x.watched()) watched++;
    const idle = this.sources.size - watched;
    if (s.watched()) return Math.max(config.pollIntervalS, watched / (rate * (idle ? WATCHED_SHARE : 1)));
    return Math.max(config.idlePollIntervalS, idle / (rate * (watched ? 1 - WATCHED_SHARE : 1)));
  }

  /** The slowest a source on this key polls while nobody watches it (for how long counts hold). */
  idleIntervalS(): number {
    const rate = (this.max * SAFETY) / this.windowS;
    return Math.max(config.idlePollIntervalS, this.sources.size / (rate * (1 - WATCHED_SHARE)));
  }
}

const budgets = new Map<string, KeyBudget | null>();

/** The budget for a key variable, if it has a known or configured limit. */
export function budgetFor(env: string): KeyBudget | null {
  if (budgets.has(env)) return budgets.get(env)!;
  const spec = process.env[`${env}_RATE`] ?? KNOWN[env];
  const m = spec?.match(/^\s*(\d+)\s*\/\s*(\d+)\s*$/);
  const b = m ? new KeyBudget(env, Number(m[1]), Number(m[2])) : null;
  budgets.set(env, b);
  return b;
}

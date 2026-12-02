// Curated cities: feeds checked by hand (licence wording, the best static/realtime pairing,
// filters for national feeds, non-GTFS-RT sources). Everything else is discovered from the
// Mobility Database catalog (catalog/mobilitydb.ts); the `mdb` ids here tell discovery which
// catalog entries these already cover.

import { config } from '../config.ts';
import type { CityDef } from '../types.ts';

const ENTUR_HEADERS = { 'ET-Client-Name': 'afterglow-transit-map' };

/** Curated cities whose required API keys are set. */
export function cityDefs(): CityDef[] {
  return allCityDefs().filter((c) => (c.requires ?? []).every((env) => config.key(env)));
}

/** Every curated city, including those whose keys aren't set (for KEYS.md). */
export function allCityDefs(): CityDef[] {
  return [
    {
      source: 'curated',
      id: 'boston', name: 'Boston', country: 'United States', tz: 'America/New_York',
      origin: { lon: -71.0589, lat: 42.3601 },
      feeds: [{
        id: 'mbta', agency: 'MBTA',
        mdb: ['437', '1602'],
        static: 'https://cdn.mbta.com/MBTA_GTFS.zip',
        realtime: [{ id: 'mbta', kind: 'gtfs-rt', url: 'https://cdn.mbta.com/realtime/VehiclePositions.pb' }],
        predictions: [{ id: 'mbta-tu', kind: 'gtfs-rt', url: 'https://cdn.mbta.com/realtime/TripUpdates.pb' }],
        license: { name: 'MBTA Developers License Agreement', url: 'https://www.mass.gov/files/documents/2017/10/27/develop_license_agree_0.pdf' },
        attribution: 'Massachusetts Bay Transportation Authority',
      }],
    },
    {
      source: 'curated',
      id: 'toronto', name: 'Toronto', country: 'Canada', tz: 'America/Toronto',
      origin: { lon: -79.3832, lat: 43.6532 },
      feeds: [
        {
          id: 'ttc', agency: 'TTC',
          mdb: ['2253', '2140'],
          // The surface (bus and streetcar) schedule published to match the TTC's realtime feed.
          static: 'https://ckan0.cf.opendata.inter.prod-toronto.ca/dataset/bd4809dd-e289-4de8-bbde-c5c00dafbf4f/resource/28514055-d011-4ed7-8bb0-97961dfe2b66/download/SurfaceGTFS.zip',
          realtime: [{ id: 'ttc', kind: 'gtfs-rt', url: 'https://bustime.ttc.ca/gtfsrt/vehicles' }],
          predictions: [{ id: 'ttc-tu', kind: 'gtfs-rt', url: 'https://bustime.ttc.ca/gtfsrt/trips' }],
          license: { name: 'Open Government Licence – Toronto', url: 'https://open.toronto.ca/open-data-licence/' },
          attribution: 'Toronto Transit Commission',
          legend: 'Contains information licensed under the Open Government Licence – Toronto.',
        },
        {
          id: 'ttc-subway', agency: 'TTC',
          static: 'https://ckan0.cf.opendata.inter.prod-toronto.ca/dataset/7795b45e-e65a-4465-81fc-c36b9dfff169/resource/cfb6b2b8-6191-41e3-bda1-b175c51148cb/download/opendata_ttc_schedules.zip',
          filter: { routeTypes: [1] },
          note: 'The TTC publishes no subway vehicle positions; subway trains are shown from the timetable.',
          license: { name: 'Open Government Licence – Toronto', url: 'https://open.toronto.ca/open-data-licence/' },
          attribution: 'Toronto Transit Commission',
          legend: 'Contains information licensed under the Open Government Licence – Toronto.',
        },
      ],
    },
    {
      source: 'curated',
      id: 'seattle', name: 'Seattle', country: 'United States', tz: 'America/Los_Angeles',
      origin: { lon: -122.3321, lat: 47.6062 },
      feeds: [
        {
          id: 'kcm', agency: 'King County Metro',
          mdb: ['267', '1330', '1542'],
          static: 'https://metro.kingcounty.gov/GTFS/google_transit.zip',
          realtime: [{ id: 'kcm', kind: 'gtfs-rt', url: 'https://s3.amazonaws.com/kcm-alerts-realtime-prod/vehiclepositions.pb' }],
          predictions: [{ id: 'kcm-tu', kind: 'gtfs-rt', url: 'https://s3.amazonaws.com/kcm-alerts-realtime-prod/tripupdates.pb' }],
          license: { name: 'King County transit data terms of use', url: 'https://kingcounty.gov/en/dept/metro/rider-tools/mobile-and-web-apps' },
          attribution: 'King County Metro',
          legend: 'Transit scheduling, geographic, and real-time data provided by permission of King County',
        },
        {
          id: 'sound-transit', agency: 'Sound Transit',
          mdb: ['268', '1552'],
          static: 'https://www.soundtransit.org/GTFS-rail/40_gtfs.zip',
          realtime: [{ id: 'sound-transit', kind: 'gtfs-rt', url: 'https://feeds.sound-transit.continuousgtfs.io/vehicle_positions.pb' }],
          predictions: [{ id: 'sound-transit-tu', kind: 'gtfs-rt', url: 'https://feeds.sound-transit.continuousgtfs.io/trip_updates.pb' }],
          license: { name: 'Sound Transit transit data terms of use', url: 'https://www.soundtransit.org/help-contacts/business-information/open-transit-data-otd/transit-data-terms-use' },
          attribution: 'Sound Transit',
        },
      ],
    },
    {
      source: 'curated',
      id: 'brisbane', name: 'Brisbane', country: 'Australia', tz: 'Australia/Brisbane',
      origin: { lon: 153.0251, lat: -27.4698 },
      feeds: [{
        id: 'seq', agency: 'Translink SEQ',
        mdb: ['668', '1700', '3048'],
        static: 'https://gtfsrt.api.translink.com.au/GTFS/SEQ_GTFS.zip',
        realtime: [{ id: 'seq', kind: 'gtfs-rt', url: 'https://gtfsrt.api.translink.com.au/api/realtime/SEQ/VehiclePositions' }],
        predictions: [{ id: 'seq-tu', kind: 'gtfs-rt', url: 'https://gtfsrt.api.translink.com.au/api/realtime/SEQ/TripUpdates' }],
        license: { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
        attribution: 'Translink (Queensland Government)',
      }],
    },
    {
      source: 'curated',
      id: 'helsinki', name: 'Helsinki', country: 'Finland', tz: 'Europe/Helsinki',
      origin: { lon: 24.9384, lat: 60.1699 },
      feeds: [{
        id: 'hsl', agency: 'HSL',
        mdb: ['865', '3229'],
        static: 'https://infopalvelut.storage.hsldev.com/gtfs/hsl.zip',
        realtime: [{ id: 'hsl', kind: 'hsl-mqtt', url: 'wss://mqtt.hsl.fi:443/', topic: '/hfp/v2/journey/ongoing/vp/#' }],
        predictions: [{ id: 'hsl-tu', kind: 'gtfs-rt', url: 'https://realtime.hsl.fi/realtime/trip-updates/v2/hsl' }],
        license: { name: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
        attribution: 'Helsinki Region Transport (HSL)',
      }],
    },
    {
      source: 'curated',
      id: 'amsterdam', name: 'Amsterdam', country: 'Netherlands', tz: 'Europe/Amsterdam',
      origin: { lon: 4.9041, lat: 52.3676 },
      feeds: [{
        id: 'ovapi', agency: 'OVapi (GVB, NS, Connexxion, EBS…)',
        mdb: ['1077', '1644', '1645', '1646'],
        // National feed, limited to every route that passes through the Amsterdam area.
        static: 'https://gtfs.ovapi.nl/nl/gtfs-nl.zip',
        filter: { bbox: [4.72, 52.27, 5.08, 52.44] },
        realtime: [{ id: 'ovapi', kind: 'gtfs-rt', url: 'https://gtfs.ovapi.nl/nl/vehiclePositions.pb' }],
        predictions: [{ id: 'ovapi-tu', kind: 'gtfs-rt', url: 'https://gtfs.ovapi.nl/nl/tripUpdates.pb' }],
        license: { name: 'CC0 1.0 (shapes: ODbL, © OpenStreetMap contributors)', url: 'https://gtfs.ovapi.nl/' },
        attribution: 'OVapi / NDOV Loket',
      }],
    },
    {
      source: 'curated',
      id: 'oslo', name: 'Oslo', country: 'Norway', tz: 'Europe/Oslo',
      origin: { lon: 10.7522, lat: 59.9139 },
      feeds: [{
        id: 'ruter', agency: 'Ruter',
        static: 'https://storage.googleapis.com/marduk-production/outbound/gtfs/rb_rut-aggregated-gtfs.zip',
        staticHeaders: ENTUR_HEADERS,
        predictions: [{ id: 'entur-tu', kind: 'gtfs-rt', url: 'https://api.entur.io/realtime/v1/gtfs-rt/trip-updates', headers: ENTUR_HEADERS }],
        note: 'Ruter publishes no open vehicle positions (checked Entur GTFS-RT, SIRI-VM and the vehicles API); shown from the timetable. Departures use Entur’s national trip updates.',
        license: { name: 'NLOD', url: 'https://data.norge.no/nlod/en/' },
        attribution: 'Ruter via Entur',
      }],
    },
    {
      // New York City subway. The MTA's realtime feeds report each train's progress (the station
      // it last stopped at, and predicted arrivals at the next ones), not coordinates; the server
      // places trains along the track from that timing (live.ts, byProgress). Keyless.
      source: 'curated',
      id: 'newyork', name: 'New York City', region: 'Subway', country: 'United States', tz: 'America/New_York',
      origin: { lon: -73.9497, lat: 40.7179 },
      feeds: [{
        id: 'nyct-subway', agency: 'MTA New York City Transit',
        mdb: ['516', '1630', '1631', '1632', '1633', '1634', '1635', '1636', '1637'],
        static: 'https://rrgtfsfeeds.s3.amazonaws.com/gtfs_subway.zip',
        realtime: [
          ['nyct-1234567s', 'gtfs', '1 2 3 4 5 6 7 S'], ['nyct-ace', 'gtfs-ace', 'A C E'], ['nyct-bdfm', 'gtfs-bdfm', 'B D F M'],
          ['nyct-g', 'gtfs-g', 'G'], ['nyct-jz', 'gtfs-jz', 'J Z'], ['nyct-nqrw', 'gtfs-nqrw', 'N Q R W'], ['nyct-l', 'gtfs-l', 'L'], ['nyct-si', 'gtfs-si', 'Staten Island Railway'],
        ].map(([id, path, lines]) => ({ id, kind: 'gtfs-rt' as const, url: `https://api-endpoint.mta.info/Dataservice/mtagtfsfeeds/nyct%2F${path}`, provider: `MTA subway (${lines})` })),
        license: { name: 'MTA data feed terms and conditions', url: 'https://www.mta.info/developers/terms-and-conditions' },
        attribution: 'MTA New York City Transit',
        // The MTA's terms: say the data was obtained from the MTA and is redistributed from our own
        // server, don't imply an MTA licence or that it's accurate or timely, flag possible lag.
        legend: 'Subway data obtained from the MTA and redistributed by this app’s own server; not provided or endorsed by the MTA. Positions between stations are estimated and may not be accurate or real time.',
      }],
    },
    {
      // Los Angeles: LA Metro's own bus and rail timetables, with live positions from Swiftly (one
      // free key covers both). The catalog links Swiftly's bus feed to the rail timetable, so
      // nothing matched; this pairs each feed with its own. Without the key it runs from the
      // timetables. Swiftly's limit (100 requests / 15 min for all its feeds) is shared through
      // the key's budget (ratelimit.ts).
      source: 'curated',
      id: 'losangeles', name: 'Los Angeles', region: 'LA Metro', country: 'United States', tz: 'America/Los_Angeles',
      origin: { lon: -118.2437, lat: 34.0522 },
      feeds: [
        ['lametro-bus', 'bus', 'gtfs_bus', 'weekly-updated-service', 'lametro', ['29', '1574', '1575']],
        ['lametro-rail', 'rail', 'gtfs_rail', 'master', 'lametro-rail', ['30']],
      ].map(([id, kind, repo, branch, agency, mdb]) => ({
        id: id as string, agency: `LA Metro ${kind}`,
        mdb: mdb as string[],
        static: `https://gitlab.com/LACMTA/${repo}/-/raw/${branch}/${repo}.zip`,
        staticAlt: `https://gitlab.com/LACMTA/${repo}/raw/master/${repo}.zip`,
        realtime: [{
          id: id as string, kind: 'gtfs-rt' as const, url: `https://api.goswift.ly/real-time/${agency}/gtfs-rt-vehicle-positions`,
          provider: `LA Metro ${kind} (via Swiftly)`,
          key: { env: 'KEY_API_GOSWIFT_LY', header: 'Authorization', info: 'https://goswift.ly/realtime-api-key' },
        }],
        // Trip updates for "Near you" departures (fetched only when asked, within the same budget).
        predictions: [{
          id: `${id}-tu`, kind: 'gtfs-rt' as const, url: `https://api.goswift.ly/real-time/${agency}/gtfs-rt-trip-updates`,
          provider: `LA Metro ${kind} predictions (via Swiftly)`,
          key: { env: 'KEY_API_GOSWIFT_LY', header: 'Authorization', info: 'https://goswift.ly/realtime-api-key' },
        }],
        // LA Metro publishes these openly (developer.metro.net) but names no licence; live positions
        // come through Swiftly's API licence.
        license: { name: 'LA Metro open GTFS; live positions via Swiftly', url: 'https://developer.metro.net/gtfs-schedule-data/' },
        attribution: 'Los Angeles County Metropolitan Transportation Authority',
      })),
    },
    {
      // The whole Bay Area from 511 SF Bay's regional feeds: one timetable and one realtime feed
      // covering ~38 agencies (Muni, BART, AC Transit, VTA, Caltrain, SamTrans, ferries…), with
      // operator-prefixed ids. Needs a free 511 key, whose default limit is 60 requests an hour,
      // so positions are polled every 75 s (48/hour) and the timetable once a day.
      source: 'curated',
      id: 'bayarea', name: 'San Francisco Bay Area', country: 'United States', tz: 'America/Los_Angeles',
      origin: { lon: -122.2711, lat: 37.6879 },
      requires: ['KEY_API_511_ORG'],
      feeds: [{
        id: '511-rg', agency: '511 SF Bay (regional)',
        // Catalog entries this supersedes: 511's per-agency feeds and the Bay Area agencies the
        // regional feed includes (Muni, Caltrain, Tri Delta, SMART, VINE, VTA, Emery Go-Round,
        // SF Bay Ferry, Marin Transit, Mountain View shuttle, AC Transit).
        mdb: ['2886', '1843', '54', '3053', '1974', '1976', '3222', '3224', '1288', '57', '2224', '3143', '2937', '2880', '2455'],
        static: 'https://api.511.org/transit/datafeeds?operator_id=RG',
        staticKey: { env: 'KEY_API_511_ORG', param: 'api_key' },
        realtime: [{
          id: '511-rg', kind: 'gtfs-rt', url: 'https://api.511.org/transit/vehiclepositions?agency=RG', minIntervalS: 75,
          key: { env: 'KEY_API_511_ORG', param: 'api_key', info: 'https://511.org/open-data/token' },
        }],
        license: { name: '511 Data Disseminator Agreement', url: 'https://511.org/sites/default/files/pdfs/511_Data_Agreement_Final.pdf' },
        attribution: 'Metropolitan Transportation Commission, 511 SF Bay',
        legend: 'Data provided by 511.org',
        legendUrl: 'https://511.org',
      }],
    },
  ];
}

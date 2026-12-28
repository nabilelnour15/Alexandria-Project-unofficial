// Trip planner logic, with no UI. Builds day plans that respect opening days, last entry
// and travel time, and re-times a plan after the visitor edits it.
//
// Visit lengths and travel times are this site's rough estimates; the UI says so.

import { placeById, places, plannable, type Interest, type Place, type Weekday } from '@/data/placesData';
import type { IsoDate } from './dates';

export type Pace = 'relaxed' | 'steady' | 'full';
export type Base = 'downtown' | 'stanley' | 'montaza' | 'cairo';

export interface TripOptions {
  /** First day. Without one, the plan ignores weekdays and Ramadan. */
  readonly start?: IsoDate;
  readonly days: number;
  readonly pace: Pace;
  readonly interests: readonly Interest[];
  readonly base: Base;
}

/** Place ids, one list per day. */
export type TripDays = readonly (readonly string[])[];

export const MAX_DAYS = 5;

export const paces: Record<Pace, { label: string; note: string; stops: number }> = {
  relaxed: { label: 'Relaxed', note: 'About 3 stops a day', stops: 3 },
  steady: { label: 'Steady', note: 'About 4 stops a day', stops: 4 },
  full: { label: 'Full', note: 'Up to 6 stops a day', stops: 6 },
};

export const bases: Record<Base, { label: string; note: string; at: readonly [number, number]; from: number; until: number }> = {
  downtown: { label: 'Downtown', note: 'Raml Station, Anfushi', at: [29.9003, 31.2008], from: 9 * 60, until: 19 * 60 },
  stanley: { label: 'Stanley or San Stefano', note: 'The middle of the Corniche', at: [29.9662, 31.2457], from: 9 * 60, until: 19 * 60 },
  montaza: { label: 'Montaza', note: 'Sidi Bishr and the east', at: [30.0179, 31.2883], from: 9 * 60, until: 19 * 60 },
  cairo: { label: 'Day trips from Cairo', note: 'Arriving at Misr Station', at: [29.9068, 31.1934], from: 10 * 60 + 30, until: 17 * 60 + 30 },
};

export interface Travel {
  readonly minutes: number;
  readonly km: number;
  readonly walk: boolean;
}

export interface Stop {
  readonly place: Place;
  readonly travel: Travel;
  readonly arrive: number;
  readonly leave: number;
  /** Why this stop doesn't work at this time, in words for the visitor. */
  readonly problem?: string;
}

export interface DayPlan {
  readonly date?: Date;
  readonly ramadan: boolean;
  readonly stops: readonly Stop[];
  /** Lunch follows this stop index; -1 means before the first stop. */
  readonly lunchAfter?: number;
  readonly lunchAt?: number;
  readonly lunch?: Place;
  readonly dinner?: Place;
  readonly home: Travel;
  readonly end: number;
}

const LUNCH_MINUTES = 60;
const LUNCH_FROM = 12 * 60 + 15;

const toMinutes = (time: string): number => {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
};

/** 575 -> "09:35" */
export const clock = (minutes: number): string =>
  `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(Math.round(minutes % 60)).padStart(2, '0')}`;

const roundUp5 = (n: number) => Math.ceil(n / 5) * 5;

type Point = readonly [number, number];

const straightKm = ([aLng, aLat]: Point, [bLng, bLat]: Point): number => {
  const rad = Math.PI / 180;
  const x = (bLng - aLng) * rad * Math.cos(((aLat + bLat) / 2) * rad);
  return Math.hypot(x, (bLat - aLat) * rad) * 6371;
};

/** Streets add about a third to the straight line. Walk under 1.2 km, otherwise a taxi in city traffic. */
export const travelBetween = (a: Point, b: Point): Travel => {
  const km = straightKm(a, b) * 1.35;
  const walk = km <= 1.2;
  return { km, walk, minutes: roundUp5(walk ? (km / 4.5) * 60 : 8 + (km / 20) * 60) };
};

const hijriMonth = (() => {
  try {
    return new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { month: 'numeric', timeZone: 'UTC' });
  } catch {
    return undefined;
  }
})();

/** By the Umm al-Qura calendar. Moon sighting can move the real start by a day. */
export const isRamadan = (date: Date): boolean => hijriMonth?.format(date) === '9';

/** The date of day `index` as a UTC midnight Date, or undefined when no start is set. */
export const dateOfDay = (start: IsoDate | undefined, index: number): Date | undefined => {
  if (!start) return undefined;
  const date = new Date(`${start}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return undefined;
  date.setUTCDate(date.getUTCDate() + index);
  return date;
};

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

const lastEntry = (place: Place, date: Date | undefined, ramadan: boolean): number => {
  const { hours } = place;
  if (!hours) return 22 * 60;
  const byDay = date && hours.lastEntryOn?.[date.getUTCDay() as Weekday];
  const last = toMinutes(byDay ?? hours.lastEntry);
  return ramadan && hours.ramadanLastEntry ? Math.min(last, toMinutes(hours.ramadanLastEntry)) : last;
};

const closedOn = (place: Place, date: Date | undefined): boolean =>
  !!date && !!place.hours?.closedOn?.includes(date.getUTCDay() as Weekday);

const nearest = (kind: Place['kind'], at: Point, skip?: Place): Place | undefined =>
  places
    .filter((p) => p.kind === kind && p !== skip)
    .sort((a, b) => straightKm(a.at, at) - straightKm(b.at, at))[0];

/** Puts times on an ordered list of places for one day. Never reorders or drops anything. */
export function timeDay(ids: readonly string[], options: TripOptions, index: number): DayPlan {
  const base = bases[options.base];
  const date = dateOfDay(options.start, index);
  const ramadan = !!date && isRamadan(date);
  const stops: Stop[] = [];
  let now = base.from;
  let here: Point = base.at;
  let lunchAfter: number | undefined;
  let lunchAt: number | undefined;

  const list = ids.map((id) => placeById.get(id)).filter((p): p is Place => !!p?.minutes);
  list.forEach((place, i) => {
    // Lunch goes before the first stop reached after midday.
    if (lunchAfter === undefined && now >= LUNCH_FROM) {
      lunchAfter = i - 1;
      lunchAt = now;
      now += LUNCH_MINUTES;
    }
    const travel = travelBetween(here, place.at);
    const open = place.hours ? toMinutes(place.hours.open) : 0;
    const reached = now + travel.minutes;
    const arrive = Math.max(reached, open);
    const last = lastEntry(place, date, ramadan);
    const problem = closedOn(place, date)
      ? `Closed on ${WEEKDAYS[date!.getUTCDay()]}`
      : arrive > last
        ? `You would arrive after last entry (${clock(last)})`
        : place.id === 'mursi' && date?.getUTCDay() === 5 && arrive < 14 * 60 && arrive + place.minutes! > 11 * 60 + 30
          ? 'Busy with Friday prayers around midday'
          : undefined;
    const leave = arrive + place.minutes!;
    stops.push({ place, travel, arrive, leave, problem });
    now = leave;
    here = place.at;
  });
  if (stops.length && lunchAfter === undefined && now >= LUNCH_FROM) {
    lunchAfter = stops.length - 1;
    lunchAt = now;
    now += LUNCH_MINUTES;
  }

  const lunchNear = lunchAfter === undefined ? undefined : (stops[lunchAfter]?.place.at ?? base.at);
  const lunch = lunchNear && nearest('food', lunchNear);
  const home = travelBetween(here, base.at);
  return {
    date,
    ramadan,
    stops,
    lunchAfter,
    lunchAt,
    lunch,
    dinner: stops.length ? nearest('food', here, lunch) : undefined,
    home,
    end: now + (stops.length ? home.minutes : 0),
  };
}

const works = (day: DayPlan, until: number): boolean => day.end <= until && day.stops.every((s) => !s.problem);

const travelTotal = (day: DayPlan): number => day.stops.reduce((sum, s) => sum + s.travel.minutes, day.home.minutes);

const scoreOf = (place: Place, wanted: ReadonlySet<Interest>): number => {
  const matches = place.interests?.filter((i) => wanted.has(i)).length ?? 0;
  // Nothing chosen means a first visit: rank by how essential a place is.
  if (wanted.size === 0) return (place.weight ?? 1) * 10;
  // Other places still count a little, so a day with room left is filled from nearby.
  return matches ? 14 + matches * 6 + (place.weight ?? 1) * 5 : (place.weight ?? 1) * 4;
};

/** The best feasible position for `id` in a day, or undefined when it doesn't fit. */
const bestInsert = (ids: readonly string[], id: string, options: TripOptions, index: number, until: number) => {
  let best: { ids: string[]; cost: number } | undefined;
  const before = travelTotal(timeDay(ids, options, index));
  for (let at = 0; at <= ids.length; at++) {
    const next = [...ids.slice(0, at), id, ...ids.slice(at)];
    const day = timeDay(next, options, index);
    if (!works(day, until)) continue;
    const waiting = day.stops.reduce((sum, s, i) => sum + Math.max(0, s.arrive - (day.stops[i - 1]?.leave ?? bases[options.base].from) - s.travel.minutes), 0);
    const cost = travelTotal(day) - before + waiting / 2;
    if (!best || cost < best.cost) best = { ids: next, cost };
  }
  return best;
};

/** Adds a place where it costs least travel, or at the end when it doesn't fit the day. */
export const insertPlace = (ids: readonly string[], id: string, options: TripOptions, index: number): string[] =>
  bestInsert(ids, id, options, index, bases[options.base].until)?.ids ?? [...ids, id];

/**
 * Builds a plan: each day starts from the best place still unused, then adds whatever gives
 * the most for the least extra travel, so days gather around one part of the city.
 */
export function buildTrip(options: TripOptions): string[][] {
  const wanted = new Set(options.interests);
  const { until } = bases[options.base];
  const limit = paces[options.pace].stops;
  const left = new Map(plannable.map((p) => [p.id, scoreOf(p, wanted)] as const));
  const days: string[][] = Array.from({ length: options.days }, () => []);

  // Seed days first, so the strongest places land on a day when they are open.
  const seeds = [...left].sort((a, b) => b[1] - a[1]);
  const usedAreas = new Set<string>();
  days.forEach((day, index) => {
    const fits = seeds.filter(([id]) => left.has(id) && bestInsert([], id, options, index, until));
    const pick = fits.find(([id]) => !usedAreas.has(placeById.get(id)!.area)) ?? fits[0];
    if (!pick) return;
    day.push(pick[0]);
    left.delete(pick[0]);
    usedAreas.add(placeById.get(pick[0])!.area);
  });

  for (;;) {
    let best: { index: number; ids: string[]; id: string; value: number } | undefined;
    days.forEach((ids, index) => {
      if (ids.length >= limit) return;
      for (const [id, score] of left) {
        const fit = bestInsert(ids, id, options, index, until);
        if (!fit) continue;
        const value = score - fit.cost * 0.6;
        if (!best || value > best.value) best = { index, ids: fit.ids, id, value };
      }
    });
    if (!best || best.value < -4) return days;
    days[best.index] = best.ids;
    left.delete(best.id);
  }
}

/** The plan as part of a link: "qaitbay.mursi_theatre.cavafy". */
export const encodeDays = (days: TripDays): string => days.map((d) => d.join('.')).join('_');

export const decodeDays = (value: string): string[][] =>
  value
    .split('_')
    .slice(0, MAX_DAYS)
    .map((d) => [...new Set(d.split('.'))].filter((id) => !!placeById.get(id)?.minutes));

/** Google Maps directions through the day's stops, in order. */
export const directionsUrl = (day: DayPlan): string => {
  const at = (p: Place) => `${p.at[1]},${p.at[0]}`;
  const stops = day.stops.map((s) => s.place);
  const params = new URLSearchParams({ api: '1', destination: at(stops[stops.length - 1]) });
  if (stops.length > 1) params.set('origin', at(stops[0]));
  if (stops.length > 2) params.set('waypoints', stops.slice(1, -1).map(at).join('|'));
  return `https://www.google.com/maps/dir/?${params}`;
};

/**
 * A clock time in Alexandria as UTC. The browser's time zone data knows Egypt's
 * summer time, which keeps time zone rules out of the calendar file.
 */
const cairoToUtc = (date: Date, minutes: number): Date => {
  const local = date.getTime() + minutes * 60_000;
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Cairo', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric',
  }).formatToParts(local);
  const n = (type: string) => Number(parts.find((p) => p.type === type)!.value);
  const shown = Date.UTC(n('year'), n('month') - 1, n('day'), n('hour'), n('minute'));
  return new Date(local - (shown - local));
};

/** An .ics calendar file. */
export function toCalendar(days: readonly DayPlan[]): string {
  const escape = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');
  const utc = (date: Date) => date.toISOString().replace(/[-:]|\.\d+/g, '');
  const stamp = (date: Date, minutes: number) => utc(cairoToUtc(date, minutes));
  const now = utc(new Date());
  const events = days.flatMap((day) =>
    day.date
      ? day.stops.map((s) => [
          'BEGIN:VEVENT',
          `UID:${stamp(day.date!, s.arrive)}-${s.place.id}@alexandria-unofficial`,
          `DTSTAMP:${now}`,
          `DTSTART:${stamp(day.date!, s.arrive)}`,
          `DTEND:${stamp(day.date!, s.leave)}`,
          `SUMMARY:${escape(s.place.name)}`,
          `GEO:${s.place.at[1]};${s.place.at[0]}`,
          ...(s.place.hours ? [`DESCRIPTION:${escape(s.place.hours.label)}`] : []),
          'END:VEVENT',
        ])
      : [],
  );
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Alexandria Digital Gateway (unofficial)//Trip planner//EN', ...events.flat(), 'END:VCALENDAR', ''].join('\r\n');
}

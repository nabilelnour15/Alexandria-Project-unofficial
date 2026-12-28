import { useSyncExternalStore } from 'react';
import { placeById, interests, type Interest } from '@/data/placesData';
import { bases, decodeDays, encodeDays, MAX_DAYS, paces, type Base, type Pace, type TripOptions } from './tripPlanner';
import type { IsoDate } from './dates';

/** A trip plan, kept only in this browser (localStorage) or in a link the visitor shares. */
export interface Trip {
  readonly options: TripOptions;
  readonly days: readonly (readonly string[])[];
}

const KEY = 'alexandria-trip';

export const tripToParams = ({ options, days }: Trip): URLSearchParams => {
  const params = new URLSearchParams();
  if (options.start) params.set('start', options.start);
  params.set('pace', options.pace);
  params.set('base', options.base);
  if (options.interests.length) params.set('likes', options.interests.join('.'));
  params.set('plan', encodeDays(days));
  return params;
};

/** A real day: 2027-02-31 has the right shape, but JavaScript would read it as 3 March. */
const isDate = (v: string | null): v is IsoDate => {
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const time = Date.parse(v);
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(v);
};

/** Reads a plan from a link or from storage. Anything unknown is dropped, so old links still open. */
export const tripFromParams = (params: URLSearchParams): Trip | null => {
  const plan = params.get('plan');
  if (plan === null) return null;
  const days = decodeDays(plan);
  const pace = params.get('pace') ?? '';
  const base = params.get('base') ?? '';
  const start = params.get('start');
  const likes = (params.get('likes') ?? '').split('.');
  return {
    days,
    options: {
      start: isDate(start) ? start : undefined,
      days: Math.min(MAX_DAYS, days.length),
      pace: Object.hasOwn(paces, pace) ? (pace as Pace) : 'steady',
      base: Object.hasOwn(bases, base) ? (base as Base) : 'downtown',
      interests: interests.map((i) => i.id).filter((id): id is Interest => likes.includes(id)),
    },
  };
};

const listeners = new Set<() => void>();
let cached: { raw: string | null; trip: Trip | null } | undefined;

/** Storage is blocked or full, so the plan lives in memory for this visit. */
let memoryOnly = false;

const read = (): Trip | null => {
  if (memoryOnly) return cached?.trip ?? null;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return cached?.trip ?? null;
  }
  if (cached?.raw !== raw) cached = { raw, trip: raw === null ? null : tripFromParams(new URLSearchParams(raw)) };
  return cached?.trip ?? null;
};

export const saveTrip = (trip: Trip | null): void => {
  const raw = trip && tripToParams(trip).toString();
  try {
    if (raw === null) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, raw);
    memoryOnly = false;
  } catch {
    memoryOnly = true;
  }
  cached = { raw, trip };
  listeners.forEach((l) => l());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
};

export const useSavedTrip = (): Trip | null => useSyncExternalStore(subscribe, read);

export const inTrip = (trip: Trip | null, id: string): boolean => !!trip?.days.some((d) => d.includes(id));

/** Adds a place to the emptiest day, starting a one-day plan if there is none. */
export const addToTrip = (trip: Trip | null, id: string): Trip | null => {
  if (!placeById.get(id)?.minutes || inTrip(trip, id)) return trip;
  if (!trip || trip.days.length === 0) {
    return { options: { days: 1, pace: 'steady', base: 'downtown', interests: [], ...trip?.options }, days: [[id]] };
  }
  const shortest = trip.days.reduce((best, d, i) => (d.length < trip.days[best].length ? i : best), 0);
  return { ...trip, days: trip.days.map((d, i) => (i === shortest ? [...d, id] : d)) };
};

let leftLink: string | undefined;

/**
 * Marks a shared link as left at once. The address bar catches up a moment later,
 * and until then a second quick edit must not start again from the link's old plan.
 */
export const leaveLink = (link: string | undefined): void => {
  leftLink = link;
  listeners.forEach((l) => l());
};

export const useLeftLink = (): string | undefined => useSyncExternalStore(subscribe, () => leftLink);

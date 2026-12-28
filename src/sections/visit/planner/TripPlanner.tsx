import { lazy, Suspense, useMemo, useRef, useState } from 'react';
import { CalendarPlus, Link2, Plus, Printer, Trash2, Undo2 } from 'lucide-react';
import RouteErrorBoundary from '@/components/RouteErrorBoundary';
import { climateData } from '@/data/visitData';
import { MONTHS } from '@/lib/dates';
import { bases, buildTrip, insertPlace, MAX_DAYS, timeDay, toCalendar, type TripOptions } from '@/lib/tripPlanner';
import { leaveLink, saveTrip, tripToParams, type Trip } from '@/lib/tripStore';
import { useTrip } from '@/lib/useTrip';
import DayCard from './DayCard';
import TripForm from './TripForm';

const PlacesMap = lazy(() => import('@/components/map/PlacesMap'));

const DEFAULTS: TripOptions = { days: 2, pace: 'steady', base: 'downtown', interests: [] };
const ACTION = 'inline-flex min-h-11 items-center gap-2 rounded-md px-3 text-sm font-semibold text-sea transition-colors hover:bg-white';

/** Weather for the month of the trip, from the same table as "When to go". */
const weather = (date: Date | undefined) => {
  if (!date) return null;
  const m = date.getUTCMonth();
  const rain = climateData.precipitation[m];
  return `${MONTHS[m]} days usually reach ${Math.round(climateData.highs[m])}°C and nights ${Math.round(climateData.lows[m])}°C, with ${
    rain < 1 ? 'almost no rain' : rain < 15 ? 'little rain' : 'some rain, so pack a jacket'
  }. The sea is about ${climateData.seaTemp[m]}°C.`;
};

export default function TripPlanner() {
  const { trip, saved, shared, params, setParams, save, closeShared } = useTrip();
  // What to go back to: the visitor's own plan, and the link they were viewing if there was one.
  const [undo, setUndo] = useState<{ before: Trip | null; link?: URLSearchParams; after: Trip | null; label: string }>();
  const [status, setStatus] = useState('');
  const [mapDay, setMapDay] = useState<number>();
  const [manualLink, setManualLink] = useState<string>();
  const result = useRef<HTMLHeadingElement>(null);
  const mapBox = useRef<HTMLDivElement>(null);

  const days = useMemo(
    () => trip?.days.map((ids, i) => timeDay(ids, trip.options, i)) ?? [],
    [trip],
  );
  const used = useMemo(() => new Set(trip?.days.flat()), [trip]);
  const mapPlaces = useMemo(
    () => (mapDay === undefined ? [] : (days[mapDay]?.stops.map((s) => s.place) ?? [])),
    [days, mapDay],
  );

  /** Saves a change. A shared plan becomes the visitor's own as soon as they change it. */
  const update = (next: Trip | null, label: string) => {
    setUndo({ before: saved, link: shared ? params : undefined, after: next, label });
    setStatus(label);
    setManualLink(undefined);
    save(next);
  };

  const build = (options: TripOptions) => {
    update({ options, days: buildTrip(options) }, 'New plan made.');
    requestAnimationFrame(() => {
      result.current?.scrollIntoView({ block: 'start' });
      result.current?.focus({ preventScroll: true });
    });
  };

  const editDays = (next: readonly (readonly string[])[], label: string) => {
    if (!trip) return;
    update({ options: { ...trip.options, days: next.length }, days: next }, label);
  };

  const nameOf = (day: number, stop: number) => days[day].stops[stop].place.name;

  /** The control that was used goes away with its stop, so move the keyboard to the day it was in. */
  const focusDay = (d: number) =>
    requestAnimationFrame(() => document.getElementById(`day-${d}`)?.focus({ preventScroll: true }));

  const actionsFor = (d: number) => ({
    move: (stop: number, by: -1 | 1) => {
      const ids = [...trip!.days[d]];
      [ids[stop], ids[stop + by]] = [ids[stop + by], ids[stop]];
      editDays(trip!.days.map((x, i) => (i === d ? ids : x)), `${nameOf(d, stop)} moved ${by < 0 ? 'earlier' : 'later'}.`);
    },
    toDay: (stop: number, to: number) => {
      const id = trip!.days[d][stop];
      editDays(
        trip!.days.map((x, i) => (i === d ? x.filter((y) => y !== id) : i === to ? insertPlace(x, id, trip!.options, to) : x)),
        `${nameOf(d, stop)} moved to day ${to + 1}.`,
      );
      focusDay(d);
    },
    remove: (stop: number) => {
      const id = trip!.days[d][stop];
      editDays(trip!.days.map((x, i) => (i === d ? x.filter((y) => y !== id) : x)), `${nameOf(d, stop)} removed.`);
      focusDay(d);
    },
    add: (id: string) => {
      editDays(trip!.days.map((x, i) => (i === d ? insertPlace(x, id, trip!.options, d) : x)), `Added to day ${d + 1}.`);
    },
    showMap: () => {
      setMapDay(d);
      requestAnimationFrame(() => mapBox.current?.scrollIntoView({ block: 'nearest' }));
    },
  });

  const share = async () => {
    const url = `${window.location.origin}/visit?${tripToParams(trip!)}#plan`;
    try {
      await navigator.clipboard.writeText(url);
      setStatus('Link copied. Anyone with it can open this plan.');
    } catch {
      setManualLink(url);
      setStatus('Copy the link below.');
    }
  };

  const print = () => {
    document.body.classList.add('print-trip');
    window.addEventListener('afterprint', () => document.body.classList.remove('print-trip'), { once: true });
    window.print();
  };

  const calendar = () => {
    const url = URL.createObjectURL(new Blob([toCalendar(days)], { type: 'text/calendar' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'alexandria-trip.ics';
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus('Calendar file saved.');
  };

  const first = days[0]?.date;
  const problems = days.reduce((n, d) => n + d.stops.filter((s) => s.problem).length, 0);

  return (
    <section id="plan" aria-labelledby="plan-title" className="scroll-mt-20 bg-limestone-wash py-16 md:py-24">
      <div className="alex-container">
        <h2 id="plan-title" className="text-ink">
          Build your trip
        </h2>
        <p className="mt-3 max-w-2xl text-pretty text-lg text-ink-soft">
          Tell us how long you have and what you like. You get a day-by-day plan with opening hours and travel time, which you
          can change, save and share.
        </p>

        <div className="no-print mt-8">
          <TripForm
            // A plan opened from a link or storage fills the form with its own answers.
            key={shared ? params.toString() : 'own'}
            initial={trip ? { ...DEFAULTS, ...trip.options, days: Math.max(1, trip.options.days) } : DEFAULTS}
            hasPlan={!!trip}
            onBuild={build}
          />
        </div>

        <div role="status" className="no-print mt-4 min-h-6 text-sm font-semibold text-ink">
          {status}
          {/* Gone once the plan has changed somewhere else, so it can't drop that change. */}
          {undo && status === undo.label && saved === undo.after && (
            <button
              type="button"
              onClick={() => {
                saveTrip(undo.before);
                if (undo.link) {
                  leaveLink(undefined);
                  setParams(undo.link, { replace: true, preventScrollReset: true });
                }
                setUndo(undefined);
                setStatus('Undone.');
              }}
              className="ml-3 inline-flex min-h-9 items-center gap-1.5 rounded-sm text-sea underline underline-offset-4 hover:text-ink"
            >
              <Undo2 className="h-4 w-4" aria-hidden="true" />
              Undo
            </button>
          )}
        </div>
        {manualLink && (
          <input
            readOnly
            aria-label="Link to this plan"
            value={manualLink}
            onFocus={(e) => e.currentTarget.select()}
            className="no-print mt-2 h-12 w-full rounded-md border border-ink/25 bg-white px-3 text-sm text-ink"
          />
        )}

        {trip && (
          <div className="mt-8">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl">
                <h3 ref={result} tabIndex={-1} className="scroll-mt-28 text-4xl text-ink !outline-none !shadow-none">
                  {days.length === 1 ? 'Your day in Alexandria' : `Your ${days.length} days in Alexandria`}
                </h3>
                <p className="mt-2 text-pretty text-ink-soft">
                  {weather(first) ?? 'Add a first day above to check closing days and see the usual weather.'}
                </p>
                {days.some((d) => d.ramadan) && (
                  <p className="mt-2 text-pretty font-semibold text-ink">
                    Your dates fall in Ramadan. Sites close earlier, which this plan allows for, and many cafés open only after
                    sunset.
                  </p>
                )}
                {problems > 0 && (
                  <p className="mt-2 font-semibold text-terracotta">
                    {problems === 1 ? 'One stop needs' : `${problems} stops need`} a change. Look for the warning in the plan.
                  </p>
                )}
                {shared && (
                  <p className="no-print mt-2 text-pretty text-ink">
                    You opened a shared plan. {saved ? 'Changing it replaces your own saved plan. ' : 'Change anything to make it yours. '}
                    {saved && (
                      <button type="button" onClick={closeShared} className="rounded-sm font-semibold text-sea underline underline-offset-4 hover:text-ink">
                        Back to my plan
                      </button>
                    )}
                  </p>
                )}
              </div>
              <div className="no-print -ml-3 flex flex-wrap">
                <button type="button" onClick={() => void share()} className={ACTION}>
                  <Link2 className="h-4 w-4" aria-hidden="true" />
                  Copy link
                </button>
                <button type="button" onClick={print} className={ACTION}>
                  <Printer className="h-4 w-4" aria-hidden="true" />
                  Print
                </button>
                {first && (
                  <button type="button" onClick={calendar} className={ACTION}>
                    <CalendarPlus className="h-4 w-4" aria-hidden="true" />
                    Add to calendar
                  </button>
                )}
                {!shared && (
                  <button type="button" onClick={() => update(null, 'Plan cleared.')} className={ACTION}>
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    Clear
                  </button>
                )}
              </div>
            </div>

            {mapDay !== undefined && days[mapDay] && (
              <div ref={mapBox} className="no-print mt-6 scroll-mt-28">
                <div className="mb-2 flex items-baseline justify-between gap-4">
                  <h4 className="text-ink">Day {mapDay + 1} on the map</h4>
                  <button type="button" onClick={() => setMapDay(undefined)} className="min-h-10 rounded-sm text-sm font-semibold text-sea underline underline-offset-4 hover:text-ink">
                    Hide the map
                  </button>
                </div>
                <RouteErrorBoundary silent>
                  <Suspense fallback={<div role="status" className="grid h-96 place-items-center rounded-lg bg-sea-mist text-sm font-semibold text-sea">Loading the map…</div>}>
                    <PlacesMap places={mapPlaces} route label={`Stops on day ${mapDay + 1}`} className="h-96" />
                  </Suspense>
                </RouteErrorBoundary>
                <p className="mt-2 text-sm text-ink-soft">
                  The dashed line shows the order of the stops, not the streets. Map © OpenStreetMap contributors, served by
                  OpenFreeMap.
                </p>
              </div>
            )}

            <div className={`mt-6 grid grid-cols-1 items-start gap-6 ${days.length > 1 ? 'lg:grid-cols-2' : 'max-w-3xl'}`}>
              {days.map((day, i) => (
                <DayCard
                  key={i}
                  day={day}
                  index={i}
                  dayCount={days.length}
                  used={used}
                  baseLabel={bases[trip.options.base].label === 'Day trips from Cairo' ? 'Misr Station' : bases[trip.options.base].label}
                  mapOpen={mapDay === i}
                  actions={actionsFor(i)}
                />
              ))}
            </div>
            {days.length < MAX_DAYS && (
              <button type="button" onClick={() => editDays([...trip.days, []], `Day ${days.length + 1} added.`)} className={`no-print mt-4 ${ACTION}`}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add a day
              </button>
            )}
            <p className="mt-6 max-w-3xl text-pretty text-sm text-ink-soft">
              Visit lengths and travel times are this site's rough estimates, not live traffic. Opening hours were checked in
              December 2026 and can change, so confirm anything you would hate to miss. Your plan is saved only in this browser.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

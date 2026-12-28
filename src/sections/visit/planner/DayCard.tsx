import { Fragment, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Car, Footprints, Map as MapIcon, Navigation, TriangleAlert, UtensilsCrossed, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { areas, attractionOf, plannable, type Area, type Place } from '@/data/placesData';
import { clock, directionsUrl, type DayPlan, type Travel } from '@/lib/tripPlanner';
import { kindStyle } from '@/components/map/kindStyle';

const dayName = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
// The arrows use aria-disabled, not disabled, so focus stays when a stop reaches the end.
const ICON_BUTTON =
  'grid h-10 w-10 place-items-center rounded-md text-ink-soft transition-colors hover:bg-sea-mist hover:text-sea aria-disabled:pointer-events-none aria-disabled:opacity-30';

const duration = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h && `${h} h`, m && `${m} min`].filter(Boolean).join(' ');
};

function Leg({ travel, to }: { travel: Travel; to?: string }) {
  const Icon = travel.walk ? Footprints : Car;
  return (
    <p className="flex items-center gap-2 text-sm text-ink-soft">
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      {to && `${to}: `}about {travel.minutes} min {travel.walk ? 'on foot' : 'by taxi'}
    </p>
  );
}

const Meal = ({ place, children }: { place?: Place; children: string }) => (
  <>
    {children}
    {place && (
      <>
        {', '}
        <Link to={`/map?place=${place.id}`} className="font-semibold text-sea underline decoration-gold decoration-2 underline-offset-4 hover:text-ink">
          {place.name}
        </Link>{' '}
        is close by
      </>
    )}
  </>
);

// Both menus need a button to confirm: arrow keys change a closed menu's value
// straight away in some browsers, which must not move or add anything by itself.

function DayPicker({ name, index, dayCount, onMove }: { name: string; index: number; dayCount: number; onMove: (day: number) => void }) {
  const [to, setTo] = useState(index);
  return (
    <>
      <select
        aria-label={`Move ${name} to another day`}
        value={to}
        onChange={(e) => setTo(Number(e.target.value))}
        className="mx-1 h-10 rounded-md border border-ink/20 bg-white px-2 text-sm text-ink"
      >
        {Array.from({ length: dayCount }, (_, d) => (
          <option key={d} value={d}>
            Day {d + 1}
          </option>
        ))}
      </select>
      {to !== index && (
        <button type="button" onClick={() => onMove(to)} className="mr-1 h-10 rounded-md bg-sea px-3 text-sm font-semibold text-white hover:bg-sea-deep">
          Move<span className="sr-only"> {name} to day {to + 1}</span>
        </button>
      )}
    </>
  );
}

function AddPlace({ index, free, onAdd }: { index: number; free: readonly Place[]; onAdd: (id: string) => void }) {
  const [id, setId] = useState('');
  const menu = useRef<HTMLSelectElement>(null);
  // Dropped from the list once it is in the plan, here or on another day.
  const chosen = free.some((p) => p.id === id) ? id : '';
  return (
    <div className="flex w-full gap-2 sm:w-auto sm:max-w-full">
      <select
        ref={menu}
        aria-label={`Add a place to day ${index + 1}`}
        value={chosen}
        onChange={(e) => setId(e.target.value)}
        className="h-11 min-w-0 flex-1 rounded-md border border-ink/25 bg-white px-3 text-sm font-semibold text-ink"
      >
        <option value="" disabled>
          Add a place…
        </option>
        {(Object.keys(areas) as Area[]).map((area) => {
          const inArea = free.filter((p) => p.area === area);
          return inArea.length ? (
            <optgroup key={area} label={areas[area]}>
              {inArea.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </optgroup>
          ) : null;
        })}
      </select>
      {chosen && (
        <button type="button" onClick={() => {
            onAdd(chosen);
            // This button goes away once the place is added.
            menu.current?.focus();
          }} className="h-11 shrink-0 rounded-md bg-sea px-4 text-sm font-semibold text-white hover:bg-sea-deep">
          Add<span className="sr-only"> to day {index + 1}</span>
        </button>
      )}
    </div>
  );
}

export interface DayActions {
  move: (stop: number, by: -1 | 1) => void;
  toDay: (stop: number, day: number) => void;
  remove: (stop: number) => void;
  add: (id: string) => void;
  showMap: () => void;
}

export default function DayCard({ day, index, dayCount, used, baseLabel, mapOpen, actions }: {
  day: DayPlan;
  index: number;
  dayCount: number;
  /** Ids already in the plan, on any day. */
  used: ReadonlySet<string>;
  baseLabel: string;
  mapOpen: boolean;
  actions: DayActions;
}) {
  const free = plannable.filter((p) => !used.has(p.id));
  const title = `Day ${index + 1}`;
  const lunch = (
    <li className="grid grid-cols-[3.25rem_minmax(0,1fr)] gap-3 border-t border-limestone py-4">
      <span className="font-semibold tabular-nums text-ink">{day.lunchAt !== undefined && clock(day.lunchAt)}</span>
      <p className="flex items-start gap-2 text-pretty text-ink-soft">
        <UtensilsCrossed className="mt-1 h-4 w-4 shrink-0 text-terracotta" aria-hidden="true" />
        <span>
          <Meal place={day.lunch}>Lunch</Meal>
        </span>
      </p>
    </li>
  );

  return (
    <article aria-labelledby={`day-${index}`} className="trip-day rounded-lg bg-white p-5 sm:p-7">
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 id={`day-${index}`} tabIndex={-1} className="text-3xl text-ink !outline-none !shadow-none">
          {title}
        </h3>
        {day.date && <p className="font-semibold text-sea">{dayName.format(day.date)}</p>}
      </header>

      {day.stops.length === 0 ? (
        <p className="mt-4 text-pretty text-ink-soft">Nothing planned. Add a place below, or keep the day free for the beach.</p>
      ) : (
        <ol className="mt-4">
          {day.lunchAfter === -1 && lunch}
          {day.stops.flatMap((stop, i) => {
            const { place } = stop;
            const photo = attractionOf(place)?.image;
            const { icon: Icon } = kindStyle[place.kind];
            return [
              <li key={place.id} className="grid grid-cols-[3.25rem_minmax(0,1fr)] gap-3 border-t border-limestone py-4">
                <span className="font-semibold tabular-nums text-ink">{clock(stop.arrive)}</span>
                <div className="min-w-0">
                  <Leg travel={stop.travel} />
                  <div className="mt-2 flex gap-4">
                    {photo ? (
                      <img src={photo} alt="" loading="lazy" decoding="async" className="no-print h-20 w-24 shrink-0 rounded-md object-cover outline outline-1 -outline-offset-1 outline-black/10" />
                    ) : (
                      <span aria-hidden="true" className="no-print grid h-20 w-24 shrink-0 place-items-center rounded-md bg-sea-mist text-sea">
                        <Icon className="h-6 w-6" />
                      </span>
                    )}
                    <div className="min-w-0">
                      <h4 className="font-sans text-base font-semibold leading-snug">
                        <Link to={`/map?place=${place.id}`} className="rounded-sm text-ink underline decoration-limestone decoration-2 underline-offset-4 transition-colors hover:text-sea hover:decoration-gold">
                          {place.name}
                        </Link>
                      </h4>
                      <p className="mt-0.5 text-sm text-ink-soft">
                        {duration(place.minutes!)}, until {clock(stop.leave)}
                      </p>
                    </div>
                  </div>
                  {stop.problem && (
                    <p className="mt-3 flex items-start gap-2 rounded-md bg-terracotta/10 px-3 py-2 text-sm font-semibold text-terracotta">
                      <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      {stop.problem}. Move it to another time or day.
                    </p>
                  )}
                  {place.hours && <p className="mt-2 text-pretty text-sm text-ink-soft">{place.hours.label}</p>}
                  {place.tip && <p className="mt-1 text-pretty text-sm text-ink-soft">{place.tip}</p>}
                  <div className="no-print -ml-2.5 mt-1 flex items-center">
                    <button type="button" className={ICON_BUTTON} aria-disabled={i === 0} onClick={() => i > 0 && actions.move(i, -1)}>
                      <ArrowUp className="h-4 w-4" aria-hidden="true" />
                      <span className="sr-only">Move {place.name} earlier</span>
                    </button>
                    <button type="button" className={ICON_BUTTON} aria-disabled={i === day.stops.length - 1} onClick={() => i < day.stops.length - 1 && actions.move(i, 1)}>
                      <ArrowDown className="h-4 w-4" aria-hidden="true" />
                      <span className="sr-only">Move {place.name} later</span>
                    </button>
                    {dayCount > 1 && (
                      <DayPicker name={place.name} index={index} dayCount={dayCount} onMove={(to) => actions.toDay(i, to)} />
                    )}
                    <button type="button" className={ICON_BUTTON} onClick={() => actions.remove(i)}>
                      <X className="h-4 w-4" aria-hidden="true" />
                      <span className="sr-only">Remove {place.name}</span>
                    </button>
                  </div>
                </div>
              </li>,
              day.lunchAfter === i && <Fragment key={`${place.id}-lunch`}>{lunch}</Fragment>,
            ];
          })}
          <li className="grid grid-cols-[3.25rem_minmax(0,1fr)] gap-3 border-t border-limestone pt-4">
            <span className="font-semibold tabular-nums text-ink">{clock(day.end)}</span>
            <div className="text-pretty text-ink-soft">
              <Leg travel={day.home} to={`Back to ${baseLabel}`} />
              {day.dinner && (
                <p className="mt-1">
                  <Meal place={day.dinner}>For dinner</Meal>.
                </p>
              )}
            </div>
          </li>
        </ol>
      )}

      <div className="no-print mt-5 flex flex-wrap items-center gap-3 border-t border-limestone pt-5">
        {free.length > 0 && <AddPlace index={index} free={free} onAdd={actions.add} />}
        {day.stops.length > 0 && (
          <>
            <button type="button" aria-pressed={mapOpen} onClick={actions.showMap} className="inline-flex min-h-11 items-center gap-2 rounded-md px-3 text-sm font-semibold text-sea hover:bg-sea-mist">
              <MapIcon className="h-4 w-4" aria-hidden="true" />
              Show on the map
            </button>
            <a href={directionsUrl(day)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-md px-3 text-sm font-semibold text-sea hover:bg-sea-mist">
              <Navigation className="h-4 w-4" aria-hidden="true" />
              Directions
              <span className="sr-only"> for day {index + 1} in Google Maps (opens in a new tab)</span>
            </a>
          </>
        )}
      </div>
    </article>
  );
}

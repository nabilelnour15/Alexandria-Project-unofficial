import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Plus } from 'lucide-react';
import { attractionOf, describe, shortArea, type Place } from '@/data/placesData';
import type { MapRoute } from '@/data/mapRoutes';
import { travelBetween } from '@/lib/tripPlanner';
import { addToTrip, inTrip, saveTrip, useSavedTrip } from '@/lib/tripStore';
import { cn } from '@/lib/utils';

/** One guided route: the stop on screen, the way to the next, and the whole list. */
export default function RoutePanel({
  route,
  stops,
  index,
  onStop,
  onLeave,
}: {
  route: MapRoute;
  stops: readonly Place[];
  index: number;
  onStop: (index: number) => void;
  onLeave: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const trip = useSavedTrip();
  const planned = stops.every((s) => inTrip(trip, s.id));
  const place = stops[index];
  const image = attractionOf(place)?.image;
  const next = stops[index + 1];
  const leg = next && travelBetween(place.at, next.at);

  useEffect(() => heading.current?.focus({ preventScroll: true }), [route.id]);

  return (
    <section aria-labelledby="route-name">
      <button type="button" onClick={onLeave} className="inline-flex min-h-10 items-center gap-2 rounded-sm text-sm font-semibold text-sea hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Leave the route
      </button>
      <h3 ref={heading} id="route-name" tabIndex={-1} className="mt-1 text-3xl text-ink">
        {route.name}
      </h3>
      <div aria-live="polite" className="mt-3">
        {image && (
          <img src={image} alt={place.name} decoding="async" className="mb-3 aspect-[16/9] w-full rounded-lg object-cover outline outline-1 -outline-offset-1 outline-black/10" />
        )}
        <p className="text-sm font-semibold text-sea">
          Stop {index + 1} of {stops.length}
        </p>
        <h4 className="text-2xl text-ink">{place.name}</h4>
        <p className="mt-1 text-pretty text-ink-soft">{describe(place)}</p>
        {leg && (
          <p className="mt-2 text-sm text-ink-soft">
            Next: {labelFor(next)}, about {leg.minutes} minutes {leg.walk ? 'on foot' : 'by taxi'}. Our rough estimate.
          </p>
        )}
      </div>
      <div className="mt-4 flex gap-2">
        <button type="button" disabled={index === 0} onClick={() => onStop(index - 1)} className="alex-btn-secondary flex-1 gap-2 !px-3 disabled:cursor-not-allowed disabled:opacity-40">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back
        </button>
        <button type="button" disabled={!next} onClick={() => onStop(index + 1)} className="alex-btn-primary flex-1 gap-2 !px-3 disabled:cursor-not-allowed disabled:opacity-40">
          Next stop
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      <ol className="mt-5 border-t border-limestone">
        {stops.map((s, i) => (
          <li key={s.id} className="border-b border-limestone">
            <button
              type="button"
              aria-current={i === index ? 'step' : undefined}
              onClick={() => onStop(i)}
              className={cn('flex min-h-12 w-full items-center gap-3 rounded-sm px-2 py-2 text-left hover:text-sea', i === index && 'bg-sea-mist')}
            >
              <span aria-hidden="true" className={cn('grid h-7 w-7 shrink-0 place-items-center rounded-full text-sm font-bold tabular-nums', i === index ? 'bg-sea text-white' : 'bg-limestone text-ink')}>
                {i + 1}
              </span>
              <span className="font-semibold">{s.name}</span>
              <span className="ml-auto shrink-0 text-sm text-ink-soft">{shortArea[s.area]}</span>
            </button>
          </li>
        ))}
      </ol>
      <div className="mt-5">
        {planned ? (
          <Link to="/visit#plan" className="alex-btn-secondary w-full gap-2">
            <Check className="h-4 w-4" aria-hidden="true" />
            All in your plan. Open it
          </Link>
        ) : (
          <button type="button" onClick={() => saveTrip(stops.reduce((t, s) => addToTrip(t, s.id), trip))} className="alex-btn-secondary w-full gap-2">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add all {stops.length} stops to my trip
          </button>
        )}
        <p className="mt-3 text-sm text-ink-soft">The line shows the order of the stops, not the streets.</p>
      </div>
    </section>
  );
}

const labelFor = (place: Place) => place.short ?? place.name;

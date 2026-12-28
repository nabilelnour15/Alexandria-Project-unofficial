import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Box, Check, Navigation, Plus, Ticket } from 'lucide-react';
import HoursNote from '@/components/map/HoursNote';
import SourceChip from '@/components/SourceChip';
import { areas, attractionOf, describe, type Place } from '@/data/placesData';
import { sightPath } from '@/lib/sights';
import { addToTrip, inTrip, saveTrip, useSavedTrip } from '@/lib/tripStore';

const LINK =
  'inline-flex min-h-10 items-center gap-2 rounded-sm text-sm font-semibold text-sea underline decoration-gold decoration-2 underline-offset-4 transition-colors hover:text-ink';

/** Everything about one place, shown in place of the list while it is selected. */
export default function PlaceDetail({ place, onBack }: { place: Place; onBack: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const sight = attractionOf(place);
  const trip = useSavedTrip();
  const planned = inTrip(trip, place.id);

  useEffect(() => heading.current?.focus({ preventScroll: true }), [place.id]);

  return (
    <article className="flex flex-col gap-4">
      <button type="button" onClick={onBack} className="inline-flex min-h-10 items-center gap-2 self-start rounded-sm text-sm font-semibold text-sea hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        All places
      </button>
      {sight && (
        <img
          src={sight.image}
          alt={sight.name}
          decoding="async"
          className="aspect-[16/10] w-full rounded-lg object-cover outline outline-1 -outline-offset-1 outline-black/10"
        />
      )}
      <div>
        <h3 ref={heading} tabIndex={-1} className="text-3xl text-ink !outline-none !shadow-none">
          {place.name}
        </h3>
        {place.nameAr && (
          <p lang="ar" dir="rtl" className="w-fit text-xl text-ink-soft">
            {place.nameAr}
          </p>
        )}
        <p className="mt-1 text-sm font-semibold text-sea">{areas[place.area]}</p>
      </div>
      <p className="text-pretty leading-relaxed text-ink-soft">
        {describe(place)}
        {sight?.factId && !place.blurb && <SourceChip factId={sight.factId} className="ml-1" />}
      </p>
      {place.hours && (
        <div className="border-t border-limestone pt-4">
          <h4 className="mb-1 font-sans text-sm font-semibold text-ink">Opening hours</h4>
          <HoursNote hours={place.hours} />
        </div>
      )}
      {place.tip && (
        <div className="border-t border-limestone pt-4">
          <h4 className="mb-1 font-sans text-sm font-semibold text-ink">Good to know</h4>
          <p className="text-pretty text-sm text-ink-soft">{place.tip}</p>
        </div>
      )}

      <div className="flex flex-col items-start gap-1 border-t border-limestone pt-4">
        {place.minutes &&
          (planned ? (
            <Link to="/visit#plan" className="alex-btn-secondary mb-2 gap-2">
              <Check className="h-4 w-4" aria-hidden="true" />
              In your plan. Open it
            </Link>
          ) : (
            <button type="button" onClick={() => saveTrip(addToTrip(trip, place.id))} className="alex-btn-primary mb-2 gap-2">
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add to my trip
            </button>
          ))}
        {place.model && (
          <Link to={`/landmarks?view=${place.model}`} className={LINK}>
            <Box className="h-4 w-4" aria-hidden="true" />
            See it in 3D
          </Link>
        )}
        {sight?.infoUrl && (
          <a href={sight.infoUrl} target="_blank" rel="noopener noreferrer" className={LINK}>
            <Ticket className="h-4 w-4" aria-hidden="true" />
            Official page
            <span className="sr-only"> for {place.name} (opens in a new tab)</span>
          </a>
        )}
        <a
          href={`https://www.google.com/maps/dir/?api=1&destination=${place.at[1]},${place.at[0]}`}
          target="_blank"
          rel="noopener noreferrer"
          className={LINK}
        >
          <Navigation className="h-4 w-4" aria-hidden="true" />
          Directions in Google Maps
          <span className="sr-only"> to {place.name} (opens in a new tab)</span>
        </a>
        {sight && (
          <Link to={sightPath(sight.name)} className={LINK}>
            In the visitor guide
          </Link>
        )}
      </div>
    </article>
  );
}

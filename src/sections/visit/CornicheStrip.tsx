import { Link } from 'react-router-dom';
import { attractionCategories } from '@/data/visitData';
import { sightPath } from '@/lib/sights';

// Seafront sights in the order you pass them along the Corniche, from the
// Western Harbour to Montaza. Names must match visitData; missing ones are skipped.
const CORNICHE_WEST_TO_EAST = [
  'Ras El-Tin Palace',
  'Citadel of Qaitbay',
  'Bibliotheca Alexandrina',
  'Stanley Bridge',
  'Montaza Palace',
];

/**
 * The seafront as a line of photographs, joined like stops on the tram. Each one
 * opens that sight on the Visit page. Phones swipe sideways; from md up all five fit.
 */
export default function CornicheStrip() {
  const sights = attractionCategories.flatMap((c) => c.items);
  const stops = CORNICHE_WEST_TO_EAST.flatMap((name) => sights.filter((s) => s.name === name));

  return (
    // relative: keeps absolutely positioned children inside the sideways scroller
    <div className="relative -mx-4 overflow-x-auto px-4 pb-3 pt-2 [scroll-padding-inline:1rem] max-md:snap-x max-md:snap-mandatory sm:-mx-6 sm:px-6 md:mx-0 md:overflow-visible md:px-0">
      <ol aria-label="Along the Corniche, west to east" className="flex w-max gap-4 md:grid md:w-auto md:grid-cols-5">
        {stops.map((stop, i) => (
          <li key={stop.name} className="w-[62vw] max-w-64 shrink-0 snap-start md:w-auto md:max-w-none">
            <Link to={sightPath(stop.name)} className="group block rounded-lg">
              <span className="block overflow-hidden rounded-lg bg-limestone">
                <img
                  loading="lazy"
                  decoding="async"
                  src={stop.image}
                  alt=""
                  className="aspect-[4/5] w-full object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.03]"
                />
              </span>
              <span aria-hidden="true" className="relative mt-4 block h-3">
                {i < stops.length - 1 && (
                  <span className="absolute left-0 top-[5px] h-0.5 w-[calc(100%+1rem)] bg-sea/25" />
                )}
                <span className="absolute left-0 top-0 h-3 w-3 rounded-full bg-sea" />
              </span>
              <span className="mt-3 block font-display text-xl font-semibold leading-tight text-ink transition-colors group-hover:text-sea">
                {stop.name}
              </span>
              <span className="mt-1 block text-sm text-ink-soft">{stop.location}</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}

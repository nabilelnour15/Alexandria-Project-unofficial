import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Box, Check, ExternalLink, MapPin, Plus } from 'lucide-react';
import SourceChip from '@/components/SourceChip';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { attractionCategories } from '@/data/visitData';
import { places } from '@/data/placesData';
import { sightId } from '@/lib/sights';
import { addToTrip, inTrip } from '@/lib/tripStore';
import { useTrip } from '@/lib/useTrip';

const ACTION =
  'inline-flex min-h-11 items-center gap-1.5 rounded-sm text-sm font-semibold text-sea transition-colors hover:text-ink';

/** The same sight on the map, in the planner and in 3D. */
function SightActions({ name }: { name: string }) {
  const { trip, save } = useTrip();
  const place = places.find((p) => p.sight === name);
  if (!place) return null;
  return (
    <>
      {place.minutes &&
        (inTrip(trip, place.id) ? (
          <a href="#plan" className={ACTION}>
            <Check className="h-4 w-4" aria-hidden="true" />
            In your plan<span className="sr-only">: {name}</span>
          </a>
        ) : (
          <button type="button" onClick={() => save(addToTrip(trip, place.id))} className={ACTION}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add to my trip<span className="sr-only">: {name}</span>
          </button>
        ))}
      <Link to={`/map?place=${place.id}`} className={ACTION}>
        <MapPin className="h-4 w-4" aria-hidden="true" />
        Map<span className="sr-only"> of {name}</span>
      </Link>
      {place.model && (
        <Link to={`/landmarks?view=${place.model}`} className={ACTION}>
          <Box className="h-4 w-4" aria-hidden="true" />
          3D<span className="sr-only"> model of {name}</span>
        </Link>
      )}
    </>
  );
}

/** The tab holding the sight a link like /visit#sight-stanley-bridge points at. */
const tabForHash = (hash: string) =>
  attractionCategories.find((c) => c.items.some((item) => `#${sightId(item.name)}` === hash))?.id;

export default function WhatToSee() {
  const { hash, key } = useLocation();
  const [tab, setTab] = useState(() => tabForHash(hash) ?? 'historical');
  const [seenKey, setSeenKey] = useState(key);

  // Open the right tab when a link to a sight is followed while already on this page.
  if (seenKey !== key) {
    setSeenKey(key);
    setTab(tabForHash(hash) ?? tab);
  }

  return (
    <section id="see" aria-labelledby="see-title" className="scroll-mt-28 bg-white py-20 md:py-28">
      <div className="alex-container">
        <h2 id="see-title" className="text-ink">
          What to see
        </h2>
        <p className="mt-4 max-w-2xl text-pretty text-lg text-ink-soft">
          Historical monuments, museums, religious sites and modern landmarks. The district is given under
          each name. Prices change often, so we link to the official page for tickets and hours.
        </p>

        <Tabs value={tab} onValueChange={setTab} className="mt-12">
          <TabsList
            aria-label="Attraction categories"
            className="h-auto w-full justify-start gap-1 overflow-x-auto overflow-y-hidden rounded-none border-b border-limestone bg-transparent -mx-1 -my-2 px-1 py-2"
          >
            {attractionCategories.map((cat) => (
              <TabsTrigger
                key={cat.id}
                value={cat.id}
                className="flex-none rounded-none border-0 border-b-2 border-transparent px-4 py-3 text-base font-semibold text-ink-soft shadow-none transition-colors hover:text-ink data-[state=active]:border-sea data-[state=active]:bg-transparent data-[state=active]:text-sea data-[state=active]:shadow-none"
              >
                {cat.label}
              </TabsTrigger>
            ))}
          </TabsList>

          <div className="pt-10">
            {attractionCategories.map((cat) => (
              <TabsContent key={cat.id} value={cat.id} className="mt-0 grid gap-x-10 gap-y-14 md:grid-cols-2">
                {cat.items.map((item) => (
                  <article
                    key={item.name}
                    id={sightId(item.name)}
                    className="scroll-mt-28"
                  >
                    <img
                      loading="lazy"
                      decoding="async"
                      src={item.image}
                      alt={item.name}
                      className="aspect-[3/2] w-full rounded-lg object-cover outline outline-1 -outline-offset-1 outline-black/10"
                    />
                    <div className="mt-5">
                      <h3 className="text-ink">{item.name}</h3>
                      <p className="mt-1 text-sm font-semibold text-sea">{item.location}</p>
                      <p className="mt-2 max-w-[65ch] text-pretty leading-[1.75] text-ink-soft">
                        {item.desc}
                        {item.factId && <SourceChip factId={item.factId} className="ml-1" />}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-x-6">
                      <SightActions name={item.name} />
                      {item.infoUrl && (
                        <a
                          href={item.infoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={ACTION}
                        >
                          Official page
                          <ExternalLink className="h-4 w-4" aria-hidden="true" />
                          <span className="sr-only">for {item.name} (opens in a new tab)</span>
                        </a>
                      )}
                      </div>
                    </div>
                  </article>
                ))}
              </TabsContent>
            ))}
          </div>
        </Tabs>
      </div>
    </section>
  );
}

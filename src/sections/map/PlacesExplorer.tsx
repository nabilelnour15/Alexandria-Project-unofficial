import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import RouteErrorBoundary from '@/components/RouteErrorBoundary';
import { kindStyle } from '@/components/map/kindStyle';
import { placeById, placeKinds, places, shortArea, type PlaceKind } from '@/data/placesData';
import { cn } from '@/lib/utils';
import PlaceDetail from './PlaceDetail';

const PlacesMap = lazy(() => import('@/components/map/PlacesMap'));

/** Shown at first: what a visitor comes for. Hotels and stations are one tap away. */
const FIRST_KINDS: readonly PlaceKind[] = ['sight', 'museum', 'faith', 'sea', 'food', 'market'];

export default function PlacesExplorer() {
  const [params, setParams] = useSearchParams();
  const selected = placeById.get(params.get('place') ?? '');
  const [kinds, setKinds] = useState<ReadonlySet<PlaceKind>>(
    () => new Set(selected ? [...FIRST_KINDS, selected.kind] : FIRST_KINDS),
  );
  // A link or a search result can open a place whose kind is switched off.
  const [seenId, setSeenId] = useState(selected?.id);
  if (seenId !== selected?.id) {
    setSeenId(selected?.id);
    if (selected && !kinds.has(selected.kind)) setKinds(new Set([...kinds, selected.kind]));
  }
  const shown = useMemo(() => places.filter((p) => kinds.has(p.kind)), [kinds]);
  const top = useRef<HTMLDivElement>(null);
  const lastId = useRef<string | undefined>(undefined);

  const select = (id: string | undefined) => {
    lastId.current = id ? undefined : selected?.id;
    setParams(id ? { place: id } : {}, { replace: true });
    if (id && top.current && top.current.getBoundingClientRect().top < 0) {
      top.current.scrollIntoView({ block: 'start' });
    }
  };

  // Back to the list: once it is drawn, return the keyboard to the place that was open.
  useEffect(() => {
    if (!selected && lastId.current) document.getElementById(`place-${lastId.current}`)?.focus();
  }, [selected]);

  const toggle = (kind: PlaceKind) => {
    const next = new Set(kinds);
    if (!next.delete(kind)) next.add(kind);
    setKinds(next);
    if (selected && !next.has(selected.kind)) select(undefined);
  };

  return (
    <div>
      <fieldset className="min-w-0">
        <legend className="mb-2 text-sm font-semibold text-ink">Show on the map</legend>
        <div className="-mx-4 -my-2 flex gap-2 overflow-x-auto px-4 py-2 sm:mx-0 sm:flex-wrap sm:px-0">
          {placeKinds.map((k) => {
            const { icon: Icon } = kindStyle[k.id];
            const on = kinds.has(k.id);
            return (
              <button
                key={k.id}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(k.id)}
                className={cn(
                  'inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors',
                  on ? 'border-sea bg-sea text-white hover:bg-sea-deep' : 'border-ink/20 bg-white text-ink-soft hover:border-sea hover:text-sea',
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {k.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div ref={top} className="mt-4 grid scroll-mt-28 gap-6 lg:grid-cols-[minmax(0,1fr)_23rem] lg:gap-8">
        <RouteErrorBoundary silent>
          <Suspense
            fallback={
              <div role="status" className="grid h-[60vh] min-h-80 place-items-center rounded-lg bg-sea-mist text-sm font-semibold text-sea lg:h-[42rem]">
                Loading the map…
              </div>
            }
          >
            <PlacesMap
              places={shown}
              selectedId={selected?.id}
              onSelect={select}
              label="Map of landmarks and places in Alexandria"
              className="h-[60vh] min-h-80 lg:h-[42rem]"
            />
          </Suspense>
        </RouteErrorBoundary>

        <div className="lg:h-[42rem] lg:overflow-y-auto lg:pr-2" tabIndex={-1}>
          {selected ? (
            <PlaceDetail place={selected} onBack={() => select(undefined)} />
          ) : shown.length === 0 ? (
            <p className="text-ink-soft">Nothing is switched on. Choose a kind of place above.</p>
          ) : (
            placeKinds
              .filter((k) => kinds.has(k.id))
              .map((k) => (
                <section key={k.id} aria-labelledby={`kind-${k.id}`} className="mb-6">
                  <h3 id={`kind-${k.id}`} className="mb-1 text-2xl text-ink">
                    {k.label}
                  </h3>
                  <ul>
                    {shown
                      .filter((p) => p.kind === k.id)
                      .map((p) => (
                        <li key={p.id} className="border-t border-limestone">
                          <button
                            id={`place-${p.id}`}
                            type="button"
                            onClick={() => select(p.id)}
                            className="flex min-h-12 w-full items-baseline justify-between gap-4 rounded-sm py-2.5 text-left transition-colors hover:text-sea"
                          >
                            <span className="font-semibold">{p.name}</span>
                            <span className="shrink-0 text-right text-sm text-ink-soft">{shortArea[p.area]}</span>
                          </button>
                        </li>
                      ))}
                  </ul>
                </section>
              ))
          )}
        </div>
      </div>
      <p className="mt-4 text-sm text-ink-soft">
        On a phone, move the map with two fingers. Map and place positions © OpenStreetMap contributors, served by
        OpenFreeMap. Opening the map contacts their server.
      </p>
    </div>
  );
}

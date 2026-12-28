import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'react-router-dom';
import { ChevronDown, SlidersHorizontal } from 'lucide-react';
import RouteErrorBoundary from '@/components/RouteErrorBoundary';
import { kindStyle } from '@/components/map/kindStyle';
import { mapRoutes } from '@/data/mapRoutes';
import { attractionOf, placeById, placeKinds, places, shortArea, type Place, type PlaceKind } from '@/data/placesData';
import { cn } from '@/lib/utils';
import { useMapStage } from './mapStage';
import PlaceDetail from './PlaceDetail';
import RoutePanel from './RoutePanel';

const CityMap = lazy(() => import('@/components/map/city/CityMap'));

/** Shown at first: what a visitor comes for. Hotels and stations are one tap away. */
const FIRST_KINDS: readonly PlaceKind[] = ['sight', 'museum', 'faith', 'sea', 'food', 'market'];

export default function PlacesExplorer() {
  const { slot, wide, setSheet, padding, scrollToTop } = useMapStage();
  const [params, setParams] = useSearchParams();
  const route = mapRoutes.find((r) => r.id === params.get('route'));
  const stops = useMemo(() => route?.stops.flatMap((id) => placeById.get(id) ?? []) ?? [], [route]);
  const stop = Math.min(Math.max(0, Math.floor(Number(params.get('stop')) || 1) - 1), Math.max(0, stops.length - 1));
  const selected: Place | undefined = route ? stops[stop] : placeById.get(params.get('place') ?? '');
  const [filtering, setFiltering] = useState(false);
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
  /** The list button to return the keyboard to, once the list is drawn again. */
  const back = useRef<string | undefined>(undefined);

  const open = useCallback(
    (next: Record<string, string>) => {
      setParams(next, { replace: true });
      scrollToTop();
      if (!wide && Object.keys(next).length > 0) setSheet('half');
    },
    [setParams, scrollToTop, wide, setSheet],
  );
  const select = (id: string | undefined) => {
    back.current = id ? undefined : selected && `place-${selected.id}`;
    open(id ? { place: id } : {});
  };
  const goTo = (index: number) => route && open({ route: route.id, stop: String(index + 1) });
  const press = useCallback(
    (id: string) => {
      const at = route ? route.stops.indexOf(id) : -1;
      open(route && at >= 0 ? { route: route.id, stop: String(at + 1) } : { place: id });
    },
    [route, open],
  );

  useEffect(() => {
    if (selected || !back.current) return;
    document.getElementById(back.current)?.focus();
    back.current = undefined;
  }, [selected]);

  const toggle = (kind: PlaceKind) => {
    const next = new Set(kinds);
    if (!next.delete(kind)) next.add(kind);
    setKinds(next);
  };

  return (
    <>
      {slot &&
        createPortal(
          <RouteErrorBoundary silent>
            <Suspense fallback={<div role="status" className="grid h-full place-items-center bg-sea text-sm font-semibold text-white">Loading the map…</div>}>
              <CityMap
                places={route ? stops : shown}
                selectedId={selected?.id}
                onSelect={press}
                route={!!route}
                padding={padding}
                className="h-full"
              />
            </Suspense>
          </RouteErrorBoundary>,
          slot,
        )}

      {route && stops.length > 0 ? (
        <RoutePanel
          route={route}
          stops={stops}
          index={stop}
          onStop={goTo}
          onLeave={() => {
            back.current = `route-${route.id}`;
            open({});
          }}
        />
      ) : selected ? (
        <PlaceDetail place={selected} onBack={() => select(undefined)} />
      ) : (
        <>
          <section aria-labelledby="routes-title">
            <h3 id="routes-title" className="text-2xl text-ink">
              Follow a route
            </h3>
            <ul className="mt-2 space-y-2">
              {mapRoutes.map((r) => (
                <li key={r.id}>
                  <button
                    id={`route-${r.id}`}
                    type="button"
                    onClick={() => open({ route: r.id, stop: '1' })}
                    className="group block w-full rounded-lg bg-limestone-wash p-3 text-left transition-colors hover:bg-sea-mist"
                  >
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="font-semibold text-ink group-hover:text-sea">{r.name}</span>
                      <span className="shrink-0 text-sm text-ink-soft">{r.stops.length} stops</span>
                    </span>
                    <span className="mt-0.5 block text-pretty text-sm text-ink-soft">{r.text}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>

          <div className="mt-6 flex items-center justify-between gap-3 border-t border-limestone pt-4">
            <h3 className="text-2xl text-ink">Places</h3>
            <button
              type="button"
              aria-expanded={filtering}
              aria-controls="place-kinds"
              onClick={() => setFiltering(!filtering)}
              className="inline-flex min-h-11 items-center gap-2 rounded-md px-3 text-sm font-semibold text-sea hover:bg-sea-mist"
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              Showing {kinds.size} of {placeKinds.length} kinds
              <ChevronDown className={cn('h-4 w-4 transition-transform motion-reduce:transition-none', filtering && 'rotate-180')} aria-hidden="true" />
            </button>
          </div>
          <fieldset id="place-kinds" hidden={!filtering} className="min-w-0 pb-2 pt-2">
            <legend className="sr-only">Show on the map</legend>
            <div className="flex flex-wrap gap-2">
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
                      'inline-flex min-h-11 items-center gap-2 rounded-full border px-3.5 text-sm font-semibold transition-colors',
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

          {shown.length === 0 && <p className="mt-3 text-ink-soft">Nothing is switched on. Choose a kind of place above.</p>}
          {placeKinds
            .filter((k) => kinds.has(k.id))
            .map((k) => (
              <section key={k.id} aria-labelledby={`kind-${k.id}`} className="mt-5">
                <h4 id={`kind-${k.id}`} className="mb-1 font-sans text-sm font-semibold text-ink-soft">
                  {k.label}
                </h4>
                <ul>
                  {shown
                    .filter((p) => p.kind === k.id)
                    .map((p) => {
                      const { icon: Icon, marker } = kindStyle[p.kind];
                      return (
                        <li key={p.id} className="border-t border-limestone">
                          <button
                            id={`place-${p.id}`}
                            type="button"
                            onClick={() => select(p.id)}
                            className="flex min-h-14 w-full items-center gap-3 rounded-sm py-2 text-left transition-colors hover:text-sea"
                          >
                            {attractionOf(p)?.image ? (
                              <img src={`/images/places/${p.id}.webp`} alt="" width={144} height={144} loading="lazy" decoding="async" className="h-11 w-11 shrink-0 rounded-md object-cover" />
                            ) : (
                              <span className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-md', marker)}>
                                <Icon className="h-5 w-5" aria-hidden="true" />
                              </span>
                            )}
                            <span className="min-w-0">
                              <span className="block font-semibold leading-snug">{p.name}</span>
                              <span className="block text-sm text-ink-soft">{shortArea[p.area]}</span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                </ul>
              </section>
            ))}
        </>
      )}
    </>
  );
}

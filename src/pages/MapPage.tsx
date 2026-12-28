import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronDown, ChevronUp } from 'lucide-react';
import PageMeta from '../components/PageMeta';
import PlacesExplorer from '../sections/map/PlacesExplorer';
import DistrictsExplorer from '../sections/map/DistrictsExplorer';
import PopulationMethod from '../sections/map/PopulationMethod';
import { MapStageContext, type MapStage, type Sheet } from '../sections/map/mapStage';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';

const TABS = [
  { id: 'places', label: 'Places' },
  { id: 'districts', label: 'Districts' },
] as const;

const WIDE = '(min-width: 1024px)';
const HEIGHTS: Record<Sheet, string> = { peek: 'h-[10rem]', half: 'h-[56%]', full: 'h-[92%]' };

export default function MapPage() {
  const [params, setParams] = useSearchParams();
  const view = params.get('view') === 'districts' ? 'districts' : 'places';
  const [slot, setSlot] = useState<HTMLDivElement | null>(null);
  const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches);
  const opened = ['place', 'route', 'district', 'unit'].map((k) => params.get(k) ?? '').join(' ').trim();
  // A link to one place opens with its details showing.
  const [sheet, setSheet] = useState<Sheet>(() => (opened ? 'half' : 'peek'));
  // So does a search result chosen while the panel is folded.
  const [seen, setSeen] = useState(opened);
  if (seen !== opened) {
    setSeen(opened);
    if (opened && sheet === 'peek') setSheet('half');
  }
  const [tall, setTall] = useState(700);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const query = window.matchMedia(WIDE);
    const change = () => setWide(query.matches);
    query.addEventListener('change', change);
    return () => query.removeEventListener('change', change);
  }, []);
  useEffect(() => {
    if (!slot) return;
    const watch = new ResizeObserver(() => setTall(slot.clientHeight));
    watch.observe(slot);
    return () => watch.disconnect();
  }, [slot]);

  const stage = useMemo<MapStage>(
    () => ({
      slot,
      wide,
      sheet,
      setSheet,
      padding: wide
        ? { top: 40, right: 0, bottom: 0, left: 416 }
        : { top: 40, right: 0, left: 0, bottom: sheet === 'peek' ? 160 : Math.round(tall * 0.56) },
      scrollToTop: () => scroller.current?.scrollTo({ top: 0 }),
    }),
    [slot, wide, sheet, tall],
  );

  // A swipe on the handle does what pressing it does, in the direction of the swipe.
  const from = useRef<number | undefined>(undefined);
  const step = (up: boolean) => setSheet(up ? (sheet === 'peek' ? 'half' : 'full') : sheet === 'full' ? 'half' : 'peek');
  const swiped = useRef(false);

  return (
    <MapStageContext value={stage}>
      <PageMeta path="/map" />
      <Tabs
        value={view}
        onValueChange={(next) => setParams(next === 'districts' ? { view: 'districts' } : {}, { replace: true })}
        className="block bg-white pt-16 md:pt-20"
      >
        <div className="relative isolate h-[calc(100dvh-4rem-var(--banner,0rem))] min-h-[34rem] overflow-hidden bg-sea md:h-[calc(100dvh-5rem-var(--banner,0rem))]">
          <div
            className={cn(
              'absolute inset-x-0 bottom-0 z-10 flex flex-col rounded-t-2xl bg-white shadow-[0_-6px_30px_rgb(14_26_36/0.22)] transition-[height] duration-300 ease-out motion-reduce:transition-none',
              'lg:inset-x-auto lg:bottom-4 lg:left-4 lg:top-4 lg:h-auto lg:w-[25rem] lg:rounded-xl lg:shadow-[0_10px_40px_rgb(14_26_36/0.28)]',
              HEIGHTS[sheet],
            )}
          >
            <button
              type="button"
              aria-expanded={sheet !== 'peek'}
              aria-controls="map-panel"
              onPointerDown={(e) => {
                from.current = e.clientY;
                swiped.current = false;
              }}
              onPointerUp={(e) => {
                const moved = e.clientY - (from.current ?? e.clientY);
                if (Math.abs(moved) > 24) {
                  swiped.current = true;
                  step(moved < 0);
                }
              }}
              onClick={() => {
                if (!swiped.current) setSheet(sheet === 'peek' ? 'half' : 'peek');
                swiped.current = false;
              }}
              className="flex min-h-11 shrink-0 touch-none items-center justify-center gap-1.5 rounded-t-2xl text-sm font-semibold text-sea lg:hidden"
            >
              {sheet === 'peek' ? <ChevronUp className="h-4 w-4" aria-hidden="true" /> : <ChevronDown className="h-4 w-4" aria-hidden="true" />}
              {sheet === 'peek' ? 'Show the list' : 'Show more of the map'}
            </button>
            <div className="shrink-0 px-5 lg:pt-5">
              <h1 className="text-3xl leading-tight text-ink lg:text-4xl">Map of Alexandria</h1>
              <TabsList aria-label="Map views" className="mt-1 flex h-auto w-full justify-start gap-1 rounded-none border-b border-limestone bg-transparent p-0">
                {TABS.map((t) => (
                  <TabsTrigger
                    key={t.id}
                    value={t.id}
                    className="flex-none rounded-none border-0 border-b-2 border-transparent px-3 py-2.5 text-base font-semibold text-ink-soft shadow-none transition-colors hover:text-ink data-[state=active]:border-sea data-[state=active]:bg-transparent data-[state=active]:text-sea data-[state=active]:shadow-none"
                  >
                    {t.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>
            <div ref={scroller} id="map-panel" className={cn('relative min-h-0 flex-1 overflow-y-auto px-5 pb-6 pt-4', sheet === 'peek' && 'max-lg:invisible')}>
              <TabsContent value="places">
                <h2 className="sr-only">Landmarks and places</h2>
                <PlacesExplorer />
              </TabsContent>
              <TabsContent value="districts">
                <h2 className="sr-only">Districts and population</h2>
                <DistrictsExplorer />
              </TabsContent>
            </div>
          </div>
          <div ref={setSlot} className="absolute inset-0 z-0" />
        </div>
        <div className="alex-container pb-20 pt-6">
          {view === 'places' ? (
            <p className="max-w-3xl text-pretty text-sm text-ink-soft">
              On a phone, move the map with two fingers. Map and place positions © OpenStreetMap contributors, served by
              OpenFreeMap, so opening the map contacts their server. The plain blocks are incomplete: many buildings are
              missing, and most have no recorded height.
            </p>
          ) : (
            <PopulationMethod />
          )}
        </div>
      </Tabs>
    </MapStageContext>
  );
}

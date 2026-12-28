import { useSearchParams } from 'react-router-dom';
import PageMeta from '../components/PageMeta';
import PlacesExplorer from '../sections/map/PlacesExplorer';
import DistrictsExplorer from '../sections/map/DistrictsExplorer';
import PopulationMethod from '../sections/map/PopulationMethod';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const TABS = [
  { id: 'places', label: 'Landmarks and places' },
  { id: 'districts', label: 'Districts and population' },
] as const;

export default function MapPage() {
  const [params, setParams] = useSearchParams();
  const view = params.get('view') === 'districts' ? 'districts' : 'places';

  return (
    <div className="bg-white pb-20 pt-20">
      <PageMeta path="/map" />
      <div className="alex-container pt-6 md:pt-10">
        <h1 className="text-[clamp(2.25rem,1.6rem+2.4vw,3.5rem)] text-ink">Map of Alexandria</h1>
        <p className="mt-2 max-w-3xl text-pretty text-ink-soft">
          {view === 'places'
            ? 'Choose a place for its opening hours and directions, or to add it to your trip.'
            : 'Where people live, from the 19 districts down to 137 shiakhas and villages.'}
        </p>

        <Tabs
          value={view}
          onValueChange={(next) => setParams(next === 'districts' ? { view: 'districts' } : {}, { replace: true })}
          className="mt-4"
        >
          <TabsList
            aria-label="Map views"
            className="-mx-1 mb-4 h-auto w-auto justify-start gap-1 overflow-x-auto overflow-y-hidden rounded-none border-b border-limestone bg-transparent px-1 pb-2 pt-2"
          >
            {TABS.map((t) => (
              <TabsTrigger
                key={t.id}
                value={t.id}
                className="flex-none rounded-none border-0 border-b-2 border-transparent px-4 py-3 text-base font-semibold text-ink-soft shadow-none transition-colors hover:text-ink data-[state=active]:border-sea data-[state=active]:bg-transparent data-[state=active]:text-sea data-[state=active]:shadow-none"
              >
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent value="places">
            <h2 className="sr-only">Landmarks and places</h2>
            <PlacesExplorer />
          </TabsContent>
          <TabsContent value="districts">
            <h2 className="sr-only">Districts and population</h2>
            <DistrictsExplorer />
            <PopulationMethod />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

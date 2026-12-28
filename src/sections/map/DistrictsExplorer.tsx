import { lazy, Suspense, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowLeft, Search } from 'lucide-react';
import RouteErrorBoundary from '@/components/RouteErrorBoundary';
import SourceChip from '@/components/SourceChip';
import type { DistrictLevel } from '@/components/map/DistrictsMap';
import { districts } from '@/data/districtsData';
import { approx, area, densityLabels, densityOf, districtById, findUnits, people, unitById, unitsOf } from '@/lib/districts';
import { seaRamp } from '@/lib/palette';
import { cn } from '@/lib/utils';

const DistrictsMap = lazy(() => import('@/components/map/DistrictsMap'));

const ranked = [...districts].sort((a, b) => b.est2023 - a.est2023);
const largest = ranked[0].est2023;

const LEVELS: readonly { id: DistrictLevel; label: string }[] = [
  { id: 'districts', label: 'Districts' },
  { id: 'units', label: 'Shiakhas and villages' },
];

function Figure({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div>
      <dt className="text-sm text-ink-soft">{label}</dt>
      <dd className="font-display text-2xl font-semibold leading-tight text-ink">{value}</dd>
      {note && <dd className="text-xs text-ink-soft">{note}</dd>}
    </div>
  );
}

function DistrictPanel({ id, unitId, onSelect, onBack }: { id: string; unitId?: string; onSelect: (d: string, u?: string) => void; onBack: () => void }) {
  const district = districtById.get(id)!;
  const inside = unitsOf(id);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => heading.current?.focus({ preventScroll: true }), [id]);

  return (
    <section aria-labelledby="district-name">
      <button type="button" onClick={onBack} className="inline-flex min-h-10 items-center gap-2 rounded-sm text-sm font-semibold text-sea hover:text-ink">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        All districts
      </button>
      <h3 ref={heading} id="district-name" tabIndex={-1} className="mt-2 text-3xl text-ink !outline-none !shadow-none">
        {district.name}
      </h3>
      <p lang="ar" dir="rtl" className="w-fit text-xl text-ink-soft">
        {district.nameAr}
      </p>
      <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-4 border-y border-limestone py-4">
        <Figure label="People, mid-2023" value={people(district.est2023)} note="CAPMAS estimate" />
        <Figure label="People, 2017" value={people(district.census2017)} note="Census" />
        <Figure label="Area" value={area(district.km2)} />
        <Figure label="People per km²" value={approx(densityOf(district)!)} />
      </dl>
      {id === 'borg-el-arab' && (
        <p className="mt-3 text-pretty text-sm text-ink-soft">
          Sources differ on this district. Another CAPMAS list gives 92,175 people in January 2023, so part of the rise since
          2017 may come from a boundary change.
        </p>
      )}
      <h4 className="mt-6 font-sans text-base font-semibold text-ink">
        {inside.length === 1 ? 'One area' : `${inside.length} shiakhas and villages`}
      </h4>
      <table className="mt-2 w-full text-sm tabular-nums">
        <caption className="sr-only">Shiakhas and villages in {district.name}, with rough population estimates</caption>
        <thead>
          <tr className="text-left text-ink-soft">
            <th scope="col" className="py-2 pr-2 font-normal">Name</th>
            <th scope="col" className="py-2 pr-2 text-right font-normal">2023, rough</th>
            <th scope="col" className="py-2 text-right font-normal">2006 census</th>
          </tr>
        </thead>
        <tbody>
          {inside.map((u) => (
            <tr key={u.id} className={cn('border-t border-limestone align-top', u.id === unitId && 'bg-sea-mist')}>
              <th scope="row" className="py-1 pr-2 text-left font-semibold">
                <button
                  type="button"
                  aria-pressed={u.id === unitId}
                  onClick={() => onSelect(id, u.id === unitId ? undefined : u.id)}
                  className="min-h-9 rounded-sm text-left text-ink hover:text-sea"
                >
                  {u.name}
                  <span lang="ar" dir="rtl" className="block w-fit font-normal text-ink-soft">
                    {u.nameAr}
                  </span>
                </button>
              </th>
              <td className="py-2.5 pr-2 text-right text-ink">{u.est2023 === undefined ? 'None' : people(u.est2023)}</td>
              <td className="py-2.5 text-right text-ink-soft">{u.census2006 === undefined ? '–' : people(u.census2006)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export default function DistrictsExplorer() {
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const searchId = useId();
  const top = useRef<HTMLDivElement>(null);
  const unit = unitById.get(params.get('unit') ?? '');
  const [level, setLevel] = useState<DistrictLevel>(unit ? 'units' : 'districts');
  const district = unit ? districtById.get(unit.districtId) : districtById.get(params.get('district') ?? '');
  const found = useMemo(() => findUnits(query), [query]);

  const select = useCallback(
    (districtId?: string, unitId?: string) => {
      setParams(unitId ? { view: 'districts', unit: unitId } : districtId ? { view: 'districts', district: districtId } : { view: 'districts' }, { replace: true });
      if (unitId) setLevel('units');
      if (districtId && top.current && top.current.getBoundingClientRect().top < 0) top.current.scrollIntoView({ block: 'start' });
    },
    [setParams, setLevel],
  );

  const lastId = useRef<string | undefined>(undefined);
  const back = () => {
    lastId.current = district?.id;
    select();
  };

  // Back to the list: once it is drawn, return the keyboard to the district that was open.
  useEffect(() => {
    if (!district && lastId.current) document.getElementById(`district-${lastId.current}`)?.focus();
  }, [district]);

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
        <fieldset>
          <legend className="mb-2 font-semibold text-ink">Shade the map by</legend>
          <div className="inline-flex rounded-md border border-ink/20 bg-white p-1">
            {LEVELS.map((l) => (
              <button
                key={l.id}
                type="button"
                aria-pressed={level === l.id}
                onClick={() => setLevel(l.id)}
                className={cn(
                  'min-h-10 rounded px-4 text-sm font-semibold transition-colors',
                  level === l.id ? 'bg-sea text-white' : 'text-ink-soft hover:text-sea',
                )}
              >
                {l.label}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="sm:w-80">
          <label htmlFor={searchId} className="mb-2 block font-semibold text-ink">
            Find a shiakha or village
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
            <input
              id={searchId}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Bahig, Miami, سيدي بشر"
              autoComplete="off"
              className="h-12 w-full rounded-md border border-ink/25 bg-white pl-9 pr-3 text-ink placeholder:text-ink-soft"
            />
          </div>
        </div>
      </div>

      {query.trim() && (
        <div role="region" aria-label="Search results" className="mt-3 rounded-lg bg-limestone-wash p-3">
          <p role="status" className="px-2 text-sm text-ink-soft">
            {found.length === 0 ? 'No shiakha or village with that name.' : `${found.length} found`}
          </p>
          <ul className="flex flex-wrap gap-2 pt-2">
            {found.slice(0, 12).map((u) => (
              <li key={u.id}>
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    select(u.districtId, u.id);
                  }}
                  className="min-h-11 rounded-md border border-ink/15 bg-white px-3 py-1.5 text-left text-sm hover:border-sea"
                >
                  <span className="font-semibold text-ink">{u.name}</span>{' '}
                  <span className="text-ink-soft">{districtById.get(u.districtId)?.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div ref={top} className="mt-4 grid scroll-mt-28 gap-6 lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-8">
        <div>
          <RouteErrorBoundary silent>
            <Suspense
              fallback={
                <div role="status" className="grid h-[60vh] min-h-80 place-items-center rounded-lg bg-sea-mist text-sm font-semibold text-sea lg:h-[42rem]">
                  Loading the map…
                </div>
              }
            >
              <DistrictsMap
                level={level}
                districtId={district?.id}
                unitId={unit?.id}
                onSelect={select}
                className="h-[60vh] min-h-80 lg:h-[42rem]"
              />
            </Suspense>
          </RouteErrorBoundary>
          <div className="mt-3">
            <p className="text-sm font-semibold text-ink">People per km², 2023</p>
            <ul className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-soft">
              {densityLabels.map((label, i) => (
                <li key={label} className="flex items-center gap-2">
                  <span aria-hidden="true" className="h-3.5 w-6 rounded-sm outline outline-1 outline-ink/15" style={{ backgroundColor: seaRamp[i] }} />
                  {label}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="lg:h-[45rem] lg:overflow-y-auto lg:pr-2">
          {district ? (
            <DistrictPanel id={district.id} unitId={unit?.id} onSelect={select} onBack={back} />
          ) : (
            <section aria-labelledby="districts-title">
              <h3 id="districts-title" className="text-2xl text-ink">
                Districts by population
              </h3>
              <p className="mt-1 text-sm text-ink-soft">
                CAPMAS estimates, mid-2023. Together: {people(districts.reduce((sum, d) => sum + d.est2023, 0))} people.{' '}
                <SourceChip factId="districtPopulation" />
              </p>
              <ol className="mt-4">
                {ranked.map((d) => (
                  <li key={d.id}>
                    <button id={`district-${d.id}`} type="button" onClick={() => select(d.id)} className="group block w-full rounded-sm py-1.5 text-left">
                      <span className="flex items-baseline justify-between gap-4 text-sm">
                        <span className="font-semibold text-ink group-hover:text-sea">{d.name}</span>
                        <span className="tabular-nums text-ink-soft">{people(d.est2023)}</span>
                      </span>
                      <span aria-hidden="true" className="mt-1 block h-2 rounded-r bg-sea transition-colors group-hover:bg-ink" style={{ width: `${Math.max(0.6, (d.est2023 / largest) * 100)}%` }} />
                    </button>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

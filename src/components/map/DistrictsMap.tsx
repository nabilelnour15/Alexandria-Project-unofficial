import { useEffect, useState } from 'react';
import { LngLatBounds, type ExpressionSpecification, type MapLayerMouseEvent } from 'maplibre-gl';
import { palette, seaRamp } from '@/lib/palette';
import { densityOf, densitySteps, districtById, people, unitById } from '@/lib/districts';
import { GOVERNORATE_BOX, loadUnits, type UnitsFile } from './baseMap';
import { reducedMotion } from '@/lib/motion';
import { useBaseMap } from './useBaseMap';
import MapFrame from './MapFrame';

export type DistrictLevel = 'districts' | 'units';

const NO_DATA = '#D9D9D6';

const colorBy = (property: string): ExpressionSpecification => [
  'case',
  ['==', ['get', property], null],
  NO_DATA,
  ['step', ['get', property], seaRamp[0], ...densitySteps.flatMap((s, i) => [s, seaRamp[i + 1]])],
] as unknown as ExpressionSpecification;

const boxOfDistrict = ({ units }: UnitsFile, districtId: string, unitId?: string) => {
  const box = new LngLatBounds();
  for (const f of units.features) {
    if (unitId ? f.properties.id !== unitId : f.properties.d !== districtId) continue;
    for (const polygon of f.geometry.coordinates) for (const p of polygon[0]) box.extend([p[0], p[1]]);
  }
  return box;
};

/** Population density by district or by shiakha and village. The list beside it holds the same figures. */
export default function DistrictsMap({
  level,
  districtId,
  unitId,
  onSelect,
  className,
}: {
  level: DistrictLevel;
  districtId?: string;
  unitId?: string;
  onSelect: (districtId: string, unitId?: string) => void;
  className?: string;
}) {
  const { container, state, base } = useBaseMap(GOVERNORATE_BOX, 'Map of population density in Alexandria Governorate');
  const map = base?.map;
  const [file, setFile] = useState<UnitsFile>();
  const [failed, setFailed] = useState(false);
  const [tip, setTip] = useState<{ x: number; y: number; unitId: string }>();

  // Outlines go on once, under the street names.
  useEffect(() => {
    if (!map) return;
    let gone = false;
    loadUnits()
      .then((data) => {
        if (gone) return;
        const labels = map.getStyle().layers.filter((l) => l.type === 'symbol').map((l) => l.id);
        const below = labels[0];
        // Dark text on a white edge, so names read on every shade of blue.
        for (const id of labels) {
          map.setPaintProperty(id, 'text-color', palette.ink);
          map.setPaintProperty(id, 'text-halo-color', '#fff');
          map.setPaintProperty(id, 'text-halo-width', 1.6);
        }
        map.addSource('units', {
          type: 'geojson',
          data: {
            ...data.units,
            features: data.units.features.map((f) => ({
              ...f,
              properties: {
                ...f.properties,
                unit: densityOf(unitById.get(f.properties.id)!) ?? null,
                district: densityOf(districtById.get(f.properties.d)!) ?? null,
              },
            })),
          },
        });
        map.addSource('borders', { type: 'geojson', data: data.borders });
        map.addLayer({ id: 'density', type: 'fill', source: 'units', paint: { 'fill-opacity': 0.82 } }, below);
        map.addLayer({ id: 'unit-lines', type: 'line', source: 'units', paint: { 'line-color': '#fff', 'line-width': 0.8, 'line-opacity': 0.8 } }, below);
        map.addLayer({ id: 'district-lines', type: 'line', source: 'borders', paint: { 'line-color': palette.ink, 'line-width': 1.2 } }, below);
        map.addLayer({ id: 'picked', type: 'line', source: 'units', filter: ['==', ['get', 'id'], ''], layout: { 'line-join': 'round' }, paint: { 'line-color': '#F2C230', 'line-width': 3.5 } }, below);
        setFile(data);
      })
      .catch((error: unknown) => {
        console.error('District outlines failed to load', error);
        if (!gone) setFailed(true);
      });
    return () => {
      gone = true;
    };
  }, [map]);

  useEffect(() => {
    if (!map || !file) return;
    map.setPaintProperty('density', 'fill-color', colorBy(level === 'units' ? 'unit' : 'district'));
    map.setLayoutProperty('unit-lines', 'visibility', level === 'units' ? 'visible' : 'none');
  }, [map, file, level]);

  useEffect(() => {
    if (!map || !file) return;
    map.setFilter('picked', unitId ? ['==', ['get', 'id'], unitId] : ['==', ['get', 'd'], districtId ?? '']);
    // Inside a district every shiakha outline is drawn; the shared ones read as a light grid.
    map.setPaintProperty('picked', 'line-width', unitId ? 3.5 : 1.6);
    const box = districtId ? boxOfDistrict(file, districtId, unitId) : new LngLatBounds(...GOVERNORATE_BOX);
    if (!box.isEmpty()) map.fitBounds(box, { padding: 40, maxZoom: 15, animate: !reducedMotion() });
  }, [map, file, districtId, unitId]);

  useEffect(() => {
    if (!map || !file) return;
    const idAt = (e: MapLayerMouseEvent) => e.features?.[0]?.properties.id as string | undefined;
    const move = (e: MapLayerMouseEvent) => {
      map.getCanvas().style.cursor = 'pointer';
      const id = idAt(e);
      setTip(id ? { x: e.point.x, y: e.point.y, unitId: id } : undefined);
    };
    const leave = () => {
      map.getCanvas().style.cursor = '';
      setTip(undefined);
    };
    const click = (e: MapLayerMouseEvent) => {
      const unit = unitById.get(idAt(e) ?? '');
      if (unit) onSelect(unit.districtId, level === 'units' ? unit.id : undefined);
    };
    map.on('mousemove', 'density', move);
    map.on('mouseleave', 'density', leave);
    map.on('click', 'density', click);
    return () => {
      map.off('mousemove', 'density', move);
      map.off('mouseleave', 'density', leave);
      map.off('click', 'density', click);
    };
  }, [map, file, level, onSelect]);

  const tipUnit = tip && unitById.get(tip.unitId);
  const tipDistrict = tipUnit && districtById.get(tipUnit.districtId);
  const tipFor = level === 'units' ? tipUnit : tipDistrict;

  return (
    <MapFrame container={container} state={failed ? 'failed' : state} className={className}>
      {tip && tipFor && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute z-10 max-w-60 -translate-x-1/2 -translate-y-full rounded-md bg-ink px-3 py-2 text-sm leading-snug text-white"
          style={{ left: Math.max(110, Math.min(tip.x, (container.current?.clientWidth ?? 0) - 110)), top: Math.max(76, tip.y - 12) }}
        >
          <span className="block font-semibold">{tipFor.name}</span>
          <span className="block text-white/85">
            {tipFor.est2023 === undefined ? 'No estimate' : `About ${people(tipFor.est2023)} people`}
            {level === 'units' && tipDistrict && `, ${tipDistrict.name}`}
          </span>
        </div>
      )}
    </MapFrame>
  );
}

import { useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import type { Feature, LineString } from 'geojson';
import { LngLatBounds, Marker, type GeoJSONSource } from 'maplibre-gl';
import { palette } from '@/lib/palette';
import type { Place } from '@/data/placesData';
import { reducedMotion } from '@/lib/motion';
import { CITY_BOX } from './baseMap';
import { useBaseMap } from './useBaseMap';
import { kindStyle } from './kindStyle';
import MapFrame from './MapFrame';

const boxOf = (places: readonly Place[]) =>
  places.reduce((box, p) => box.extend([p.at[0], p.at[1]]), new LngLatBounds());

/**
 * The stops of one day on a street map, numbered in order and joined by a dashed line.
 * The same places must be reachable from a list on the page: markers stay out of the
 * keyboard order. The visitor map on /map is city/CityMap.tsx.
 */
export default function PlacesMap({
  places,
  label,
  className,
}: {
  places: readonly Place[];
  label: string;
  className?: string;
}) {
  const { container, state, base, styled } = useBaseMap({ bounds: CITY_BOX, label });
  const map = base?.map;

  // One detached element per place; React draws the marker into it through a portal.
  const markers = useMemo(
    () => places.map((place) => ({ place, element: document.createElement('div') })),
    [places],
  );
  useEffect(() => {
    if (!map) return;
    const added = markers.map(({ place, element }) =>
      new Marker({ element, anchor: 'center' }).setLngLat([place.at[0], place.at[1]]).addTo(map),
    );
    for (const { element } of markers) {
      // MapLibre makes markers focusable; the list is the keyboard route.
      element.removeAttribute('tabindex');
      element.removeAttribute('role');
      element.removeAttribute('aria-label');
      element.setAttribute('aria-hidden', 'true');
    }
    return () => added.forEach((m) => m.remove());
  }, [map, markers]);

  // The dashed line through a day's stops.
  useEffect(() => {
    if (!map || !styled) return;
    const data: Feature<LineString> = {
      type: 'Feature',
      properties: {},
      geometry: { type: 'LineString', coordinates: places.map((p) => [...p.at]) },
    };
    const source = map.getSource<GeoJSONSource>('route');
    if (source) {
      source.setData(data);
      return;
    }
    map.addSource('route', { type: 'geojson', data });
    map.addLayer({
      id: 'route',
      type: 'line',
      source: 'route',
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': palette.sea, 'line-width': 3, 'line-dasharray': [0.5, 2] },
    });
  }, [map, styled, places]);

  useEffect(() => {
    if (!map || places.length === 0) return;
    map.fitBounds(boxOf(places), { padding: 56, maxZoom: 15, animate: !reducedMotion() });
  }, [map, places]);

  return (
    <MapFrame container={container} state={state} className={`rounded-lg outline outline-1 -outline-offset-1 outline-ink/10 ${className ?? ''}`}>
      {map &&
        markers.map(({ place, element }, i) => {
          return createPortal(
            <span className="group relative grid h-9 w-9 place-items-center">
              <span className={`grid h-8 w-8 place-items-center rounded-full border-2 border-white shadow-md ${kindStyle[place.kind].marker}`}>
                <span className="text-sm font-bold tabular-nums">{i + 1}</span>
              </span>
              <span className="pointer-events-none absolute bottom-full mb-1 whitespace-nowrap rounded bg-ink px-2 py-1 text-xs font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100">
                {place.name}
              </span>
            </span>,
            element,
            place.id,
          );
        })}
    </MapFrame>
  );
}

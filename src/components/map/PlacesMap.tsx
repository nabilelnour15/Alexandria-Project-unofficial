import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Feature, LineString } from 'geojson';
import { LngLatBounds, Marker, type GeoJSONSource } from 'maplibre-gl';
import { cn } from '@/lib/utils';
import { palette } from '@/lib/palette';
import type { Place } from '@/data/placesData';
import { reducedMotion } from '@/lib/motion';
import { CITY_BOX } from './baseMap';
import { useBaseMap } from './useBaseMap';
import { kindStyle } from './kindStyle';
import MapFrame from './MapFrame';

/** Below this zoom markers shrink to dots, because downtown places would cover each other. */
const PIN_ZOOM = 13.2;

const boxOf = (places: readonly Place[]) =>
  places.reduce((box, p) => box.extend([p.at[0], p.at[1]]), new LngLatBounds());

/**
 * Places on a street map. With `route`, the places are numbered in order and joined
 * by a dashed line. The same places must be reachable from a list on the page: markers
 * are a mouse and touch shortcut and stay out of the keyboard order.
 */
export default function PlacesMap({
  places,
  selectedId,
  onSelect,
  route = false,
  label,
  className,
}: {
  places: readonly Place[];
  selectedId?: string;
  onSelect?: (id: string) => void;
  route?: boolean;
  label: string;
  className?: string;
}) {
  const { container, state, base } = useBaseMap(CITY_BOX, label);
  const map = base?.map;
  const [pins, setPins] = useState(false);

  useEffect(() => {
    if (!map) return;
    const onZoom = () => setPins(map.getZoom() >= PIN_ZOOM);
    map.on('zoom', onZoom);
    return () => void map.off('zoom', onZoom);
  }, [map]);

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
    if (!map || !route) return;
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
  }, [map, places, route]);

  // Frame a route whenever it changes. The city map frames itself only on a filter.
  useEffect(() => {
    if (!map || places.length === 0) return;
    map.fitBounds(boxOf(places), { padding: 56, maxZoom: 15, animate: !reducedMotion() });
  }, [map, places]);

  useEffect(() => {
    const place = places.find((p) => p.id === selectedId);
    if (!map || !place) return;
    map.flyTo({ center: [...place.at], zoom: Math.max(map.getZoom(), 14.5), animate: !reducedMotion(), duration: 900 });
  }, [map, places, selectedId]);

  return (
    <MapFrame container={container} state={state} className={className}>
      {map &&
        markers.map(({ place, element }, i) => {
          const { icon: Icon, marker } = kindStyle[place.kind];
          const selected = place.id === selectedId;
          const big = pins || selected || route;
          return createPortal(
            <button
              type="button"
              tabIndex={-1}
              onClick={() => onSelect?.(place.id)}
              className={cn('group relative grid place-items-center', big ? 'h-9 w-9' : 'h-7 w-7', selected && 'z-10')}
            >
              <span
                className={cn(
                  'grid place-items-center rounded-full border-2 border-white shadow-md transition-transform group-hover:scale-110',
                  marker,
                  big ? 'h-8 w-8' : 'h-4 w-4',
                  selected && 'scale-125 outline outline-[3px] outline-tram',
                )}
              >
                {route ? (
                  <span className="text-sm font-bold tabular-nums">{i + 1}</span>
                ) : (
                  big && <Icon className="h-4 w-4" />
                )}
              </span>
              <span
                className={cn(
                  'pointer-events-none absolute bottom-full mb-1 whitespace-nowrap rounded bg-ink px-2 py-1 text-xs font-semibold text-white transition-opacity',
                  selected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100',
                )}
              >
                {place.name}
              </span>
            </button>,
            element,
            place.id,
          );
        })}
    </MapFrame>
  );
}

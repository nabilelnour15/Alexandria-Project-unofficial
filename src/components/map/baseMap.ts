// Shared MapLibre setup. Import it only from lazy-loaded components: the library is about 1 MB.
//
// Street data: OpenFreeMap (free, no key), built from OpenStreetMap. If it can't be reached,
// the map falls back to the site's own district outlines, so markers still make sense.

import type { Feature, FeatureCollection, MultiLineString, MultiPolygon } from 'geojson';
import { Map as MapLibre, NavigationControl, setWorkerUrl, type StyleSpecification } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { mapPalette, palette } from '@/lib/palette';

setWorkerUrl(workerUrl);

export type LngLatBox = [[number, number], [number, number]];

/** Qaitbay to Abu Qir. */
export const CITY_BOX: LngLatBox = [[29.86, 31.165], [30.05, 31.305]];
/** Every district. The desert south of Borg El Arab, where almost nobody lives, runs off the bottom. */
export const GOVERNORATE_BOX: LngLatBox = [[29.42, 30.78], [30.14, 31.34]];

const STYLE_URL = 'https://tiles.openfreemap.org/styles/positron';

export interface UnitsFile {
  readonly units: FeatureCollection<MultiPolygon, { id: string; d: string }>;
  readonly borders: Feature<MultiLineString>;
}

let unitsRequest: Promise<UnitsFile> | undefined;
export const loadUnits = (): Promise<UnitsFile> => {
  unitsRequest ??= fetch('/geo/alexandria-units.json')
    .then((r) => {
      if (!r.ok) throw new Error(`District outlines: HTTP ${r.status}`);
      return r.json() as Promise<UnitsFile>;
    })
    .catch((error: unknown) => {
      unitsRequest = undefined; // let the next map try again
      throw error;
    });
  return unitsRequest;
};

/** Recolours the street style to the site palette and keeps one Latin label per place. */
const adapt = (style: StyleSpecification): StyleSpecification => ({
  ...style,
  layers: style.layers.map((layer) => {
    if (layer.type === 'background') return { ...layer, paint: { ...layer.paint, 'background-color': mapPalette.land } };
    if (layer.id === 'water' && layer.type === 'fill') return { ...layer, paint: { ...layer.paint, 'fill-color': mapPalette.water } };
    if ((layer.id === 'park' || layer.id === 'landcover_wood') && layer.type === 'fill') {
      return { ...layer, paint: { ...layer.paint, 'fill-color': mapPalette.green } };
    }
    // Arabic labels need an extra plugin to join their letters, so the map shows the Latin name only.
    if (layer.type === 'symbol' && JSON.stringify(layer.layout?.['text-field'] ?? '').includes('name')) {
      return {
        ...layer,
        layout: { ...layer.layout, 'text-field': ['coalesce', ['get', 'name_en'], ['get', 'name:latin'], ''] },
        paint: { ...layer.paint, 'text-color': palette.inkSoft },
      };
    }
    return layer;
  }),
});

const outlineStyle = async (): Promise<StyleSpecification> => {
  const { units } = await loadUnits();
  return {
    version: 8,
    sources: { land: { type: 'geojson', data: units } },
    layers: [
      { id: 'background', type: 'background', paint: { 'background-color': mapPalette.water } },
      { id: 'land', type: 'fill', source: 'land', paint: { 'fill-color': mapPalette.land, 'fill-outline-color': palette.limestone } },
    ],
  };
};

export interface BaseMap {
  readonly map: MapLibre;
  /** False when only the district outlines could be shown. */
  readonly streets: boolean;
}

/** Creates a map and resolves once its style is ready. Throws when the browser has no WebGL. */
export async function createBaseMap(
  container: HTMLElement,
  { bounds, signal, label }: { bounds: LngLatBox; signal: AbortSignal; label: string },
): Promise<BaseMap> {
  let streets = true;
  const style = await fetch(STYLE_URL, { signal })
    .then((r) => {
      if (!r.ok) throw new Error(`Map style: HTTP ${r.status}`);
      return r.json() as Promise<StyleSpecification>;
    })
    .then(adapt)
    .catch((error: unknown) => {
      if (signal.aborted) throw error;
      streets = false;
      return outlineStyle();
    });
  signal.throwIfAborted();

  const map = new MapLibre({
    container,
    style,
    bounds,
    fitBoundsOptions: { padding: 32 },
    maxBounds: [[28.9, 29.95], [30.6, 31.65]],
    minZoom: 7,
    maxZoom: 18,
    dragRotate: false,
    pitchWithRotate: false,
    touchPitch: false,
    // One finger scrolls the page and two move the map, so phones never get stuck on it.
    cooperativeGestures: true,
    attributionControl: { compact: true },
    locale: { 'Map.Title': label },
  });
  map.touchZoomRotate.disableRotation();
  map.addControl(new NavigationControl({ showCompass: false }), 'top-right');
  signal.addEventListener('abort', () => map.remove(), { once: true });
  await new Promise<void>((resolve) => map.once('style.load', () => resolve()));
  signal.throwIfAborted();
  return { map, streets };
}


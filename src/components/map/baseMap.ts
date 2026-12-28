// Shared MapLibre setup. Import it only from lazy-loaded components: the library is about 1 MB.
//
// Street data: OpenFreeMap (free, no key), built from OpenStreetMap. If it can't be reached,
// the map falls back to the site's own district outlines, so markers still make sense.

import type { Feature, FeatureCollection, MultiLineString, MultiPolygon } from 'geojson';
import { Map as MapLibre, NavigationControl, setWorkerUrl, type FilterSpecification, type LineLayerSpecification, type StyleSpecification } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { cityPalette, mapPalette, palette } from '@/lib/palette';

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

/** `quiet` is a pale background for data; `rich` is the visitor map. */
export type Look = 'quiet' | 'rich';

/** Recolours the street style to the site palette and keeps one Latin label per place. */
const adapt = (style: StyleSpecification, look: Look): StyleSpecification => ({
  ...style,
  layers: style.layers.filter((l) => !(look === 'rich' ? /shield|label_city/ : /shield/).test(l.id)).flatMap((layer) => {
    const rich = look === 'rich';
    const colors = rich ? cityPalette : mapPalette;
    if (layer.type === 'background') return { ...layer, paint: { ...layer.paint, 'background-color': colors.land } };
    if (layer.id === 'water' && layer.type === 'fill') {
      const water = { ...layer, paint: { ...layer.paint, 'fill-color': colors.water } };
      if (!rich) return water;
      // Pale water along the shore and a light edge, so the coast reads at a glance.
      const shore = (id: string, color: string, opacity: number, near: number, far: number, inside: boolean): LineLayerSpecification => ({
        id, type: 'line', source: layer.source, 'source-layer': 'water', filter: ['==', ['get', 'class'], 'ocean'],
        layout: { 'line-join': 'round' },
        paint: {
          'line-color': color,
          // Up close a wide band breaks up at sharp corners, so it fades first.
          'line-opacity': inside ? ['interpolate', ['linear'], ['zoom'], 14, opacity, 15.4, 0] : opacity,
          'line-width': ['interpolate', ['exponential', 2], ['zoom'], 11, far, 16, near],
          ...(inside && {
            'line-offset': ['interpolate', ['exponential', 2], ['zoom'], 11, far / 2, 16, near / 2],
            'line-blur': ['interpolate', ['exponential', 2], ['zoom'], 11, far / 3, 16, near / 3],
          }),
        },
      });
      return [
        water,
        shore('shallows-wide', cityPalette.shallow, 0.22, 60, 7, true),
        shore('shallows', cityPalette.shallow, 0.4, 24, 3, true),
        shore('shore', cityPalette.road, 0.8, 4, 1, false),
      ];
    }
    if ((layer.id === 'park' || layer.id === 'landcover_wood') && layer.type === 'fill') {
      return { ...layer, paint: { ...layer.paint, 'fill-color': colors.green } };
    }
    if (rich && layer.type === 'line' && 'source-layer' in layer && layer['source-layer'] === 'transportation' && !/rail/.test(layer.id)) {
      const color = layer.id === 'road_pier' ? cityPalette.land : /casing/.test(layer.id) ? cityPalette.roadEdge : cityPalette.road;
      return { ...layer, paint: { ...layer.paint, 'line-color': color } };
    }
    if (rich && layer.id === 'road_area_pier' && layer.type === 'fill') return { ...layer, paint: { ...layer.paint, 'fill-color': cityPalette.land } };
    if (rich && layer.id === 'landuse_residential' && layer.type === 'fill') return { ...layer, paint: { ...layer.paint, 'fill-color': '#EADFC8' } };
    if (rich && layer.id === 'building' && layer.type === 'fill') {
      return { ...layer, paint: { ...layer.paint, 'fill-color': cityPalette.block, 'fill-outline-color': cityPalette.roadEdge } };
    }
    // Arabic labels need an extra plugin to join their letters, so the map shows the Latin name only.
    if (layer.type === 'symbol' && JSON.stringify(layer.layout?.['text-field'] ?? '').includes('name')) {
      const named = ['==', ['to-number', ['get', 'name'], -1], -1] as unknown as FilterSpecification;
      return {
        ...layer,
        // Desert plots that are only numbered say nothing to a visitor.
        ...(layer.id === 'label_other' && { filter: (layer.filter ? ['all', layer.filter, named] : named) as FilterSpecification }),
        layout: {
          ...layer.layout,
          // OpenStreetMap gives some of the bays a German name as their English one; those go unnamed.
          'text-field': ['case', ['in', 'Bucht', ['coalesce', ['get', 'name_en'], '']], '', ['coalesce', ['get', 'name_en'], ['get', 'name:latin'], '']],
        },
        paint:
          rich && layer.id.startsWith('water')
            ? { ...layer.paint, 'text-color': '#fff', 'text-halo-color': 'rgba(11,60,93,.55)', 'text-halo-width': 1 }
            : { ...layer.paint, 'text-color': palette.inkSoft },
      };
    }
    return layer;
  }),
});

const outlineStyle = async (look: Look): Promise<StyleSpecification> => {
  const colors = look === 'rich' ? cityPalette : mapPalette;
  const { units } = await loadUnits();
  return {
    version: 8,
    sources: { land: { type: 'geojson', data: units } },
    layers: [
      { id: 'background', type: 'background', paint: { 'background-color': colors.water } },
      { id: 'land', type: 'fill', source: 'land', paint: { 'fill-color': colors.land, 'fill-outline-color': palette.limestone } },
    ],
  };
};

export interface BaseMap {
  readonly map: MapLibre;
  /** False when only the district outlines could be shown. */
  readonly streets: boolean;
}

export interface MapOptions {
  readonly bounds: LngLatBox;
  readonly label: string;
  readonly look?: Look;
  /** Lets the visitor tilt and turn the map. */
  readonly tilts?: boolean;
}

/** Creates a map and resolves once its style is ready. Throws when the browser has no WebGL. */
export async function createBaseMap(
  container: HTMLElement,
  { bounds, signal, label, look = 'quiet', tilts = false }: MapOptions & { signal: AbortSignal },
): Promise<BaseMap> {
  let streets = true;
  const style = await fetch(STYLE_URL, { signal })
    .then((r) => {
      if (!r.ok) throw new Error(`Map style: HTTP ${r.status}`);
      return r.json() as Promise<StyleSpecification>;
    })
    .then((s) => adapt(s, look))
    .catch((error: unknown) => {
      if (signal.aborted) throw error;
      streets = false;
      return outlineStyle(look);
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
    maxPitch: 70,
    dragRotate: tilts,
    pitchWithRotate: tilts,
    touchPitch: tilts,
    canvasContextAttributes: { antialias: tilts },
    // One finger scrolls the page and two move the map, so phones never get stuck on it.
    cooperativeGestures: true,
    attributionControl: { compact: true },
    locale: { 'Map.Title': label },
  });
  if (!tilts) map.touchZoomRotate.disableRotation();
  map.addControl(new NavigationControl({ showCompass: tilts, visualizePitch: tilts }), 'top-right');
  signal.addEventListener('abort', () => map.remove(), { once: true });
  await new Promise<void>((resolve) => map.once('style.load', () => resolve()));
  signal.throwIfAborted();
  return { map, streets };
}


import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Feature, LineString } from 'geojson';
import { Marker, type ExpressionSpecification, type FilterSpecification, type GeoJSONSource, type Map as MapLibre, type PaddingOptions } from 'maplibre-gl';
import { Box, Map as MapIcon, TowerControl } from 'lucide-react';
import { attractionOf, type Place } from '@/data/placesData';
import { cityPalette } from '@/lib/palette';
import { reducedMotion } from '@/lib/motion';
import { cn } from '@/lib/utils';
import MapFrame from '../MapFrame';
import { CITY_BOX, type LngLatBox } from '../baseMap';
import { kindStyle } from '../kindStyle';
import { useBaseMap } from '../useBaseMap';
import { useRoom } from '../useRoom';
import { arrange, labelOf, type Level } from './arrange';
import { LandmarkLayer, SUN, topOnScreen } from './landmarkLayer';
import { pharos, placements, type Placement } from './placements';

/** Looking over the city towards the sea, so the Corniche runs across the screen. */
const HOME = { bearing: -38, pitch: 56 } as const;
const HOME_BOX: LngLatBox = [[29.882, 31.185], [29.95, 31.235]];
/** On a phone held upright there is only room for the harbour. */
const HARBOUR_BOX: LngLatBox = [[29.884, 31.186], [29.912, 31.214]];
const CLOSE = { bearing: -32, pitch: 62 } as const;
const FLAT = { bearing: 0, pitch: 0 } as const;
/** Metres round the equator. */
const EARTH_ROUND = 40_075_016.7;
const WITH_PHAROS = [pharos, ...placements.filter((p) => p.id !== 'qaitbay')];

/** Phones and computers with little memory or a data saver start with the flat map. */
const isModest = () => {
  const n = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  return (n.deviceMemory ?? 8) <= 2 || navigator.hardwareConcurrency <= 2 || n.connection?.saveData === true;
};

/** Frames a second below which the tilted map isn't worth having. */
const TOO_SLOW = 9;

let glided = false;
/** Whether this device's speed has been checked, and the last choice of view, for as long as the site is open. */
let measured = false;
let chosen: boolean | undefined;

const homeCamera = (map: MapLibre, tilted: boolean, padding: PaddingOptions) => {
  const view = tilted ? HOME : FLAT;
  const { clientWidth, clientHeight } = map.getContainer();
  const box = !tilted ? CITY_BOX : clientWidth < clientHeight ? HARBOUR_BOX : HOME_BOX;
  const camera = map.cameraForBounds(box, { bearing: view.bearing, padding: tilted ? 0 : 24 });
  return { ...view, padding, center: camera?.center ?? HOME_BOX[0], zoom: Math.min(13.6, camera?.zoom ?? 12) };
};

const CONTROL = 'inline-flex min-h-10 items-center gap-2 rounded-md bg-white px-3 text-sm font-semibold text-ink shadow-md transition-colors hover:text-sea aria-pressed:bg-sea aria-pressed:text-white';

/**
 * The visitor map: a tilted city with the landmark models in their places. The same places
 * must be reachable from a list on the page, because markers and models are a mouse and
 * touch shortcut and stay out of the keyboard order.
 */
export default function CityMap({
  places,
  selectedId,
  onSelect,
  route,
  padding,
  className,
}: {
  places: readonly Place[];
  selectedId?: string;
  onSelect: (id: string) => void;
  /** Numbers the places in order and joins them with a line. */
  route: boolean;
  /** Room taken by panels that float over the map. */
  padding: PaddingOptions;
  className?: string;
}) {
  const { container, state, base, styled } = useBaseMap({ bounds: CITY_BOX, label: 'Map of landmarks and places in Alexandria', look: 'rich', tilts: true });
  const map = base?.map;
  const [tilted, setTilted] = useState(() => chosen ?? !isModest());
  const tilt = useCallback((on: boolean) => {
    chosen = on;
    setTilted(on);
  }, []);
  const [lost, setLost] = useState(false);
  const [layer, setLayer] = useState<LandmarkLayer>();
  const [standing, setStanding] = useState<ReadonlySet<string>>(new Set());
  const [levels, setLevels] = useState<ReadonlyMap<string, Level>>(new Map());
  const room = useRoom(map, padding);
  const started = useRef(false);

  // ---- Buildings and models ----
  useEffect(() => {
    if (!map || !styled) return;
    map.setSky({
      'sky-color': cityPalette.sky, 'horizon-color': cityPalette.horizon, 'fog-color': cityPalette.horizon,
      'sky-horizon-blend': 0.7, 'horizon-fog-blend': 0.6, 'fog-ground-blend': 0.72,
    });
    map.setLight({ anchor: 'map', position: [1.3, SUN.bearing, 90 - SUN.above], intensity: 0.32, color: '#FFF3DC' });
  }, [map, styled]);

  useEffect(() => {
    if (!map || !styled || !base.streets || map.getLayer('blocks')) return;
    const layers = map.getStyle().layers;
    const building = layers.find((l) => l.id === 'building');
    if (!building || !('source' in building)) return;
    const height: ExpressionSpecification = ['coalesce', ['get', 'render_height'], 5];
    const spots = placements.flatMap((p) => p.instead?.map((at) => [...at]) ?? []);
    map.addLayer(
      {
        id: 'blocks', type: 'fill-extrusion', source: building.source, 'source-layer': 'building', minzoom: 13,
        layout: { visibility: 'none' },
        // A model stands in for the map's own plain block of the same building.
        filter: ['>', ['distance', { type: 'MultiPoint', coordinates: spots }], 1] as unknown as FilterSpecification,
        paint: {
          'fill-extrusion-color': ['interpolate', ['linear'], height, 0, cityPalette.block, 60, cityPalette.blockTall],
          'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 13, 0, 14, height],
          'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
          'fill-extrusion-vertical-gradient': true,
        },
      },
      layers.find((l) => l.type === 'symbol')?.id,
    );
  }, [map, styled, base]);

  useEffect(() => {
    if (!map || !styled) return;
    const showBlocks = (on: boolean) => {
      if (map.getLayer('blocks')) map.setLayoutProperty('blocks', 'visibility', on ? 'visible' : 'none');
    };
    if (!tilted) {
      showBlocks(false);
      return;
    }
    let made: LandmarkLayer | undefined;
    // Streets first: the models wait until the map has something to stand them on.
    const wait = window.setTimeout(() => {
      if (!map.style) return;
      showBlocks(true);
      made = new LandmarkLayer(placements, reducedMotion(), (id) => setStanding((s) => new Set([...s, id])));
      map.addLayer(made, map.getStyle().layers.find((l) => l.type === 'symbol')?.id);
      setLayer(made);
    }, 600);
    return () => {
      window.clearTimeout(wait);
      if (!made) return;
      made.close();
      if (!map._removed && map.style && map.getLayer(made.id)) map.removeLayer(made.id);
      setLayer(undefined);
      setStanding(new Set());
    };
  }, [map, styled, tilted]);

  const shown: readonly Placement[] = lost ? WITH_PHAROS : placements;
  useEffect(() => layer?.show(shown), [layer, shown]);

  // ---- Camera ----
  const goTo = useCallback(
    (to: MapLibre, place: Pick<Place, 'at'>, tilt: boolean, p?: Placement) => {
      const { top = 0, bottom = 0 } = room.current;
      const free = Math.max(200, to.getContainer().clientHeight - Number(top) - Number(bottom));
      let zoom = Math.max(15.2, Math.min(16, to.getZoom()));
      let down = 0;
      if (p) {
        // Close enough for the model to fill a good part of the view, but not taller than half of it.
        const tallAt = (z: number) => (p.height * Math.sin((CLOSE.pitch * Math.PI) / 180) * 512 * 2 ** z) / (EARTH_ROUND * Math.cos((p.at[1] * Math.PI) / 180));
        zoom = Math.min(17.9, 16.9 - Math.log2(p.size / 160), Math.log2((free * 0.5) / tallAt(0)));
        if (tilt) down = Math.min(tallAt(zoom) / 2, free * 0.18);
      }
      to.flyTo({
        center: [...(p?.at ?? place.at)] as [number, number], zoom, offset: [0, down], padding: room.current,
        ...(tilt ? { ...CLOSE, ...(p?.bearing !== undefined && { bearing: p.bearing }) } : FLAT),
        duration: reducedMotion() ? 0 : 2200, essential: false,
      });
    },
    [room],
  );

  const selected = places.find((p) => p.id === selectedId);
  const model = tilted && selected ? shown.find((p) => p.place === selected.id) : undefined;
  const wasTilted = useRef(tilted);
  const gliding = useRef(false);
  useEffect(() => {
    if (!map) return;
    const first = !started.current;
    started.current = true;
    const turned = wasTilted.current !== tilted;
    wasTilted.current = tilted;
    if (selected) {
      goTo(map, selected, tilted, model);
      return;
    }
    if (!first) {
      // Closing a place leaves the map where it is; switching the view keeps the place in the middle.
      const to = gliding.current ? homeCamera(map, tilted, room.current) : { ...(tilted ? HOME : FLAT), padding: room.current };
      if (turned) map.easeTo({ ...to, duration: reducedMotion() ? 0 : 900 });
      return;
    }
    const home = homeCamera(map, tilted, room.current);
    if (!tilted || reducedMotion() || glided) {
      map.jumpTo(home);
      return;
    }
    glided = true;
    map.jumpTo({ ...home, center: [29.985, 31.262], zoom: home.zoom + 0.5, bearing: HOME.bearing - 34 });
    map.easeTo({ ...home, duration: 5200, easing: (t) => 1 - (1 - t) ** 3 });
    gliding.current = true;
    map.once('moveend', () => {
      gliding.current = false;
    });
  }, [map, selected, model, tilted, goTo, room]);

  // A device that can't keep up while the camera flies gets the flat map instead.
  useEffect(() => {
    if (!map || !tilted || measured) return;
    const from = performance.now() + 1500; // the map is still loading before that
    let last = 0;
    let time = 0;
    let frames = 0;
    const move = (e: { originalEvent?: unknown }) => {
      const now = performance.now();
      // A visitor's own drag moves at the speed of the hand.
      if (e.originalEvent || now < from || document.visibilityState !== 'visible') {
        last = 0;
        return;
      }
      if (last) {
        time += now - last;
        frames++;
      }
      last = now;
      if (time < 2500) return;
      measured = true;
      map.off('move', move);
      if ((frames * 1000) / time < TOO_SLOW) tilt(false);
    };
    const end = () => {
      last = 0;
    };
    map.on('move', move);
    map.on('moveend', end);
    return () => {
      map.off('move', move);
      map.off('moveend', end);
    };
  }, [map, tilted, tilt]);

  // ---- Markers ----
  const markers = useMemo(
    () =>
      places.map((place) => {
        const element = document.createElement('div');
        element.className = 'h-0 w-0';
        return { place, element };
      }),
    [places],
  );
  useEffect(() => {
    if (!map) return;
    const added = markers.map(({ place, element }) => {
      const marker = new Marker({ element, anchor: 'center' }).setLngLat([place.at[0], place.at[1]]).addTo(map);
      // MapLibre makes markers focusable; the list is the keyboard route.
      element.removeAttribute('tabindex');
      element.removeAttribute('role');
      element.removeAttribute('aria-label');
      element.setAttribute('aria-hidden', 'true');
      return { marker, place, element };
    });
    const topsNow = () => {
      const tops = new Map<string, number>();
      if (layer) for (const p of shown) if (standing.has(p.id)) tops.set(p.place, topOnScreen(map, p));
      return tops;
    };
    let last = 0;
    let again = 0;
    const settle = () => {
      last = performance.now();
      const next = arrange(map, places, { selectedId, hasPhoto: (p) => !!attractionOf(p)?.image, tops: topsNow() });
      setLevels((now) => (now.size === next.size && [...next].every(([id, level]) => now.get(id) === level) ? now : next));
    };
    const move = () => {
      const tops = topsNow();
      for (const { marker, place, element } of added) {
        const at = shown.find((p) => p.place === place.id && tops.has(place.id))?.at ?? place.at;
        marker.setLngLat([at[0], at[1]]);
        const up = tops.get(place.id) ?? 0;
        marker.setOffset([0, -up]);
        element.style.zIndex = place.id === selectedId ? '9999' : String(Math.max(0, Math.round(map.project([at[0], at[1]]).y)));
      }
      window.clearTimeout(again);
      if (performance.now() - last > 180) settle();
      else again = window.setTimeout(settle, 190);
    };
    move();
    settle();
    map.on('move', move);
    map.on('resize', move);
    return () => {
      window.clearTimeout(again);
      map.off('move', move);
      map.off('resize', move);
      added.forEach(({ marker }) => marker.remove());
    };
  }, [map, markers, places, selectedId, layer, standing, shown]);

  // ---- Pressing a model does the same as pressing its marker ----
  useEffect(() => {
    if (!map || !layer) return;
    const click = (e: { point: { x: number; y: number } }) => {
      const id = layer.under([e.point.x, e.point.y]);
      if (id && places.some((p) => p.id === id)) onSelect(id);
    };
    const hover = (e: { point: { x: number; y: number } }) => {
      const id = layer.under([e.point.x, e.point.y]);
      map.getCanvas().style.cursor = id && places.some((p) => p.id === id) ? 'pointer' : '';
    };
    map.on('click', click);
    map.on('mousemove', hover);
    return () => {
      map.off('click', click);
      map.off('mousemove', hover);
      map.getCanvas().style.cursor = '';
    };
  }, [map, layer, places, onSelect]);

  // ---- Route line ----
  useEffect(() => {
    if (!map || !styled) return;
    const data: Feature<LineString> = {
      type: 'Feature', properties: {},
      geometry: { type: 'LineString', coordinates: route ? places.map((p) => [...p.at]) : [] },
    };
    const source = map.getSource<GeoJSONSource>('route');
    if (source) {
      source.setData(data);
      return;
    }
    const below = map.getLayer('blocks') ? 'blocks' : undefined;
    map.addSource('route', { type: 'geojson', data });
    map.addLayer({ id: 'route-edge', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#fff', 'line-width': 9, 'line-opacity': 0.9 } }, below);
    map.addLayer({ id: 'route', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#A44A2F', 'line-width': 5, 'line-dasharray': [0.1, 1.8] } }, below);
  }, [map, styled, places, route]);

  return (
    <MapFrame container={container} state={state} className={className} covered={padding.bottom}>
      {map && (
        <div className="absolute right-14 top-2.5 z-10 flex flex-wrap justify-end gap-2">
          {tilted && (
            <button type="button" aria-pressed={lost} onClick={() => {
                setLost(!lost);
                if (!lost) goTo(map, pharos, true, pharos);
              }} className={CONTROL}>
              <TowerControl className="h-4 w-4" aria-hidden="true" />
              Lost lighthouse
            </button>
          )}
          <button type="button" onClick={() => tilt(!tilted)} className={CONTROL}>
            {tilted ? <MapIcon className="h-4 w-4" aria-hidden="true" /> : <Box className="h-4 w-4" aria-hidden="true" />}
            {tilted ? 'Flat map' : '3D map'}
          </button>
        </div>
      )}
      {map &&
        markers.map(({ place, element }, i) => {
          const { icon: Icon, marker } = kindStyle[place.kind];
          const isSelected = place.id === selectedId;
          const level = levels.get(place.id) ?? 'dot';
          const number = route && <span className="text-sm font-bold tabular-nums">{i + 1}</span>;
          const name = lost && place.id === 'qaitbay' && standing.has('pharos') ? 'Pharos lighthouse, lost' : labelOf(place);
          return createPortal(
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.stopPropagation();
                onSelect(place.id);
              }}
              className={cn('group absolute flex font-sans -translate-x-1/2 flex-col items-center', level === 'dot' || level === 'pin' ? '-translate-y-1/2' : 'bottom-0')}
            >
              {level === 'photo' && (
                <>
                  <span className={cn('relative block h-12 w-12 rounded-full border-[3px] border-white bg-white shadow-lg transition-transform group-hover:scale-105', isSelected && 'ring-[3px] ring-tram')}>
                    <img src={`/images/places/${place.id}.webp`} alt="" width={144} height={144} decoding="async" className="h-full w-full rounded-full object-cover" />
                    {number && <span className={cn('absolute -right-1.5 -top-1.5 grid h-5 w-5 place-items-center rounded-full text-xs', marker)}>{number}</span>}
                  </span>
                  <span className="mt-1 whitespace-nowrap rounded bg-white/95 px-1.5 py-0.5 text-xs font-semibold text-ink shadow">{name}</span>
                  <span className={cn('mt-0.5 block h-1.5 w-1.5 rounded-full ring-2 ring-white', marker)} />
                </>
              )}
              {level === 'name' && (
                <>
                  <span className={cn('flex items-center gap-1.5 whitespace-nowrap rounded-md bg-ink px-2 py-1 text-xs font-semibold text-white shadow-lg transition-colors group-hover:bg-sea', isSelected && 'ring-[3px] ring-tram')}>
                    {route && <span className="tabular-nums">{i + 1}</span>}
                    {name}
                  </span>
                  <span className="block h-2 w-px bg-ink" />
                </>
              )}
              {(level === 'pin' || level === 'dot') && (
                <>
                  <span
                    className={cn(
                      'grid place-items-center rounded-full border-2 border-white shadow-md transition-transform group-hover:scale-110',
                      marker,
                      level === 'pin' ? 'h-9 w-9' : route ? 'h-7 w-7' : 'h-3.5 w-3.5',
                      isSelected && 'ring-[3px] ring-tram',
                    )}
                  >
                    {number ||
                      (level === 'pin' &&
                        (attractionOf(place)?.image ? (
                          <img src={`/images/places/${place.id}.webp`} alt="" width={144} height={144} decoding="async" className="h-full w-full rounded-full object-cover" />
                        ) : (
                          <Icon className="h-4 w-4" />
                        )))}
                  </span>
                  <span className="pointer-events-none absolute bottom-full mb-1 whitespace-nowrap rounded bg-ink px-2 py-1 text-xs font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100">
                    {place.name}
                  </span>
                </>
              )}
            </button>,
            element,
            place.id,
          );
        })}
      {map && tilted && standing.size > 0 && (
        <p className="pointer-events-none absolute bottom-[calc(var(--covered)+2.5rem)] right-2.5 z-[5] max-w-[15rem] rounded bg-white/85 px-2 py-1 text-right text-xs leading-snug text-ink">
          {lost ? 'The Pharos is a reconstruction. Nobody knows exactly how it looked.' : 'Simplified models, drawn larger than life from far away'}
        </p>
      )}
    </MapFrame>
  );
}

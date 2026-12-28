import type { ModelId } from '@/data/placesData';

/**
 * Where each landmark model stands on the map. Middles and directions were read off the
 * building outlines in OpenStreetMap (© OpenStreetMap contributors, ODbL), December 2026.
 */
export interface Placement {
  readonly id: ModelId;
  /** The place on the map it belongs to. */
  readonly place: string;
  /** [longitude, latitude] of the model's middle. */
  readonly at: readonly [number, number];
  /** Direction of the model's right-hand side, in degrees anticlockwise from east. */
  readonly turn: number;
  /** Compass bearing that shows its best side, when that isn't towards the sea. */
  readonly bearing?: number;
  /** Length of its longest side or its height, in metres, whichever is more. */
  readonly size: number;
  readonly height: number;
  /** Nothing below this is drawn, in metres from the ground. */
  readonly floor: number;
  /** Details are merged into steps of this many metres. */
  readonly step: number;
  /**
   * Points inside the map's own plain block for the same building, where it would poke through.
   * The map joins blocks of one height into one shape per tile, so this can take neighbours along.
   */
  readonly instead?: readonly (readonly [number, number])[];
}

const M_LNG = 1 / (111_320 * Math.cos((31.21 * Math.PI) / 180));
const M_LAT = 1 / 110_850;
/** A point some metres east and north of another. */
const off = ([lng, lat]: readonly [number, number], east: number, north: number): readonly [number, number] => [
  lng + east * M_LNG,
  lat + north * M_LAT,
];

const KEEP = off([29.8854, 31.21375], 18.5, 28);
const LIBRARY = off([29.90896, 31.20866], 30, 16);
const THEATRE = [29.90405, 31.19464] as const;
const MURSI = off([29.88225, 31.20566], 0, -1);

export const placements: readonly Placement[] = [
  { id: 'qaitbay', place: 'qaitbay', at: KEEP, turn: 4, size: 40, height: 31, floor: 0, step: 0.25 },
  { id: 'mursi', place: 'mursi', at: MURSI, turn: 90, bearing: -62, size: 72, height: 72, floor: 0, step: 0.4 },
  { id: 'pillar', place: 'pillar', at: [29.89631, 31.18217], turn: 0, size: 27, height: 27, floor: 0, step: 0.15 },
  { id: 'theatre', place: 'theatre', at: THEATRE, turn: 285, bearing: 62, size: 33, height: 10, floor: 0, step: 0.2 },
  // The roof really does dip below the street, so its floor is under the ground.
  { id: 'library', place: 'library', at: LIBRARY, turn: 222.8, size: 160, height: 32, floor: -14, step: 0.4, instead: [LIBRARY, off(LIBRARY, 0, -68)] },
  { id: 'stanley', place: 'stanley-bridge', at: [29.94861, 31.235], turn: 42, size: 276, height: 30, floor: 0, step: 0.4 },
];

/** The lost lighthouse stood where the fort is now, so it takes the fort's place when shown. */
export const pharos: Placement = {
  id: 'pharos', place: 'qaitbay', at: KEEP, turn: 4, size: 110, height: 110, floor: 0, step: 0.4,
};

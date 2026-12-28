import type { Kit } from '../engine/kit';

export interface Blueprint {
  /** Builds the landmark. `whole` adds its surroundings. */
  readonly build: (k: Kit, whole: boolean) => void;
  /** The middle of what casts shadows, and how far it reaches from there, in metres. */
  readonly centre: readonly [number, number, number];
  readonly reach: number;
  /** Where the sun stands, in degrees round the model from the front. */
  readonly sunFrom: number;
  /** Ground or water level, where the haze is thickest. */
  readonly floor: number;
  /** Haze per metre: enough to show the light, never a fog. */
  readonly haze: number;
  readonly on: 'sea' | 'land';
}

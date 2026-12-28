import { Path, Shape, type BufferGeometry } from 'three';
import type { ModelId } from '@/data/placesData';
import { Kit } from '../engine/kit';
import type { SurfaceId } from '../engine/materials';
import { person } from '../engine/scenery';
import { library, libraryHole } from './library';
import { lineUp } from './lineUp';
import { mursi } from './mursi';
import { pharos } from './pharos';
import { pillar } from './pillar';
import { qaitbay } from './qaitbay';
import { stanley } from './stanley';
import { theatre } from './theatre';
import type { Blueprint } from './types';

export type BuiltId = ModelId | 'all';

const all: Blueprint = {
  centre: [10, 30, -50], reach: 250, sunFrom: 40, floor: 0, haze: 0.0004, on: 'land',
  build(k) {
    k.smallest = 1.05;
    for (const id of Object.keys(lineUp) as ModelId[]) {
      const [x, z] = lineUp[id];
      k.at({ x, z, y: id === 'stanley' ? 0.2 : 0 }, () => blueprints[id].build(k, false));
    }
    // Ground with a cut-out for the half of the Library that sits below it.
    const [lx, lz] = lineUp.library;
    const land = new Shape();
    land.absarc(0, 0, 9000, 0, Math.PI * 2, false);
    const hole = new Path();
    libraryHole().forEach(([x, z], i) => (i ? hole.lineTo(lx + x, -lz - z) : hole.moveTo(lx + x, -lz - z)));
    hole.closePath();
    land.holes.push(hole);
    k.slab('paving', land, 1, { rx: -Math.PI / 2 }, { tint: 0.95 }, 72);
    for (const [x, z] of [[79, 60], [81, 61], [40, 62], [-90, 62], [-88, 62]]) person(k, x, 0, z);
  },
};

export const blueprints: Record<BuiltId, Blueprint> = { qaitbay, pharos, pillar, theatre, mursi, library, stanley, all };

/** `alone` leaves out the surroundings, and `smallest` every part under that many metres. */
export function buildModel(id: BuiltId, { alone = false, smallest = 0 } = {}): Map<SurfaceId, BufferGeometry> {
  const k = new Kit(id.length * 7919 + 13);
  k.smallest = smallest;
  blueprints[id].build(k, !alone);
  return k.finish();
}

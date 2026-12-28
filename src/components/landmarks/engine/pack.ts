/** Turns a model into the flat lists the ray tracer reads, with a search tree over its triangles. */
import { BufferAttribute, BufferGeometry } from 'three';
import { MeshBVH, SAH } from 'three-mesh-bvh';
import type { SurfaceId } from './materials';

export interface Packed {
  readonly ids: readonly SurfaceId[];
  readonly position: Float32Array;
  /** Normal, then which surface it is. */
  readonly normal: Float32Array;
  /** Texture position, then the weathering colour squeezed into one number. */
  readonly surface: Float32Array;
  readonly roots: ArrayBuffer[];
  readonly index: Uint32Array | Uint16Array;
}

export function pack(parts: Map<SurfaceId, BufferGeometry>): Packed {
  const ids = [...parts.keys()];
  const count = [...parts.values()].reduce((n, g) => n + g.getAttribute('position').count, 0);
  const position = new Float32Array(count * 3);
  const normal = new Float32Array(count * 4);
  const surface = new Float32Array(count * 4);
  const byte = (v: number) => Math.min(255, Math.max(0, Math.round(v * 100)));
  let o = 0;
  ids.forEach((id, which) => {
    const [p, n, uv, c] = ['position', 'normal', 'uv', 'color'].map((k) => parts.get(id)!.getAttribute(k).array as Float32Array);
    position.set(p, o * 3);
    for (let i = 0; i < p.length / 3; i++, o++) {
      normal[o * 4] = n[i * 3];
      normal[o * 4 + 1] = n[i * 3 + 1];
      normal[o * 4 + 2] = n[i * 3 + 2];
      normal[o * 4 + 3] = which;
      surface[o * 4] = uv[i * 2];
      surface[o * 4 + 1] = uv[i * 2 + 1];
      surface[o * 4 + 2] = byte(c[i * 3]) * 65536 + byte(c[i * 3 + 1]) * 256 + byte(c[i * 3 + 2]);
    }
  });
  const whole = new BufferGeometry();
  whole.setAttribute('position', new BufferAttribute(position, 3));
  const tree = MeshBVH.serialize(new MeshBVH(whole, { strategy: SAH, targetLeafSize: 4, maxDepth: 40 }), { cloneBuffers: false });
  return { ids, position, normal, surface, roots: tree.roots as ArrayBuffer[], index: tree.index as Uint32Array };
}

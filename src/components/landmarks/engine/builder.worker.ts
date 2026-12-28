/** Builds models away from the page, so nothing freezes while it works. */
import { buildModel, type BuiltId } from '../models';
import { pack, type Packed } from './pack';
import type { SurfaceId } from './materials';

export interface Job {
  readonly model: BuiltId;
  readonly forRays: boolean;
}
export type Arrays = readonly { readonly id: SurfaceId; readonly position: Float32Array; readonly normal: Float32Array; readonly uv: Float32Array; readonly color: Float32Array }[];
export type Reply = { readonly arrays: Arrays } | { readonly packed: Packed };

const scope = self as unknown as { onmessage: (e: MessageEvent<Job>) => void; postMessage: (r: Reply, move: Transferable[]) => void };

scope.onmessage = ({ data: { model, forRays } }) => {
  const parts = buildModel(model);
  if (forRays) {
    const packed = pack(parts);
    scope.postMessage({ packed }, [packed.position.buffer, packed.normal.buffer, packed.surface.buffer, packed.index.buffer, ...packed.roots] as ArrayBuffer[]);
    return;
  }
  const arrays: Arrays = [...parts].map(([id, g]) => {
    const [position, normal, uv, color] = ['position', 'normal', 'uv', 'color'].map((k) => g.getAttribute(k).array as Float32Array);
    return { id, position, normal, uv, color };
  });
  scope.postMessage({ arrays }, arrays.flatMap((a) => [a.position, a.normal, a.uv, a.color].map((x) => x.buffer as ArrayBuffer)));
};

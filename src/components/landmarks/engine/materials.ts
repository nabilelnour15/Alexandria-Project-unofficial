/** The surfaces the models are made of. The images come from scripts/build-landmark-textures.py. */
import { ShaderChunk, Color, DoubleSide, FrontSide, LinearSRGBColorSpace, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, TextureLoader, Vector2, type Texture } from 'three';
import { palette } from '@/lib/palette';

export interface Surface {
  /** Which set of images; none means one plain colour. */
  readonly maps?: 'limestone' | 'ashlar' | 'arabesque' | 'library' | 'granite' | 'rock' | 'plaster' | 'brick' | 'tiles' | 'gravel' | 'asphalt' | 'facade' | 'sea';
  /** Metres covered by one repeat of the images, across and up. */
  readonly tile: readonly [number, number];
  readonly tint: string;
  readonly rough: number;
  /** Strength of the fine relief. */
  readonly relief: number;
  /** How much the weather varies the colour from place to place. */
  readonly wear: number;
  readonly glow?: number;
}

const s = (maps: Surface['maps'], tile: number | readonly [number, number], tint = '#ffffff', extra: Partial<Surface> = {}): Surface => ({
  maps, tile: typeof tile === 'number' ? [tile, tile] : tile, tint, rough: 1, relief: 1, wear: maps ? 0.16 : 0.05, ...extra,
});
const plain = (tint: string, rough: number, extra: Partial<Surface> = {}): Surface => s(undefined, 1, tint, { rough, ...extra });

export const surfaces = {
  limestone: s('limestone', 4.2),
  limestonePale: s('limestone', 4.2, '#ffffff', { relief: 0.6, wear: 0.1 }),
  ashlar: s('ashlar', 2.6, '#e8d2ab'),
  ashlarPale: s('ashlar', 3.4, '#fffdf6', { wear: 0.12 }),
  redStone: s('ashlar', 2.6, '#a65b4c', { wear: 0.12 }),
  carved: s('arabesque', 1, '#ffffff', { relief: 1.25, wear: 0.12 }),
  library: s('library', [96, 36], '#ffffff', { relief: 1.15, wear: 0.08 }),
  granite: s('granite', 1.6, '#fff0e8', { relief: 0.8, wear: 0.07 }),
  graniteDark: s('granite', 1.6, '#c6b6ac', { relief: 1, wear: 0.14 }),
  graniteGrey: s('granite', 1.6, '#a2d0f5', { relief: 0.6 }),
  rock: s('rock', 4, '#ffffff', { wear: 0.3 }),
  marble: s('plaster', 5, '#f3efe6', { relief: 0.8, wear: 0.14 }),
  plaster: s('plaster', 7, '#f4eee0', { relief: 0.5, wear: 0.06 }),
  concrete: s('plaster', 6, '#c9c3b6', { relief: 0.7, wear: 0.16 }),
  aluminium: s('plaster', 9, '#c3c7c8', { relief: 0.12, rough: 0.5, wear: 0.05 }),
  brick: s('brick', 2.6, '#ffffff', { relief: 0.8 }),
  tiles: s('tiles', 2.6),
  facade: s('facade', 12.8, '#ffffff', { wear: 0.05 }),
  gravel: s('gravel', 3.2),
  paving: s('ashlar', 4.2, '#d3d6d8', { relief: 0.7, wear: 0.07 }),
  asphalt: s('asphalt', 7, '#ffffff', { relief: 0.6, wear: 0.12 }),
  sea: s('sea', 26, '#ffffff', { rough: 0.1, relief: 0.55, wear: 0 }),
  grass: s('gravel', 1.7, '#93ad55', { relief: 1.6, wear: 0.4 }),
  leaf: plain('#4d6a2c', 0.62, { wear: 0.3 }),
  bark: s('rock', 1.1, '#cbb7a0', { wear: 0.2 }),
  dark: plain('#0c0d0f', 0.95),
  wood: plain('#6a4527', 0.75, { wear: 0.2 }),
  glass: plain('#1c3a40', 0.06),
  glassPale: plain('#3f6f74', 0.08),
  bronze: plain('#4d7062', 0.5, { wear: 0.2 }),
  iron: plain('#17191b', 0.45),
  lamp: plain('#f3ead2', 0.35),
  white: plain('#ece7da', 0.75),
  person: plain(palette.sea, 0.8),
  fire: plain('#ff5f12', 1, { glow: 0.7 }),
} satisfies Record<string, Surface>;
export type SurfaceId = keyof typeof surfaces;

export const TEXTURES = '/textures/landmarks';
const loader = new TextureLoader();

const image = async (name: string, kind: string): Promise<Texture | null> => {
  try {
    const t = await loader.loadAsync(`${TEXTURES}/${name}-${kind}.webp`);
    t.wrapS = t.wrapT = RepeatWrapping;
    t.anisotropy = 8;
    t.colorSpace = kind === 'color' ? SRGBColorSpace : LinearSRGBColorSpace;
    return t;
  } catch {
    // The plain colour still shows the shape.
    return null;
  }
};

/**
 * Glossy things reflect the whole sky image, so the lamp that stands in for the
 * open sky must not shine on them as well, or it leaves false glints.
 */
const SUN_ONLY = ShaderChunk.lights_fragment_begin.replace(
  /(NUM_DIR_LIGHTS; i \+\+[\s\S]*?)(RE_Direct\()/,
  '$1if ( UNROLLED_LOOP_INDEX > 0 ) directLight.color = vec3( 0.0 );\n\t\t$2',
);
export const SHINY: ReadonlySet<SurfaceId> = new Set<SurfaceId>(['sea', 'glass', 'glassPale', 'lamp', 'iron']);

export interface Look {
  readonly id: SurfaceId;
  readonly surface: Surface;
  readonly material: MeshStandardMaterial;
}

/** Loads what these surfaces need. Images shared by two surfaces are loaded once. */
export async function loadLooks(ids: readonly SurfaceId[]): Promise<Map<SurfaceId, Look>> {
  const sets = new Map<string, Promise<(Texture | null)[]>>();
  const looks = await Promise.all(
    ids.map(async (id): Promise<Look> => {
      const surface: Surface = surfaces[id];
      const material = new MeshStandardMaterial({
        color: surface.tint, roughness: surface.rough, metalness: 0, vertexColors: true,
        side: id === 'leaf' ? DoubleSide : FrontSide,
      });
      if (surface.glow) material.emissive = new Color(surface.tint).multiplyScalar(surface.glow);
      if (surface.maps) {
        const name = surface.maps;
        if (!sets.has(name)) sets.set(name, Promise.all(name === 'sea' ? [null, image(name, 'normal'), null] : [image(name, 'color'), image(name, 'normal'), image(name, 'rough')]));
        const [color, normal, rough] = await sets.get(name)!;
        Object.assign(material, { map: color, normalMap: normal, roughnessMap: rough, normalScale: new Vector2(surface.relief, surface.relief) });
      }
      if (SHINY.has(id)) {
        material.onBeforeCompile = (shader) => {
          shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_begin>', SUN_ONLY);
        };
      }
      return { id, surface, material };
    }),
  );
  return new Map(looks.map((l) => [l.id, l]));
}

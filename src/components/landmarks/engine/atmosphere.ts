/**
 * The sky, worked out from physics: sunlight scattered once by air molecules
 * (Rayleigh, which makes it blue overhead and red at sunset), by haze (Mie),
 * and dimmed by ozone, plus a layer of drawn clouds. The result lights the
 * models, fills the background and is what the ray tracer sees when a ray
 * leaves the scene.
 */
import { ClampToEdgeWrapping, Color, DataTexture, DataUtils, HalfFloatType, LinearFilter, RepeatWrapping, RGBAFormat, Vector3 } from 'three';

const GROUND = 6360e3;
const TOP = 6420e3;
const RAYLEIGH = [5.802e-6, 13.558e-6, 33.1e-6];
const MIE = 5e-6;
const OZONE = [0.65e-6, 1.881e-6, 0.085e-6];
const WIDTH = 1024;
const HEIGHT = 512;

export interface Sky {
  /** Radiance for every direction, laid out like a world map. */
  readonly map: DataTexture;
  /** Towards the sun. */
  readonly sun: Vector3;
  readonly sunColor: Color;
  /** The average colour of the upper half, for light from the open sky. */
  readonly skyColor: Color;
}

const exitDistance = (r: number, mu: number, sphere: number): number => {
  const d = r * r * (mu * mu - 1) + sphere * sphere;
  return d < 0 ? -1 : -r * mu + Math.sqrt(d);
};

/** How much light is lost between a point and the top of the air. */
const opticalDepth = (r: number, mu: number): [number, number, number] => {
  const steps = 24;
  const length = exitDistance(r, mu, TOP);
  const ds = length / steps;
  let [a, m, o] = [0, 0, 0];
  for (let i = 0; i < steps; i++) {
    const s = (i + 0.5) * ds;
    const h = Math.sqrt(r * r + s * s + 2 * r * s * mu) - GROUND;
    a += Math.exp(-h / 8000) * ds;
    m += Math.exp(-h / 1200) * ds;
    o += Math.max(0, 1 - Math.abs(h - 25e3) / 15e3) * ds;
  }
  return [a, m, o];
};

const hash = (x: number, y: number): number => {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const noise = (x: number, y: number): number => {
  const [xi, yi] = [Math.floor(x), Math.floor(y)];
  const [fx, fy] = [x - xi, y - yi];
  const [u, v] = [fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)];
  return (hash(xi, yi) * (1 - u) + hash(xi + 1, yi) * u) * (1 - v) + (hash(xi, yi + 1) * (1 - u) + hash(xi + 1, yi + 1) * u) * v;
};
const fbm = (x: number, y: number): number => {
  let [sum, size, f] = [0, 0.5, 1];
  for (let i = 0; i < 5; i++) {
    sum += noise(x * f, y * f) * size;
    size *= 0.5;
    f *= 2.13;
  }
  return sum;
};

/** `elevation` and `azimuth` in degrees; `below` is the colour the ground or sea sends back up. */
export function makeSky(elevation: number, azimuth: number, below: Color): Sky {
  const [el, az] = [(elevation * Math.PI) / 180, (azimuth * Math.PI) / 180];
  const sun = new Vector3(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
  const eye = GROUND + 30;

  // Sunlight reaching each height, for each sun angle met along a view ray.
  const [hs, ms] = [24, 48];
  const table = new Float32Array(hs * ms * 3);
  for (let i = 0; i < hs; i++) {
    const r = GROUND + (TOP - GROUND) * (i / (hs - 1)) ** 2;
    for (let j = 0; j < ms; j++) {
      const mu = -0.25 + (1.25 * j) / (ms - 1);
      const hit = mu < 0 && r * r * (1 - mu * mu) < GROUND * GROUND;
      const [a, m, o] = opticalDepth(r, mu);
      for (let c = 0; c < 3; c++) table[(i * ms + j) * 3 + c] = hit ? 0 : Math.exp(-(RAYLEIGH[c] * a + MIE * 1.1 * m + OZONE[c] * o));
    }
  }
  const lit = (r: number, mu: number, c: number): number => {
    const i = Math.min(hs - 1.001, Math.sqrt(Math.max(0, r - GROUND) / (TOP - GROUND)) * (hs - 1));
    const j = Math.min(ms - 1.001, Math.max(0, ((mu + 0.25) / 1.25) * (ms - 1)));
    const [i0, j0] = [Math.floor(i), Math.floor(j)];
    const [fi, fj] = [i - i0, j - j0];
    const at = (p: number, q: number) => table[(p * ms + q) * 3 + c];
    return (at(i0, j0) * (1 - fj) + at(i0, j0 + 1) * fj) * (1 - fi) + (at(i0 + 1, j0) * (1 - fj) + at(i0 + 1, j0 + 1) * fj) * fi;
  };

  const radiance = (d: Vector3, out: number[]) => {
    const cos = d.dot(sun);
    const rayleigh = (3 / (16 * Math.PI)) * (1 + cos * cos);
    const g = 0.76;
    const mie = ((3 / (8 * Math.PI)) * ((1 - g * g) * (1 + cos * cos))) / ((2 + g * g) * (1 + g * g - 2 * g * cos) ** 1.5);
    const length = exitDistance(eye, d.y, TOP);
    const steps = 28;
    const depth = [0, 0, 0];
    out[0] = out[1] = out[2] = 0;
    let last = 0;
    for (let i = 0; i < steps; i++) {
      // Short steps near the ground, where the air is thick.
      const end = length * ((i + 1) / steps) ** 2;
      const ds = end - last;
      const s = last + ds / 2;
      last = end;
      const r = Math.sqrt(eye * eye + s * s + 2 * eye * s * d.y);
      const h = r - GROUND;
      const [a, m] = [Math.exp(-h / 8000) * ds, Math.exp(-h / 1200) * ds];
      const o = Math.max(0, 1 - Math.abs(h - 25e3) / 15e3) * ds;
      const mu = (eye * sun.y + s * cos) / r;
      for (let c = 0; c < 3; c++) {
        const here = RAYLEIGH[c] * a + MIE * 1.1 * m + OZONE[c] * o;
        const through = Math.exp(-(depth[c] + here / 2));
        // The last term stands in for light scattered more than once.
        const many = 0.055 * (0.35 + 0.65 * Math.max(0, sun.y));
        out[c] += through * lit(r, mu, c) * (RAYLEIGH[c] * a * (rayleigh + many) + MIE * m * (mie + many));
        depth[c] += here;
      }
    }
  };

  const sunColor = new Color(lit(eye, sun.y, 0), lit(eye, sun.y, 1), lit(eye, sun.y, 2));

  // The clear sky changes slowly, so work it out coarsely and blend.
  const [cw, ch] = [96, 48];
  const coarse = new Float32Array((cw + 1) * (ch + 1) * 3);
  const d = new Vector3();
  const rgb = [0, 0, 0];
  for (let y = 0; y <= ch; y++) {
    const up = ((y / ch) ** 1.6 * Math.PI) / 2;
    for (let x = 0; x <= cw; x++) {
      const a = (x / cw - 0.5) * Math.PI * 2;
      d.set(Math.cos(up) * Math.cos(a), Math.sin(up), Math.cos(up) * Math.sin(a));
      radiance(d, rgb);
      coarse.set(rgb, (y * (cw + 1) + x) * 3);
    }
  }

  const data = new Uint16Array(WIDTH * HEIGHT * 4);
  const sum = new Color(0, 0, 0);
  let weight = 0;
  const put = (o: number, r: number, g: number, b: number) => {
    data[o] = DataUtils.toHalfFloat(r);
    data[o + 1] = DataUtils.toHalfFloat(g);
    data[o + 2] = DataUtils.toHalfFloat(b);
    data[o + 3] = 15360;
  };
  for (let y = HEIGHT / 2; y < HEIGHT; y++) {
    const up = ((y + 0.5) / HEIGHT - 0.5) * Math.PI;
    const cy = Math.min(ch - 0.001, (up / (Math.PI / 2)) ** (1 / 1.6) * ch);
    const [y0, fy] = [Math.floor(cy), cy % 1];
    const [cosUp, sinUp] = [Math.cos(up), Math.sin(up)];
    for (let x = 0; x < WIDTH; x++) {
      const cx = ((x + 0.5) / WIDTH) * cw;
      const [x0, fx] = [Math.floor(cx), cx % 1];
      for (let c = 0; c < 3; c++) {
        const at = (p: number, q: number) => coarse[(p * (cw + 1) + q) * 3 + c];
        rgb[c] = (at(y0, x0) * (1 - fx) + at(y0, x0 + 1) * fx) * (1 - fy) + (at(y0 + 1, x0) * (1 - fx) + at(y0 + 1, x0 + 1) * fx) * fy;
      }
      // High, broken cloud on a flat layer, thinning out towards the horizon.
      const a = ((x + 0.5) / WIDTH - 0.5) * Math.PI * 2;
      const [dx, dz] = [cosUp * Math.cos(a), cosUp * Math.sin(a)];
      const far = 1 / (sinUp + 0.1);
      const [px, pz] = [dx * far * 1.35 + 11.3, dz * far * 2.1 + 4.7];
      const thick = fbm(px, pz);
      const cover = Math.min(1, Math.max(0, (thick - 0.5) * 4.2)) * Math.min(1, sinUp * 7);
      if (cover > 0) {
        const towardsSun = fbm(px + sun.x * 0.16, pz + sun.z * 0.16);
        const bright = Math.min(1.25, Math.max(0.5, 0.95 - (towardsSun - thick) * 2.4 - (thick - 0.5) * 0.7));
        const glow = 0.105 + 0.12 * Math.max(0, dx * sun.x + sinUp * sun.y + dz * sun.z) ** 6;
        const opacity = cover * 0.82;
        const c = [sunColor.r, sunColor.g, sunColor.b];
        for (let i = 0; i < 3; i++) rgb[i] = rgb[i] * (1 - opacity) + (c[i] * bright * glow + rgb[i] * 0.45) * opacity;
      }
      put((y * WIDTH + x) * 4, rgb[0], rgb[1], rgb[2]);
      const w = cosUp * sinUp;
      sum.r += rgb[0] * w;
      sum.g += rgb[1] * w;
      sum.b += rgb[2] * w;
      weight += w;
    }
  }
  sum.multiplyScalar(1 / weight);
  // Below the horizon: light coming back up from the surroundings.
  const up = [
    (below.r * (sunColor.r * sun.y + Math.PI * sum.r)) / Math.PI,
    (below.g * (sunColor.g * sun.y + Math.PI * sum.g)) / Math.PI,
    (below.b * (sunColor.b * sun.y + Math.PI * sum.b)) / Math.PI,
  ];
  for (let i = 0; i < (WIDTH * HEIGHT) / 2; i++) put(i * 4, up[0], up[1], up[2]);

  const map = new DataTexture(data, WIDTH, HEIGHT, RGBAFormat, HalfFloatType);
  map.minFilter = map.magFilter = LinearFilter;
  map.wrapS = RepeatWrapping;
  map.wrapT = ClampToEdgeWrapping;
  map.needsUpdate = true;
  return { map, sun, sunColor, skyColor: sum };
}

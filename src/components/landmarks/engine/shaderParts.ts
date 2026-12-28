/** Shader code and settings shared by the normal view and the ray-traced one, so both show the same air and light. */
import type { Color, Texture, Vector3 } from 'three';

export interface Air {
  readonly skyMap: { value: Texture | null };
  readonly sunDir: { value: Vector3 };
  readonly sunColor: { value: Color };
  readonly skyGlow: { value: Color };
  /** Haze per metre at ground level, how fast it thins with height, and where the ground is. */
  readonly haze: { value: Vector3 };
  readonly hazeReach: { value: number };
}

export const FULL_SCREEN = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

export const AIR = /* glsl */ `
uniform sampler2D skyMap;
uniform vec3 sunDir, sunColor, skyGlow, haze;
uniform float hazeReach;

vec3 skyAt(vec3 d) {
  vec2 p = vec2(atan(d.z, d.x) * 0.15915494 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * 0.31830989 + 0.5);
  return textureLod(skyMap, p, 0.0).rgb;
}
vec3 sunDisc(vec3 d) {
  float c = dot(d, sunDir);
  return sunColor * (smoothstep(0.99994, 0.99998, c) * 60.0 + 0.5 * pow(max(c, 0.0), 1800.0));
}
// Haze scatters all colours; air molecules scatter blue most (Rayleigh, 1 / wavelength^4).
const vec3 MOLECULES = vec3(0.16, 0.38, 0.92);
const vec3 DROPLETS = vec3(0.62);
const vec3 LOSS = MOLECULES + DROPLETS;
float hazeDepth(vec3 ro, vec3 rd, float t) {
  float here = haze.x * exp(-max(ro.y - haze.z, 0.0) * haze.y);
  float k = rd.y * haze.y;
  // Capped, so looking down past the ground can't run away to infinity.
  return min(abs(k * t) < 1e-3 ? here * t : here * (1.0 - exp(min(-k * t, 6.0))) / k, 6.0);
}
vec3 hazeLight(vec3 rd, float sunlit) {
  float c = dot(rd, sunDir);
  float g = 0.72;
  float drops = 0.0795775 * (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * c, 1.5);
  float air = 0.0596831 * (1.0 + c * c);
  return sunColor * sunlit * (DROPLETS * min(drops, 1.2) + MOLECULES * air) + skyGlow * LOSS;
}
`;

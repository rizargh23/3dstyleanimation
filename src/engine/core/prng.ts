/**
 * Deterministic PRNG, string hashing, value noise, easing, and analytic spring helpers.
 * Never use Math.random() inside Remotion 3D scenes to guarantee flicker-free parallel renders.
 */

export type EasingKind =
  | 'linear'
  | 'ease-in-out'
  | 'ease-out'
  | 'ease-out-expo'
  | 'ease-in'
  | 'spring';

export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Deterministic 32-bit FNV-1a string hash for auto-deriving per-character phase offsets
 * so multiple characters never breathe, blink, or sway in robotic unison.
 */
export function hashString(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

/**
 * Returns a deterministic phase offset in [0, maxPhase) from any character/entity ID.
 */
export function phaseFromId(id: string, maxPhase = Math.PI * 2): number {
  const rng = createRng(hashString(id));
  return rng() * maxPhase;
}

export function range(rng: () => number, min: number, max: number): number {
  return min + rng() * (max - min);
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function lerp(a: number, b: number, t: number): number {
  if (t === 0) return a;
  if (t === 1) return b;
  return a + (b - a) * t;
}

export function smoothstep(t: number): number {
  const c = clamp(t, 0, 1);
  return c * c * (3 - 2 * c);
}

export function smoothstepRange(edge0: number, edge1: number, x: number): number {
  if (edge0 === edge1) return x < edge0 ? 0 : 1;
  return smoothstep((x - edge0) / (edge1 - edge0));
}

export function easeInOutCubic(t: number): number {
  const c = clamp(t, 0, 1);
  return c < 0.5 ? 4 * c * c * c : 1 - (-2 * c + 2) ** 3 / 2;
}

export function easeOutCubic(t: number): number {
  const c = clamp(t, 0, 1);
  return 1 - (1 - c) ** 3;
}

export function easeInCubic(t: number): number {
  const c = clamp(t, 0, 1);
  return c * c * c;
}

export function easeOutExpo(t: number): number {
  const c = clamp(t, 0, 1);
  return c >= 1 ? 1 : 1 - 2 ** (-10 * c);
}

/**
 * Pure deterministic analytic under-damped / critically-damped spring curve on t in [0, 1].
 * Matches documentary spring feel without requiring React context, keeping animations unit-testable.
 */
export function analyticSpring(t: number, damping = 6.2, freq = 5.4): number {
  const c = clamp(t, 0, 1);
  if (c === 0) return 0;
  if (c === 1) return 1;
  const raw = 1 - Math.exp(-damping * c) * Math.cos(freq * c);
  const endVal = 1 - Math.exp(-damping) * Math.cos(freq);
  return clamp(raw / Math.max(0.001, endVal), 0, 1.04);
}

export function applyEasing(t: number, easing: EasingKind = 'ease-in-out'): number {
  const c = clamp(t, 0, 1);
  switch (easing) {
    case 'linear':
      return c;
    case 'ease-out':
      return easeOutCubic(c);
    case 'ease-out-expo':
      return easeOutExpo(c);
    case 'ease-in':
      return easeInCubic(c);
    case 'spring':
      return analyticSpring(c);
    default:
      return easeInOutCubic(c);
  }
}

function hashInt(n: number, seed: number): number {
  let h = (n ^ Math.imul(seed | 0, 374761393)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967296;
}

function hash2D(ix: number, iy: number, seed: number): number {
  const n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263);
  return hashInt(n, seed);
}

/**
 * Deterministic 1D smooth value noise in [-1, 1] for handheld camera micro-drift & organic motion.
 */
export function noise1D(x: number, seed = 1337): number {
  const i0 = Math.floor(x);
  const f = x - i0;
  const u = f * f * (3 - 2 * f);
  const a = hashInt(i0, seed) * 2 - 1;
  const b = hashInt(i0 + 1, seed) * 2 - 1;
  return lerp(a, b, u);
}

/**
 * Deterministic 2D smooth value noise in [-1, 1] for displaced terrains & procedural textures.
 */
export function noise2D(x: number, y: number, seed = 4201): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);

  const a = hash2D(ix, iy, seed) * 2 - 1;
  const b = hash2D(ix + 1, iy, seed) * 2 - 1;
  const c = hash2D(ix, iy + 1, seed) * 2 - 1;
  const d = hash2D(ix + 1, iy + 1, seed) * 2 - 1;

  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}

/**
 * Deterministic multi-octave fractal Brownian motion in roughly [-1, 1].
 */
export function fbm2D(x: number, y: number, octaves = 3, seed = 4201): number {
  let value = 0;
  let amplitude = 0.5;
  let frequency = 1;
  let norm = 0;

  for (let i = 0; i < octaves; i++) {
    value += amplitude * noise2D(x * frequency, y * frequency, seed + i * 97);
    norm += amplitude;
    amplitude *= 0.5;
    frequency *= 2.05;
  }

  return norm > 0 ? value / norm : 0;
}

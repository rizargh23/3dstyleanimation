import { GRAVITY_MPS2, type Vec3Tuple } from '../physics/deterministicKernel';
import { createRng } from '../core/prng';

/**
 * Engine3D V5.0 — Unified Environmental Physics & Wind Field.
 *
 * Drives vegetation sway, grass, trees, cloth, hair, dust, falling leaves, rain, snow,
 * smoke, fire drift, and debris from one coherent deterministic wind & gravity model.
 */

export type EnvironmentParticleKind =
  | 'dust'
  | 'leaves'
  | 'rain'
  | 'snow'
  | 'smoke'
  | 'fire'
  | 'debris';

export interface EnvironmentWindField {
  /** Normalized XZ wind direction vector */
  direction: [number, number];
  /** Mean wind speed (m/s) */
  speedMps: number;
  /** Gust oscillation frequency (Hz) */
  gustFreq: number;
  /** Gust amplitude relative to speedMps (0..1) */
  gustAmp: number;
  /** Spatial turbulence frequency */
  turbulence: number;
  /** World gravity (m/s^2, positive down) */
  gravity: number;
}

export const DEFAULT_WIND_FIELD: EnvironmentWindField = {
  direction: [0.78, -0.62],
  speedMps: 2.8,
  gustFreq: 0.45,
  gustAmp: 0.35,
  turbulence: 0.18,
  gravity: GRAVITY_MPS2,
};

/**
 * Samples deterministic 3D wind velocity vector at world position `(x, y, z)` and time `timeSec`.
 */
export function sampleWindAt(
  field: EnvironmentWindField,
  position: Vec3Tuple,
  timeSec: number
): Vec3Tuple {
  const dirLen = Math.max(0.001, Math.hypot(field.direction[0], field.direction[1]));
  const dx = field.direction[0] / dirLen;
  const dz = field.direction[1] / dirLen;

  const heightBoost = 0.65 + Math.min(1.1, Math.max(0, position[1]) * 0.12);
  const spatialPhase = position[0] * field.turbulence + position[2] * field.turbulence * 0.83;
  const gust =
    1 +
    field.gustAmp *
      (Math.sin(timeSec * field.gustFreq * Math.PI * 2 + spatialPhase) * 0.65 +
        Math.sin(timeSec * field.gustFreq * 2.13 * Math.PI * 2 - spatialPhase * 0.6) * 0.35);

  const mag = field.speedMps * heightBoost * Math.max(0.15, gust);
  const swirlY = Math.sin(timeSec * 1.4 + spatialPhase * 1.5) * field.turbulence * mag * 0.25;
  return [dx * mag, swirlY, dz * mag];
}

/**
 * Computes coherent bending angles `[pitchX, rollZ]` for grass blades, reeds, or tree canopies.
 */
export function computeVegetationSway(
  field: EnvironmentWindField,
  position: Vec3Tuple,
  heightM: number,
  stiffness: number,
  timeSec: number
): [number, number] {
  const wind = sampleWindAt(field, position, timeSec);
  const flex = Math.max(0.05, heightM / Math.max(0.5, stiffness));
  const bendX = Math.max(-0.55, Math.min(0.55, wind[2] * 0.045 * flex));
  const bendZ = Math.max(-0.55, Math.min(0.55, -wind[0] * 0.045 * flex));
  return [bendX, bendZ];
}

/**
 * Deterministically evaluates a wrapped particle's world position under wind + gravity.
 */
export function integrateEnvironmentalParticle(
  seed: number,
  timeSec: number,
  kind: EnvironmentParticleKind,
  field: EnvironmentWindField,
  bounds: [number, number, number] = [14, 7, 14]
): { position: Vec3Tuple; rotation: Vec3Tuple; opacity: number } {
  const rng = createRng(seed * 31 + 7);
  const r0 = rng();
  const r1 = rng();
  const r2 = rng();

  const baseX = (r0 - 0.5) * bounds[0];
  const baseY = r1 * bounds[1];
  const baseZ = (r2 - 0.5) * bounds[2];
  const wind = sampleWindAt(field, [baseX, baseY, baseZ], timeSec);

  const fallSpeed =
    kind === 'rain'
      ? -11.5
      : kind === 'snow'
        ? -1.15
        : kind === 'leaves'
          ? -1.35
          : kind === 'debris'
            ? -2.8
            : kind === 'smoke'
              ? 1.45
              : kind === 'fire'
                ? 2.2
                : 0.08;

  const driftScale =
    kind === 'rain'
      ? 0.25
      : kind === 'smoke' || kind === 'dust'
        ? 0.72
        : kind === 'leaves'
          ? 0.9
          : kind === 'snow'
            ? 0.55
            : 0.45;

  const wrap = (v: number, span: number) => ((((v + span * 0.5) % span) + span) % span) - span * 0.5;
  const wrapY = (v: number, h: number) => ((v % h) + h) % h;

  const flutter =
    kind === 'leaves' || kind === 'snow'
      ? Math.sin(timeSec * (1.8 + r1 * 1.4) + r0 * 12) * 0.35
      : 0;

  const px = wrap(baseX + wind[0] * driftScale * timeSec + flutter, bounds[0]);
  const py = wrapY(baseY + (fallSpeed + wind[1] * 0.3) * timeSec, bounds[1]);
  const pz = wrap(baseZ + wind[2] * driftScale * timeSec - flutter * 0.7, bounds[2]);

  const fadeEdge = Math.min(py / 0.6, (bounds[1] - py) / 0.8, 1);
  const opacity = Math.max(0, Math.min(1, fadeEdge));

  return {
    position: [px, py, pz],
    rotation: [
      kind === 'leaves' || kind === 'debris' ? timeSec * (1.5 + r0) : 0,
      kind === 'leaves' ? timeSec * 1.8 : 0,
      kind === 'rain' ? Math.atan2(wind[0] * 0.2, Math.abs(fallSpeed)) : flutter * 0.8,
    ],
    opacity,
  };
}

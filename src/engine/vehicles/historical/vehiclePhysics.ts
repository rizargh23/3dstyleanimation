/**
 * Pure deterministic physics & motion helpers for historical land vehicles & vessels (v4.0).
 * Safe to import directly in Node/Vitest unit tests with zero DOM or Three.js dependencies.
 */

export interface SuspensionBounce {
  bounceY: number;
  pitch: number;
  roll: number;
}

export interface SailBillow {
  scaleZ: number;
  skewX: number;
}

export interface VesselWaveMotion {
  bobY: number;
  pitch: number;
  roll: number;
}

export interface OarStroke {
  sweepY: number;
  dipX: number;
}

/**
 * Exact rolling wheel rotation (radians) synced to linear distance traveled.
 */
export function computeWheelRotation(distanceTraveled: number, wheelRadius: number): number {
  const safeRadius = Math.max(0.05, wheelRadius);
  return distanceTraveled / safeRadius;
}

/**
 * Deterministic suspension bounce, pitch, and roll for wheeled carts, wagons, carriages & trucks.
 * Drops smoothly to zero when stationary (`speed === 0`).
 */
export function computeSuspensionBounce(
  timeSec: number,
  speed: number,
  roughness = 0.35
): SuspensionBounce {
  const absSpeed = Math.abs(speed);
  if (absSpeed < 1e-4) {
    return { bounceY: 0, pitch: 0, roll: 0 };
  }
  const clampedRoughness = Math.max(0, Math.min(1, roughness));
  const speedFactor = Math.min(1, absSpeed / 2.2);
  const amp = clampedRoughness * speedFactor;
  const freq = 2.6 + absSpeed * 1.4;

  const bounceY =
    (Math.sin(timeSec * freq * 2.0) * 0.024 + Math.sin(timeSec * freq * 3.7 + 1.1) * 0.011) * amp;
  const pitch =
    (Math.sin(timeSec * freq * 1.8 + 0.4) * 0.022 + Math.cos(timeSec * freq * 3.1) * 0.008) * amp;
  const roll =
    (Math.sin(timeSec * freq * 1.3 + 2.0) * 0.028 + Math.sin(timeSec * freq * 2.9 + 0.7) * 0.01) *
    amp;

  return { bounceY, pitch, roll };
}

/**
 * Deterministic cloth sail billow & lateral skew driven by scene wind strength.
 */
export function computeSailBillow(timeSec: number, windStrength = 0.7): SailBillow {
  const w = Math.max(0, Math.min(2, windStrength));
  const gust = 0.85 + Math.sin(timeSec * 1.45) * 0.1 + Math.sin(timeSec * 2.9 + 1.3) * 0.05;
  return {
    scaleZ: 1 + 0.38 * w * gust,
    skewX: Math.sin(timeSec * 1.15 + 0.5) * 0.09 * w + 0.04 * w,
  };
}

/**
 * Deterministic gentle harbor/ocean bobbing, pitching, and rolling for floating vessels.
 */
export function computeVesselWaveMotion(
  timeSec: number,
  waveHeight = 0.18,
  phaseOffset = 0
): VesselWaveMotion {
  const h = Math.max(0, waveHeight);
  const t = timeSec + phaseOffset;

  const bobY = (Math.sin(t * 1.35) * 0.72 + Math.sin(t * 2.4 + 0.9) * 0.28) * h * 0.45;
  const pitch = (Math.sin(t * 1.12 + 0.8) * 0.7 + Math.cos(t * 2.05) * 0.3) * h * 0.18;
  const roll = (Math.sin(t * 0.92 + 1.9) * 0.75 + Math.sin(t * 1.78 + 0.3) * 0.25) * h * 0.24;

  return { bobY, pitch, roll };
}

/**
 * Deterministic rowing oar sweep (yaw) & vertical dip (pitch) synced to rowing speed.
 */
export function computeOarStroke(timeSec: number, speed = 1.0): OarStroke {
  const s = Math.max(0, speed);
  if (s < 1e-4) {
    return { sweepY: 0, dipX: 0 };
  }
  const phase = timeSec * (1.8 + s * 1.15);
  return {
    sweepY: Math.sin(phase) * 0.46,
    dipX: Math.cos(phase) * 0.24 - 0.12,
  };
}

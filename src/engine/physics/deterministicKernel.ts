import type * as THREE from 'three';

/**
 * Engine3D V5.0 — Zero-Dependency Deterministic Fixed-Timestep Physics Kernel.
 *
 * Guarantees identical state at frame N whether rendered directly (`remotion still --frame=N`)
 * or reached sequentially (`0..N`) across parallel Chromium workers.
 * Zero `Math.random()`, zero wall-clock delta accumulation, zero WASM overhead.
 */

export const FIXED_PHYSICS_DT = 1 / 60;
export const GRAVITY_MPS2 = 9.81;
export const MAX_SIM_VELOCITY = 40;

export type Vec3Tuple = [number, number, number];

export function clampSpeedVec3(v: Vec3Tuple, maxSpeed = MAX_SIM_VELOCITY): Vec3Tuple {
  const m = Math.hypot(v[0], v[1], v[2]);
  if (!Number.isFinite(m) || m <= maxSpeed) {
    return Number.isFinite(m) ? v : [0, 0, 0];
  }
  const s = maxSpeed / m;
  return [v[0] * s, v[1] * s, v[2] * s];
}

/**
 * Symplectic (Semi-Implicit) Euler step — far better energy conservation than explicit Euler.
 */
export function stepSemiImplicitEuler(
  pos: Vec3Tuple,
  vel: Vec3Tuple,
  accel: Vec3Tuple,
  dt = FIXED_PHYSICS_DT,
  maxSpeed = MAX_SIM_VELOCITY
): { pos: Vec3Tuple; vel: Vec3Tuple } {
  const safeDt = Math.max(0, Math.min(0.05, dt));
  const rawVel: Vec3Tuple = [
    vel[0] + accel[0] * safeDt,
    vel[1] + accel[1] * safeDt,
    vel[2] + accel[2] * safeDt,
  ];
  const nextVel = clampSpeedVec3(rawVel, maxSpeed);
  const nextPos: Vec3Tuple = [
    pos[0] + nextVel[0] * safeDt,
    pos[1] + nextVel[1] * safeDt,
    pos[2] + nextVel[2] * safeDt,
  ];
  return { pos: nextPos, vel: nextVel };
}

/**
 * Stable position-based Verlet integration step for cloth, straps, and chains.
 */
export function stepVerletNode(
  pos: Vec3Tuple,
  prevPos: Vec3Tuple,
  accel: Vec3Tuple,
  damping = 0.96,
  dt = FIXED_PHYSICS_DT
): { pos: Vec3Tuple; prevPos: Vec3Tuple } {
  const safeDt = Math.max(0, Math.min(0.05, dt));
  const dt2 = safeDt * safeDt;
  const d = Math.max(0.5, Math.min(1, damping));
  const vx = (pos[0] - prevPos[0]) * d;
  const vy = (pos[1] - prevPos[1]) * d;
  const vz = (pos[2] - prevPos[2]) * d;
  return {
    pos: [pos[0] + vx + accel[0] * dt2, pos[1] + vy + accel[1] * dt2, pos[2] + vz + accel[2] * dt2],
    prevPos: [pos[0], pos[1], pos[2]],
  };
}

/**
 * Critically/under-damped clamped 1D spring-damper step.
 * Enforces `omega * dt <= 1.2` and `dampingRatio >= 0.4` so springs can NEVER explode.
 */
export function stepClampedSpringDamper(
  value: number,
  velocity: number,
  target: number,
  stiffness: number,
  dampingRatio: number,
  dt = FIXED_PHYSICS_DT,
  maxSpeed = MAX_SIM_VELOCITY
): { value: number; velocity: number } {
  const safeDt = Math.max(0, Math.min(0.05, dt));
  const maxOmega = safeDt > 0 ? 1.2 / safeDt : 10;
  const omega = Math.max(0.5, Math.min(maxOmega, Math.sqrt(Math.max(0.1, stiffness))));
  const zeta = Math.max(0.4, Math.min(2.5, dampingRatio));

  const accel = omega * omega * (target - value) - 2 * zeta * omega * velocity;
  const nextVel = Math.max(-maxSpeed, Math.min(maxSpeed, velocity + accel * safeDt));
  const nextVal = value + nextVel * safeDt;

  if (!Number.isFinite(nextVal) || !Number.isFinite(nextVel)) {
    return { value: target, velocity: 0 };
  }
  return { value: nextVal, velocity: nextVel };
}

/**
 * Safe quaternion normalization guarding against near-zero or NaN states.
 */
export function normalizeQuatSafe(q: THREE.Quaternion): THREE.Quaternion {
  const lenSq = q.x * q.x + q.y * q.y + q.z * q.z + q.w * q.w;
  if (!Number.isFinite(lenSq) || lenSq < 1e-10) {
    return q.set(0, 0, 0, 1);
  }
  return q.normalize();
}

const SIM_CACHE = new Map<string, { dt: number; steps: unknown[] }>();

/**
 * Clears cached deterministic simulation trajectories (for explicit episode/test resets).
 */
export function clearDeterministicSimCache(): void {
  SIM_CACHE.clear();
}

/**
 * Frame-indexed deterministic simulator.
 * Guarantees calling `simulateDeterministic(targetTimeSec, ...)` directly produces the
 * bit-identical state to stepping sequentially from `t = 0` to `targetTimeSec`!
 */
export function simulateDeterministic<T>(
  targetTimeSec: number,
  initialState: T,
  stepFn: (state: T, timeSec: number, dt: number, stepIndex: number) => T,
  options?: { dt?: number; maxSteps?: number; cacheKey?: string; interpolate?: (a: T, b: T, alpha: number) => T }
): T {
  const dt = options?.dt ?? FIXED_PHYSICS_DT;
  const maxSteps = options?.maxSteps ?? 18000;
  const clampedTime = Math.max(0, Number.isFinite(targetTimeSec) ? targetTimeSec : 0);
  const exactStep = clampedTime / dt;
  const stepIndex = Math.min(maxSteps, Math.floor(exactStep));
  const alpha = exactStep - stepIndex;

  if (options?.cacheKey) {
    let entry = SIM_CACHE.get(options.cacheKey);
    if (!entry || entry.dt !== dt) {
      entry = { dt, steps: [initialState] };
      SIM_CACHE.set(options.cacheKey, entry);
    }
    const targetNeeded = options.interpolate && alpha > 1e-5 ? Math.min(maxSteps, stepIndex + 1) : stepIndex;
    while (entry.steps.length <= targetNeeded) {
      const idx = entry.steps.length - 1;
      const next = stepFn(entry.steps[idx] as T, idx * dt, dt, idx);
      entry.steps.push(next);
    }
    const curr = entry.steps[stepIndex] as T;
    if (options.interpolate && alpha > 1e-5 && stepIndex + 1 < entry.steps.length) {
      return options.interpolate(curr, entry.steps[stepIndex + 1] as T, alpha);
    }
    return curr;
  }

  let state = initialState;
  for (let i = 0; i < stepIndex; i++) {
    state = stepFn(state, i * dt, dt, i);
  }
  if (options?.interpolate && alpha > 1e-5 && stepIndex < maxSteps) {
    const next = stepFn(state, stepIndex * dt, dt, stepIndex);
    return options.interpolate(state, next, alpha);
  }
  return state;
}

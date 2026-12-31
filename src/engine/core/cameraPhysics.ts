import {
  FIXED_PHYSICS_DT,
  simulateDeterministic,
  stepClampedSpringDamper,
} from '../physics/deterministicKernel';
import { noise1D } from './prng';

/**
 * Engine3D V5.0 — Physical Camera Inertia, Anticipation & Event-Driven Shake.
 *
 * Replaces mechanical linear/eased transitions with mass-damped spring dynamics
 * evaluated deterministically at fixed timestep `dt = 1/60s`.
 */

export interface CameraShakeEvent {
  atSec: number;
  durationSec: number;
  amplitude: number;
  frequency: number;
  axisWeights?: [number, number, number];
}

export interface CameraPhysicsConfig {
  /** Simulated camera rig mass (higher = heavier, slower inertia response; default 1.2) */
  mass?: number;
  /** Position spring stiffness (default 42) */
  positionStiffness?: number;
  /** Position damping ratio (default 0.85 — smooth critical-ish settle) */
  positionDamping?: number;
  /** Look-at target spring stiffness (default 58) */
  lookAtStiffness?: number;
  /** Look-at damping ratio (default 0.88) */
  lookAtDamping?: number;
  /** Optional look-ahead anticipation time (seconds) leading fast subject motion */
  anticipationLeadSec?: number;
  /** Subtle organic handheld breathing magnitude (0 = locked tripod, 1 = documentary shoulder) */
  handheldIntensity?: number;
  /** Physically motivated impulse shake events (footfalls, gallops, impacts, gusts) */
  shakeEvents?: CameraShakeEvent[];
}

export interface CameraRawSample {
  position: [number, number, number];
  lookAt: [number, number, number];
  fov: number;
  focusDistance?: number;
}

interface CameraSimState {
  px: number;
  py: number;
  pz: number;
  vx: number;
  vy: number;
  vz: number;
  lx: number;
  ly: number;
  lz: number;
  lvx: number;
  lvy: number;
  lvz: number;
  focus: number;
  focusVel: number;
}

function evaluateShakeImpulse(
  events: CameraShakeEvent[] | undefined,
  timeSec: number
): [number, number, number] {
  if (!events || events.length === 0) return [0, 0, 0];
  let sx = 0;
  let sy = 0;
  let sz = 0;
  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    const dt = timeSec - ev.atSec;
    if (dt < 0 || dt > ev.durationSec) continue;
    const env = Math.exp((-dt / Math.max(0.05, ev.durationSec)) * 3.8) * (1 - dt / ev.durationSec);
    const w = ev.axisWeights ?? [0.65, 1.0, 0.35];
    const f = ev.frequency;
    sx += Math.sin(dt * f * Math.PI * 2 + i * 1.3) * ev.amplitude * env * w[0];
    sy += Math.cos(dt * f * Math.PI * 2 * 1.17 + i * 0.7) * ev.amplitude * env * w[1];
    sz += Math.sin(dt * f * Math.PI * 2 * 0.83 + i * 2.1) * ev.amplitude * env * w[2];
  }
  return [sx, sy, sz];
}

/**
 * Integrates a raw camera path through a deterministic damped mass-spring rig,
 * adding subtle anticipation, handheld micro-breathing, and event-synced shake.
 */
export function evaluatePhysicalCamera(
  sampleAt: (timeSec: number) => CameraRawSample,
  timeSec: number,
  config: CameraPhysicsConfig = {}
): CameraRawSample {
  const mass = Math.max(0.25, config.mass ?? 1.2);
  const posK = (config.positionStiffness ?? 42) / mass;
  const posZ = config.positionDamping ?? 0.85;
  const lookK = (config.lookAtStiffness ?? 58) / mass;
  const lookZ = config.lookAtDamping ?? 0.88;
  const lead = Math.max(0, config.anticipationLeadSec ?? 0);
  const handheld = Math.max(0, config.handheldIntensity ?? 0);

  const s0 = sampleAt(0);
  const init: CameraSimState = {
    px: s0.position[0],
    py: s0.position[1],
    pz: s0.position[2],
    vx: 0,
    vy: 0,
    vz: 0,
    lx: s0.lookAt[0],
    ly: s0.lookAt[1],
    lz: s0.lookAt[2],
    lvx: 0,
    lvy: 0,
    lvz: 0,
    focus: s0.focusDistance ?? Math.hypot(s0.position[0] - s0.lookAt[0], s0.position[1] - s0.lookAt[1], s0.position[2] - s0.lookAt[2]),
    focusVel: 0,
  };

  const sim = simulateDeterministic(
    Math.max(0, Math.min(30, timeSec)),
    init,
    (s, t, dt) => {
      const target = sampleAt(t + lead);
      const tPos = sampleAt(t);
      const fTarget =
        target.focusDistance ??
        Math.hypot(
          tPos.position[0] - target.lookAt[0],
          tPos.position[1] - target.lookAt[1],
          tPos.position[2] - target.lookAt[2]
        );
      const px = stepClampedSpringDamper(s.px, s.vx, tPos.position[0], posK, posZ, dt);
      const py = stepClampedSpringDamper(s.py, s.vy, tPos.position[1], posK, posZ, dt);
      const pz = stepClampedSpringDamper(s.pz, s.vz, tPos.position[2], posK, posZ, dt);
      const lx = stepClampedSpringDamper(s.lx, s.lvx, target.lookAt[0], lookK, lookZ, dt);
      const ly = stepClampedSpringDamper(s.ly, s.lvy, target.lookAt[1], lookK, lookZ, dt);
      const lz = stepClampedSpringDamper(s.lz, s.lvz, target.lookAt[2], lookK, lookZ, dt);
      const fc = stepClampedSpringDamper(s.focus, s.focusVel, fTarget, 24, 0.9, dt);
      return {
        px: px.value,
        py: py.value,
        pz: pz.value,
        vx: px.velocity,
        vy: py.velocity,
        vz: pz.velocity,
        lx: lx.value,
        ly: ly.value,
        lz: lz.value,
        lvx: lx.velocity,
        lvy: ly.velocity,
        lvz: lz.velocity,
        focus: fc.value,
        focusVel: fc.velocity,
      };
    },
    { dt: FIXED_PHYSICS_DT }
  );

  const [sx, sy, sz] = evaluateShakeImpulse(config.shakeEvents, timeSec);
  const hx = handheld > 0 ? noise1D(timeSec * 0.85, 313) * 0.032 * handheld : 0;
  const hy = handheld > 0 ? noise1D(timeSec * 0.72 + 11, 577) * 0.026 * handheld : 0;
  const rawNow = sampleAt(timeSec);

  return {
    position: [sim.px + sx + hx, sim.py + sy + hy, sim.pz + sz],
    lookAt: [sim.lx + sx * 0.35, sim.ly + sy * 0.35, sim.lz + sz * 0.35],
    fov: rawNow.fov,
    focusDistance: Math.max(0.2, sim.focus),
  };
}

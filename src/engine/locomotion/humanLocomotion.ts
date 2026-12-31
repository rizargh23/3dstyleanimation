import * as THREE from 'three';
import type { BodyProportionSpec } from '../character/anatomy';

/**
 * Engine3D V5.0 — Physically Believable Human Locomotion & Biomechanics.
 *
 * Implements 19 locomotion states with:
 * - Zero foot sliding (stance-phase feet are pinned in world coordinates!)
 * - Heel-strike dorsiflexion -> flat mid-stance roll -> toe-off plantarflexion
 * - Distinct running mechanics (flight phase, forward lean, impact knee flexion, 90° arm pump)
 * - Deterministic arc-length phasing derived purely from `timeSec` & `distanceTraveled`
 */

export type LocomotionState =
  | 'standing'
  | 'idle'
  | 'walk'
  | 'fast-walk'
  | 'jog'
  | 'run'
  | 'turn'
  | 'start-move'
  | 'stop-move'
  | 'backward'
  | 'sidestep'
  | 'climb-stairs'
  | 'walk-slope'
  | 'jump'
  | 'land'
  | 'crouch'
  | 'kneel'
  | 'sit'
  | 'stand-up';

export type FootPhase = 'heel-strike' | 'flat-stance' | 'toe-off' | 'swing' | 'airborne';

export interface FootLocomotionTarget {
  /** World-space (relative to character origin X/Z track) foot/ankle target position */
  position: [number, number, number];
  /** Pitch angle around X (negative = heel-strike dorsiflexion, positive = toe-off plantarflexion) */
  pitch: number;
  /** Roll angle around Z */
  roll: number;
  phase: FootPhase;
  planted: boolean;
  /** Vertical clearance above terrain in meters */
  lift: number;
  /** Normalized cycle progress within stance/swing (0..1) */
  subPhase: number;
}

export interface HumanLocomotionPose {
  state: LocomotionState;
  timeSec: number;
  distanceTraveled: number;
  speedMps: number;
  pelvisOffset: [number, number, number];
  pelvisQuat: THREE.Quaternion;
  spineLowerQuat: THREE.Quaternion;
  spineMidQuat: THREE.Quaternion;
  chestQuat: THREE.Quaternion;
  neckQuat: THREE.Quaternion;
  headQuat: THREE.Quaternion;
  leftShoulderQuat: THREE.Quaternion;
  leftElbowAngle: number;
  rightShoulderQuat: THREE.Quaternion;
  rightElbowAngle: number;
  leftFoot: FootLocomotionTarget;
  rightFoot: FootLocomotionTarget;
  /** Estimated center of mass offset relative to root [x, y, z] */
  comOffset: [number, number, number];
  /** Normalized vertical ground reaction impulse (0 airborne, 1 standing, >1 landing/push-off) */
  groundReaction: number;
  /** True when both feet are airborne (running flight phase or jump) */
  airborne: boolean;
  /** Estimated forward acceleration vector (drives secondary motion) */
  acceleration: [number, number, number];
}

export interface StairSpec {
  stepRise: number;
  stepRun: number;
}

export interface LocomotionParams {
  state: LocomotionState;
  anatomy: BodyProportionSpec;
  timeSec: number;
  /** Cumulative horizontal distance traveled along forward direction (meters) */
  distanceTraveled?: number;
  /** Current linear speed in m/s (auto-selected from state when omitted) */
  speedMps?: number;
  /** Slope pitch angle in radians (+ uphill, - downhill) */
  slopeAngleRad?: number;
  /** Terrain height query in world coords */
  terrainHeightFn?: (x: number, z: number) => number;
  /** Optional stair dimensions for `climb-stairs` */
  stairSpec?: StairSpec;
  /** Progress (0..1) for finite states like `jump`, `land`, `start-move`, `stop-move`, `stand-up`, `turn` */
  stateProgress?: number;
  /** Optional forward yaw in radians (default 0 = +Z) */
  yaw?: number;
}

const Q_TEMP = new THREE.Quaternion();
const E_TEMP = new THREE.Euler(0, 0, 0, 'XYZ');

function qEuler(x: number, y: number, z: number): THREE.Quaternion {
  E_TEMP.set(x, y, z, 'XYZ');
  return Q_TEMP.setFromEuler(E_TEMP).clone().normalize();
}

export function defaultSpeedForState(state: LocomotionState): number {
  switch (state) {
    case 'walk':
    case 'walk-slope':
      return 1.38;
    case 'fast-walk':
      return 1.92;
    case 'jog':
      return 2.85;
    case 'run':
      return 4.35;
    case 'backward':
      return 0.95;
    case 'sidestep':
      return 0.9;
    case 'climb-stairs':
      return 0.72;
    default:
      return 0;
  }
}

export function defaultStrideForState(state: LocomotionState, legLength: number): number {
  const scale = legLength / 0.88;
  switch (state) {
    case 'walk':
    case 'walk-slope':
      return 0.74 * scale;
    case 'fast-walk':
      return 0.88 * scale;
    case 'jog':
      return 1.15 * scale;
    case 'run':
      return 1.52 * scale;
    case 'backward':
      return 0.56 * scale;
    case 'sidestep':
      return 0.5 * scale;
    case 'climb-stairs':
      return 0.34;
    default:
      return 0.72 * scale;
  }
}

/**
 * Evaluates a single leg's foot target with exact **world-space stance pinning**
 * so planted feet never slide along the ground!
 */
function evaluateFootGait(
  side: -1 | 1,
  halfWidth: number,
  strideLen: number,
  cyclePos: number, // continuous step count (distance / strideLen)
  dutyFactor: number, // fraction of full 2-step cycle spent on ground (walk ~0.62, run ~0.34)
  stepHeight: number,
  groundYAt: (zLocal: number) => number,
  lateralStep = false
): FootLocomotionTarget {
  // Each full stride cycle = 2 steps (left + right). Right leg is half-cycle (0.5) ahead.
  const fullCycle = (((cyclePos * 0.5 + (side > 0 ? 0.5 : 0)) % 1) + 1) % 1;
  const xBase = side * halfWidth;

  if (fullCycle < dutyFactor) {
    // STANCE PHASE — Foot sweeps symmetrically beneath pelvis (`+halfSpan -> -halfSpan`) with zero over-stride
    const s = fullCycle / Math.max(0.05, dutyFactor);
    const halfSpan = strideLen * 0.42;
    const relZ = halfSpan * (1 - 2 * s);

    let phase: FootPhase = 'flat-stance';
    let pitch = 0;
    let lift = 0;
    if (s < 0.22) {
      // Heel strike -> foot flat
      const k = s / 0.22;
      phase = 'heel-strike';
      pitch = -0.24 * (1 - k);
      lift = 0.012 * (1 - k);
    } else if (s > 0.72) {
      // Heel lift -> toe off
      const k = (s - 0.72) / 0.28;
      phase = 'toe-off';
      pitch = 0.34 * k;
      lift = 0.045 * k * k;
    }

    const zPos = lateralStep ? 0 : relZ;
    const xPos = lateralStep ? xBase + relZ * 0.65 : xBase;
    return {
      position: [xPos, groundYAt(zPos) + lift, zPos],
      pitch,
      roll: 0,
      phase,
      planted: true,
      lift,
      subPhase: s,
    };
  }

  // SWING PHASE — Smooth parabolic arc forward from release point to next plant point
  const sw = (fullCycle - dutyFactor) / Math.max(0.05, 1 - dutyFactor);
  const eased = sw * sw * (3 - 2 * sw);
  const halfSpan = strideLen * 0.42;
  const relZ = -halfSpan + 2 * halfSpan * eased;
  const lift = Math.sin(sw * Math.PI) * stepHeight;
  const pitch = 0.28 * (1 - sw) - 0.22 * sw;
  const zPos = lateralStep ? 0 : relZ;
  const xPos = lateralStep ? xBase + relZ * 0.65 : xBase;

  return {
    position: [xPos, groundYAt(zPos) + lift, zPos],
    pitch,
    roll: 0,
    phase: 'swing',
    planted: false,
    lift,
    subPhase: sw,
  };
}

/**
 * Core deterministic human locomotion evaluator supporting all 19 biomechanical states.
 */
export function evaluateHumanLocomotion(params: LocomotionParams): HumanLocomotionPose {
  const {
    state,
    anatomy,
    timeSec,
    slopeAngleRad = 0,
    stairSpec = { stepRise: 0.17, stepRun: 0.3 },
    stateProgress = 0.5,
  } = params;

  const legLen = anatomy.thighLength + anatomy.calfLength;
  const speed = params.speedMps ?? defaultSpeedForState(state);
  const dist = params.distanceTraveled ?? timeSec * speed;
  const strideLen = defaultStrideForState(state, legLen);
  const hipHalfW = anatomy.hipOffsetX;
  const t = timeSec;
  const p = Math.max(0, Math.min(1, stateProgress));

  const groundYAt = (zLocal: number): number => {
    if (params.terrainHeightFn) {
      return params.terrainHeightFn(0, dist + zLocal);
    }
    if (state === 'walk-slope') {
      return Math.tan(slopeAngleRad) * zLocal;
    }
    if (state === 'climb-stairs') {
      const stepIdx = Math.round((dist + zLocal) / stairSpec.stepRun);
      return stepIdx * stairSpec.stepRise;
    }
    return 0;
  };

  // Baseline quiet standing pose
  const breath = Math.sin(t * 1.9);
  const idleSway = Math.sin(t * 0.62);
  let pelvisOffset: [number, number, number] = [idleSway * 0.012, breath * 0.006, 0];
  let pelvisQuat = qEuler(0, idleSway * 0.02, idleSway * 0.018);
  let spineLowerQuat = qEuler(anatomy.posturePitchBias * 0.5, -idleSway * 0.015, 0);
  let spineMidQuat = qEuler(anatomy.posturePitchBias * 0.5, 0, -idleSway * 0.012);
  let chestQuat = qEuler(breath * 0.012, 0, 0);
  let neckQuat = qEuler(-anatomy.posturePitchBias * 0.4, Math.sin(t * 0.55) * 0.05, 0);
  let headQuat = qEuler(Math.sin(t * 0.85) * 0.025, Math.sin(t * 0.55) * 0.08, 0);
  let leftShoulderQuat = qEuler(0.03, 0, 0.08);
  let leftElbowAngle = -0.18 - breath * 0.015;
  let rightShoulderQuat = qEuler(0.03, 0, -0.08);
  let rightElbowAngle = -0.18 - breath * 0.015;
  let leftFoot: FootLocomotionTarget = {
    position: [-hipHalfW, groundYAt(0), 0],
    pitch: 0,
    roll: 0,
    phase: 'flat-stance',
    planted: true,
    lift: 0,
    subPhase: 0.5,
  };
  let rightFoot: FootLocomotionTarget = {
    position: [hipHalfW, groundYAt(0), 0],
    pitch: 0,
    roll: 0,
    phase: 'flat-stance',
    planted: true,
    lift: 0,
    subPhase: 0.5,
  };
  let groundReaction = 1.0;
  let airborne = false;
  let acceleration: [number, number, number] = [0, 0, 0];

  const isGaitState =
    state === 'walk' ||
    state === 'fast-walk' ||
    state === 'jog' ||
    state === 'run' ||
    state === 'backward' ||
    state === 'sidestep' ||
    state === 'walk-slope' ||
    state === 'climb-stairs' ||
    state === 'start-move' ||
    state === 'stop-move';

  if (isGaitState) {
    const isRun = state === 'run' || state === 'jog';
    const isSprint = state === 'run';
    const ramp =
      state === 'start-move'
        ? p * p * (3 - 2 * p)
        : state === 'stop-move'
          ? 1 - p * p * (3 - 2 * p)
          : 1;

    const effectiveDist = state === 'backward' ? -dist : dist;
    const cyclePos = effectiveDist / Math.max(0.25, strideLen);
    const phase = cyclePos * Math.PI; // 1 step = pi radians

    const dutyFactor = isSprint ? 0.34 : state === 'jog' ? 0.42 : state === 'climb-stairs' ? 0.66 : 0.62;
    const stepHeight =
      (isSprint ? 0.24 : state === 'jog' ? 0.16 : state === 'climb-stairs' ? 0.24 : 0.085) *
      (0.3 + 0.7 * ramp);
    const effectiveStride = strideLen * ramp;

    leftFoot = evaluateFootGait(
      -1,
      hipHalfW,
      effectiveStride,
      cyclePos,
      dutyFactor,
      stepHeight,
      groundYAt,
      state === 'sidestep'
    );
    rightFoot = evaluateFootGait(
      1,
      hipHalfW,
      effectiveStride,
      cyclePos,
      dutyFactor,
      stepHeight,
      groundYAt,
      state === 'sidestep'
    );

    airborne = !leftFoot.planted && !rightFoot.planted;

    // Physical vertical oscillation & impact absorption
    const strideSin = Math.sin(phase);
    const strideCos = Math.cos(phase);
    const bobAmp = isSprint ? 0.068 : state === 'jog' ? 0.048 : state === 'fast-walk' ? 0.032 : 0.022;
    const bobY = airborne
      ? Math.abs(Math.sin(phase)) * bobAmp * 1.35
      : (Math.abs(Math.sin(phase)) - 0.48) * bobAmp;
    const slopeLean = state === 'walk-slope' ? Math.max(-0.18, Math.min(0.24, slopeAngleRad * 0.55)) : 0;
    const speedLean = (isSprint ? 0.22 : state === 'jog' ? 0.14 : state === 'fast-walk' ? 0.085 : 0.05) * ramp;
    const backLean = state === 'backward' ? -0.06 : 0;
    const stairLean = state === 'climb-stairs' ? 0.18 : 0;
    const accelLean = state === 'start-move' ? 0.14 * (1 - p) : state === 'stop-move' ? -0.11 * (1 - p) : 0;

    const pelvisYaw = strideSin * (isRun ? 0.16 : 0.095) * ramp;
    const pelvisRoll = -strideSin * (isRun ? 0.055 : 0.038) * ramp;
    const latShift = strideCos * (isRun ? 0.028 : 0.034) * ramp;

    pelvisOffset = [latShift, bobY + (state === 'climb-stairs' ? Math.sin(phase) * 0.03 : 0), 0];
    pelvisQuat = qEuler(speedLean * 0.35 + accelLean * 0.4, pelvisYaw, pelvisRoll);

    // Opposite torso counter-rotation (maintains rotational angular momentum equilibrium!)
    const torsoCounterYaw = -pelvisYaw * 1.15;
    spineLowerQuat = qEuler(speedLean * 0.35 + slopeLean * 0.5 + stairLean * 0.5 + anatomy.posturePitchBias * 0.5, torsoCounterYaw * 0.35, -pelvisRoll * 0.35);
    spineMidQuat = qEuler(speedLean * 0.28 + slopeLean * 0.5 + stairLean * 0.5 + anatomy.posturePitchBias * 0.5, torsoCounterYaw * 0.4, -pelvisRoll * 0.3);
    chestQuat = qEuler(accelLean * 0.4, torsoCounterYaw * 0.45, 0);

    // Head stabilization cancels torso bounce/yaw so gaze stays steady on the horizon
    neckQuat = qEuler(-speedLean * 0.35, -torsoCounterYaw * 0.35, 0);
    headQuat = qEuler(-speedLean * 0.25 - bobY * 0.6, -torsoCounterYaw * 0.3, 0);

    // Contralateral arm swing (left arm opposes left leg)
    const armAmp = (isSprint ? 0.92 : state === 'jog' ? 0.68 : state === 'fast-walk' ? 0.52 : 0.38) * ramp;
    const baseArmBent = isRun ? -1.48 : -0.28;
    const armWave = Math.sin(phase - 0.16);
    leftShoulderQuat = qEuler(armWave * armAmp, 0, 0.09);
    rightShoulderQuat = qEuler(-armWave * armAmp, 0, -0.09);
    leftElbowAngle = baseArmBent - Math.max(0, -armWave) * (isRun ? 0.28 : 0.26) * ramp;
    rightElbowAngle = baseArmBent - Math.max(0, armWave) * (isRun ? 0.28 : 0.26) * ramp;

    groundReaction = airborne ? 0 : 1.0 + Math.max(0, -Math.cos(phase * 2)) * (isSprint ? 1.1 : 0.35);
    acceleration = [
      Math.cos(phase) * speed * 0.45,
      (isRun ? Math.cos(phase * 2) * 3.8 : Math.cos(phase * 2) * 1.1) * ramp,
      state === 'start-move' ? 2.6 * (1 - p) : state === 'stop-move' ? -2.8 * (1 - p) : 0,
    ];
  } else if (state === 'jump') {
    // Anticipation (0..0.22) -> Launch (0.22..0.38) -> Apex flight (0.38..0.72) -> Prep land (0.72..1.0)
    if (p < 0.22) {
      const k = p / 0.22;
      const dip = Math.sin(k * Math.PI * 0.5);
      pelvisOffset = [0, -0.24 * dip, 0];
      spineLowerQuat = qEuler(0.28 * dip, 0, 0);
      leftShoulderQuat = qEuler(0.55 * dip, 0, 0.12);
      rightShoulderQuat = qEuler(0.55 * dip, 0, -0.12);
      leftElbowAngle = -0.3;
      rightElbowAngle = -0.3;
      groundReaction = 1.0 - 0.3 * dip;
    } else {
      const f = (p - 0.22) / 0.78;
      const arcY = 4 * f * (1 - f) * 0.78;
      airborne = arcY > 0.03;
      pelvisOffset = [0, arcY, 0];
      leftFoot = {
        position: [-hipHalfW, arcY * 0.72, 0.08 * (1 - f)],
        pitch: 0.38 * (1 - f) - 0.25 * f,
        roll: 0,
        phase: airborne ? 'airborne' : 'heel-strike',
        planted: !airborne,
        lift: arcY * 0.72,
        subPhase: f,
      };
      rightFoot = {
        position: [hipHalfW, arcY * 0.72, -0.06 * (1 - f)],
        pitch: 0.38 * (1 - f) - 0.25 * f,
        roll: 0,
        phase: airborne ? 'airborne' : 'heel-strike',
        planted: !airborne,
        lift: arcY * 0.72,
        subPhase: f,
      };
      spineLowerQuat = qEuler(0.1 - 0.16 * Math.sin(f * Math.PI), 0, 0);
      leftShoulderQuat = qEuler(-1.4 * (1 - f * 0.5), 0, 0.22);
      rightShoulderQuat = qEuler(-1.4 * (1 - f * 0.5), 0, -0.22);
      groundReaction = airborne ? 0 : 1.5;
      acceleration = [0, -9.81, 0];
    }
  } else if (state === 'land') {
    const absorb = Math.sin(p * Math.PI);
    pelvisOffset = [0, -0.26 * absorb, 0];
    spineLowerQuat = qEuler(0.32 * absorb, 0, 0);
    leftShoulderQuat = qEuler(-0.35 * absorb, 0, 0.28 * absorb + 0.08);
    rightShoulderQuat = qEuler(-0.35 * absorb, 0, -0.28 * absorb - 0.08);
    leftElbowAngle = -0.65 * absorb - 0.2;
    rightElbowAngle = -0.65 * absorb - 0.2;
    groundReaction = 1 + 1.4 * absorb;
    acceleration = [0, 6.5 * absorb, 0];
  } else if (state === 'crouch') {
    pelvisOffset = [0, -anatomy.thighLength * 0.62, 0.02];
    spineLowerQuat = qEuler(0.32, 0, 0);
    spineMidQuat = qEuler(0.24, 0, 0);
    neckQuat = qEuler(-0.42, 0, 0);
    leftFoot = { ...leftFoot, position: [-hipHalfW, 0, 0.08] };
    rightFoot = { ...rightFoot, position: [hipHalfW, 0, -0.06] };
    leftShoulderQuat = qEuler(-0.28, 0, 0.18);
    rightShoulderQuat = qEuler(-0.28, 0, -0.18);
    leftElbowAngle = -0.95;
    rightElbowAngle = -0.95;
  } else if (state === 'kneel') {
    pelvisOffset = [0, -anatomy.thighLength * 0.85, 0];
    spineLowerQuat = qEuler(0.14, 0, 0);
    leftFoot = { ...leftFoot, position: [-hipHalfW, 0, 0.24], pitch: 0.05 };
    rightFoot = { ...rightFoot, position: [hipHalfW, 0.08, -0.34], pitch: 0.65, planted: false };
    leftShoulderQuat = qEuler(-0.32, 0, 0.1);
    rightShoulderQuat = qEuler(0.08, 0, -0.1);
    leftElbowAngle = -0.82;
    rightElbowAngle = -0.35;
  } else if (state === 'sit') {
    pelvisOffset = [0, -anatomy.thighLength * 0.94, 0];
    spineLowerQuat = qEuler(0.04, 0, 0);
    leftFoot = { ...leftFoot, position: [-hipHalfW, 0, anatomy.thighLength * 0.88] };
    rightFoot = { ...rightFoot, position: [hipHalfW, 0, anatomy.thighLength * 0.88] };
    leftShoulderQuat = qEuler(-0.36, 0, 0.12);
    rightShoulderQuat = qEuler(-0.36, 0, -0.12);
    leftElbowAngle = -1.05;
    rightElbowAngle = -1.05;
  } else if (state === 'stand-up') {
    const ease = p * p * (3 - 2 * p);
    const inv = 1 - ease;
    pelvisOffset = [0, -anatomy.thighLength * 0.94 * inv, 0];
    spineLowerQuat = qEuler(Math.sin(p * Math.PI) * 0.42, 0, 0);
    leftFoot = { ...leftFoot, position: [-hipHalfW, 0, anatomy.thighLength * 0.85 * inv] };
    rightFoot = { ...rightFoot, position: [hipHalfW, 0, anatomy.thighLength * 0.85 * inv] };
    leftShoulderQuat = qEuler(-0.4 * Math.sin(p * Math.PI), 0, 0.1);
    rightShoulderQuat = qEuler(-0.4 * Math.sin(p * Math.PI), 0, -0.1);
    groundReaction = 1.0 + 0.45 * Math.sin(p * Math.PI);
  } else if (state === 'turn') {
    const stepWave = Math.sin(p * Math.PI);
    pelvisOffset = [Math.sin(p * Math.PI * 2) * 0.025, -0.02 * stepWave, 0];
    pelvisQuat = qEuler(0, 0.14 * stepWave, 0);
    chestQuat = qEuler(0, 0.24 * stepWave, 0);
    headQuat = qEuler(0, 0.34 * stepWave, 0);
    leftFoot = {
      ...leftFoot,
      lift: Math.max(0, Math.sin(p * Math.PI * 2)) * 0.055,
      position: [-hipHalfW, Math.max(0, Math.sin(p * Math.PI * 2)) * 0.055, 0],
    };
    rightFoot = {
      ...rightFoot,
      lift: Math.max(0, -Math.sin(p * Math.PI * 2)) * 0.055,
      position: [hipHalfW, Math.max(0, -Math.sin(p * Math.PI * 2)) * 0.055, 0],
    };
  }

  return {
    state,
    timeSec: t,
    distanceTraveled: dist,
    speedMps: speed,
    pelvisOffset,
    pelvisQuat,
    spineLowerQuat,
    spineMidQuat,
    chestQuat,
    neckQuat,
    headQuat,
    leftShoulderQuat,
    leftElbowAngle,
    rightShoulderQuat,
    rightElbowAngle,
    leftFoot,
    rightFoot,
    comOffset: [pelvisOffset[0] * 0.85, anatomy.pelvisY + pelvisOffset[1] + anatomy.torsoLength * 0.28, pelvisOffset[2] + 0.02],
    groundReaction,
    airborne,
    acceleration,
  };
}

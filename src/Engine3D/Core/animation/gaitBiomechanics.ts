/**
 * Winter (2009) biomechanical human gait evaluator (`walk` & `run`).
 * Pure stateless & deterministic: computes identical kinematics for any `timeSec` regardless of seek order.
 *
 * Key physiological targets (Winter, *Biomechanics and Motor Control of Human Movement*, 4th ed.):
 * - Walk (0.5–1.8 m/s): ~60% stance / 40% swing, double-support phase, counter-phase pelvis & arm swing,
 *   vertical CoM bob ~2–4 cm, knee swing flexion peak ~60 deg (1.05 rad).
 * - Run (> 2.2 m/s): < 40% stance, clear flight phase (both feet airborne), forward trunk lean,
 *   flexed elbows (~90 deg), higher vertical CoM excursion.
 */

export interface WinterGaitParams {
  /** Forward horizontal locomotion speed in m/s (0 = idle standing). */
  speedMps: number;
  /** Leg length from hip joint to sole in meters (default 0.90 m). */
  legLengthM?: number;
  /** Direction of travel in world XZ plane (radians, 0 = +Z). */
  headingRad?: number;
  /** Optional phase offset [0..1) for multi-character desynchronization or phase matching. */
  phaseOffset01?: number;
}

export interface FootGaitSample {
  /** Cycle-normalized local phase [0..1): 0 = heel-strike, stance = [0..stanceRatio), swing = [stanceRatio..1). */
  phase01: number;
  /** Integer stride cycle index (monotonically increases with timeSec). */
  cycleIndex: number;
  /** Whether the foot is nominally in stance phase. */
  inStance: boolean;
  /** Smooth contact weight [0..1] (1 during flat-foot mid-stance, 0 during swing/flight). */
  contactWeight: number;
  /** Heel-to-toe pitch angle (radians): positive = toes up (heel strike), negative = toes down (push-off). */
  footPitchRad: number;
  /** Sagittal hip flexion angle (radians): positive = leg forward. */
  hipPitchRad: number;
  /** Knee flexion angle (radians): always >= 0 (bent backward). */
  kneeFlexRad: number;
  /** Local foot height above ground plane (meters, >= 0). */
  liftY: number;
  /** Local sagittal foot offset relative to body hip center (meters, +Z forward). */
  localZ: number;
}

export interface WinterGaitSample {
  mode: 'idle' | 'walk' | 'transition' | 'run';
  /** Continuous blend factor: 0 = walk, 1 = run. */
  runBlend: number;
  speedMps: number;
  strideFreqHz: number;
  strideLengthM: number;
  stanceRatio: number;
  /** Normalized global gait phase [0..1) aligned to left heel-strike at 0. */
  phase01: number;
  /** Vertical center-of-mass bounce offset relative to standing pelvis height (meters). */
  comBobY: number;
  /** Lateral center-of-mass sway (meters, +X right-hand frame). */
  comSwayX: number;
  /** Forward trunk pitch lean (radians). */
  trunkPitchRad: number;
  /** Pelvis yaw counter-rotation (radians). */
  pelvisYawRad: number;
  /** Pelvis frontal list / drop (radians). */
  pelvisRollRad: number;
  /** Chest yaw counter-rotation opposing pelvis (radians). */
  chestYawRad: number;
  /** Left/Right arm shoulder pitch (radians, positive = swung forward). */
  armPitchL: number;
  armPitchR: number;
  /** Left/Right elbow flexion (radians, >= 0). */
  elbowFlexL: number;
  elbowFlexR: number;
  /** True when both feet are simultaneously in stance. */
  isDoubleSupport: boolean;
  /** True when both feet are simultaneously airborne (running flight phase). */
  isFlightPhase: boolean;
  leftFoot: FootGaitSample;
  rightFoot: FootGaitSample;
}

function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(1e-6, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function wrap01(v: number): number {
  const f = v - Math.floor(v);
  return f < 0 ? f + 1 : f;
}

function evaluateFoot(
  globalCycles: number,
  phaseShift: number,
  stanceRatio: number,
  runBlend: number,
  strideLengthM: number,
  speedScale: number
): FootGaitSample {
  const shifted = globalCycles + phaseShift;
  const cycleIndex = Math.floor(shifted);
  const phase01 = wrap01(shifted);
  const inStance = phase01 < stanceRatio;

  let contactWeight = 0;
  let footPitchRad = 0;
  let hipPitchRad = 0;
  let kneeFlexRad = 0;
  let liftY = 0;
  let localZ = 0;

  const halfStride = strideLengthM * 0.5;

  if (inStance) {
    const u = phase01 / Math.max(0.05, stanceRatio); // 0 = heel strike, 1 = toe-off
    // Smooth contact plateau >= 0.85 across primary mid-stance [0.10..0.82]
    const heelIn = smoothstep(0.0, 0.1, u);
    const toeOut = 1 - smoothstep(0.82, 1.0, u);
    contactWeight = clamp01(Math.min(heelIn, toeOut) * 1.12);

    // Linear backward progression under pelvis during stance
    localZ = (0.5 - u) * strideLengthM;

    // Heel strike (+14 deg) -> flat (0) -> push-off (-22 deg)
    if (u < 0.22) {
      footPitchRad = (1 - smoothstep(0, 0.22, u)) * (0.24 + runBlend * 0.04);
    } else if (u > 0.7) {
      footPitchRad = -smoothstep(0.7, 1.0, u) * (0.38 + runBlend * 0.18);
    } else {
      footPitchRad = 0;
    }

    // Hip swings smoothly from flexion (+0.38..0.55) to extension (-0.28..-0.42)
    const hipRange = (0.38 + runBlend * 0.22) * speedScale;
    hipPitchRad = (0.5 - u) * 2 * hipRange;

    // Stance loading response knee cushion (~14 deg walk, ~34 deg run)
    const loadingWave = Math.sin(clamp01(u / 0.45) * Math.PI);
    kneeFlexRad = (0.04 + loadingWave * (0.18 + runBlend * 0.36)) * speedScale;
    liftY = 0;
  } else {
    const swingDur = Math.max(0.05, 1 - stanceRatio);
    const u = (phase01 - stanceRatio) / swingDur; // 0 = toe-off, 1 = next heel-strike
    contactWeight = 0;

    // Smooth swing forward arc matching stance velocity endpoints
    const swingProgress = smoothstep(0, 1, u);
    localZ = -halfStride + swingProgress * strideLengthM;

    // Lift clearance peaks mid-swing (~0.075 m walk, ~0.26 m run)
    const peakLift = (0.075 + runBlend * 0.2) * speedScale;
    liftY = Math.sin(u * Math.PI) ** 0.85 * peakLift;

    // Swing hip drives forward cleanly
    const hipRange = (0.38 + runBlend * 0.22) * speedScale;
    hipPitchRad = (-0.5 + swingProgress) * 2 * hipRange;

    // Peak swing knee flexion: ~60 deg (1.05 rad) walk, ~105 deg (1.83 rad) run
    const kneePeak = (1.05 + runBlend * 0.78) * speedScale;
    kneeFlexRad = Math.sin(u * Math.PI) * kneePeak;

    // Toe drags lightly leaving push-off, dorsiflexes before heel-strike
    footPitchRad = (-0.34 + swingProgress * 0.56) * (1 - runBlend * 0.25);
  }

  return {
    phase01,
    cycleIndex,
    inStance,
    contactWeight,
    footPitchRad,
    hipPitchRad,
    kneeFlexRad,
    liftY,
    localZ,
  };
}

/**
 * Computes full-body deterministic Winter (2009) gait kinematics at `timeSec`.
 */
export function evaluateWinterGait(params: WinterGaitParams, timeSec: number): WinterGaitSample {
  const speedMps = Math.max(0, params.speedMps);
  const legL = params.legLengthM ?? 0.9;
  const legScale = legL / 0.9;

  if (speedMps < 0.05) {
    const idleFoot: FootGaitSample = {
      phase01: 0,
      cycleIndex: 0,
      inStance: true,
      contactWeight: 1,
      footPitchRad: 0,
      hipPitchRad: 0,
      kneeFlexRad: 0.02,
      liftY: 0,
      localZ: 0,
    };
    return {
      mode: 'idle',
      runBlend: 0,
      speedMps,
      strideFreqHz: 0,
      strideLengthM: 0,
      stanceRatio: 1,
      phase01: 0,
      comBobY: Math.sin(timeSec * 1.4) * 0.004,
      comSwayX: Math.sin(timeSec * 0.55) * 0.006,
      trunkPitchRad: 0,
      pelvisYawRad: 0,
      pelvisRollRad: 0,
      chestYawRad: 0,
      armPitchL: 0,
      armPitchR: 0,
      elbowFlexL: 0.14,
      elbowFlexR: 0.14,
      isDoubleSupport: true,
      isFlightPhase: false,
      leftFoot: idleFoot,
      rightFoot: idleFoot,
    };
  }

  // Smooth walk-to-run transition between 1.8 and 2.2 m/s
  const runBlend = smoothstep(1.8, 2.2, speedMps);
  const mode: WinterGaitSample['mode'] =
    speedMps < 1.8 ? 'walk' : speedMps > 2.2 ? 'run' : 'transition';

  // Walk stance ratio ~0.60 (double support); Run stance ratio ~0.34 (flight phase)
  const stanceRatio = 0.6 * (1 - runBlend) + 0.34 * runBlend;

  // Empirically scaled cadence & stride length (full stride = L+R steps)
  const walkStrideFreq = Math.min(1.18, Math.max(0.62, 0.52 + speedMps * 0.28)) / Math.sqrt(legScale);
  const runStrideFreq = Math.min(1.95, Math.max(1.22, 0.92 + speedMps * 0.19)) / Math.sqrt(legScale);
  const strideFreqHz = walkStrideFreq * (1 - runBlend) + runStrideFreq * runBlend;
  const strideLengthM = speedMps / Math.max(0.25, strideFreqHz);

  const speedScale = clamp01(0.42 + (speedMps / 1.45) * 0.58) * (1 - runBlend * 0.05) + runBlend * 0.1;
  const globalCycles = timeSec * strideFreqHz + (params.phaseOffset01 ?? 0);
  const phase01 = wrap01(globalCycles);

  const leftFoot = evaluateFoot(globalCycles, 0, stanceRatio, runBlend, strideLengthM, speedScale);
  const rightFoot = evaluateFoot(globalCycles, 0.5, stanceRatio, runBlend, strideLengthM, speedScale);

  const twoPiPhase = phase01 * Math.PI * 2;

  // Vertical CoM bob oscillates at 2× stride frequency: walk ~0.025–0.036 m, run ~0.065–0.09 m
  const bobAmp = (0.028 + runBlend * 0.052) * legScale;
  const comBobY = Math.cos(twoPiPhase * 2 - (runBlend * Math.PI * 0.65)) * -bobAmp;

  // Lateral CoM sway toward stance foot
  const comSwayX = Math.sin(twoPiPhase) * (0.022 * (1 - runBlend * 0.45));

  // Forward trunk lean: subtle in walk (~0.05 rad), pronounced in run (~0.24 rad)
  const trunkPitchRad = 0.045 + runBlend * 0.2;

  // Pelvis yaw & frontal list opposing upper thorax counter-rotation
  const pelvisYawRad = Math.sin(twoPiPhase) * (0.08 + runBlend * 0.09);
  const pelvisRollRad = Math.sin(twoPiPhase) * (0.045 + runBlend * 0.025);
  const chestYawRad = -pelvisYawRad * 1.18;

  // Arm swing strictly counter-phase to legs
  const armAmp = (0.38 + runBlend * 0.58) * speedScale;
  const armPitchL = -Math.cos(twoPiPhase) * armAmp;
  const armPitchR = Math.cos(twoPiPhase) * armAmp;

  // Elbows swing loosely in walk (~20–35 deg) and hold flexed ~90 deg (1.57 rad) in run
  const baseElbow = 0.26 + runBlend * 1.28;
  const elbowFlexL = baseElbow + Math.max(0, armPitchL) * (0.28 * (1 - runBlend * 0.5));
  const elbowFlexR = baseElbow + Math.max(0, armPitchR) * (0.28 * (1 - runBlend * 0.5));

  const isDoubleSupport = leftFoot.inStance && rightFoot.inStance;
  const isFlightPhase = !leftFoot.inStance && !rightFoot.inStance;

  return {
    mode,
    runBlend,
    speedMps,
    strideFreqHz,
    strideLengthM,
    stanceRatio,
    phase01,
    comBobY,
    comSwayX,
    trunkPitchRad,
    pelvisYawRad,
    pelvisRollRad,
    chestYawRad,
    armPitchL,
    armPitchR,
    elbowFlexL,
    elbowFlexR,
    isDoubleSupport,
    isFlightPhase,
    leftFoot,
    rightFoot,
  };
}

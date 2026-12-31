import { getWaterWaveHeight } from '../../environment/WaterSurface';
import {
  FIXED_PHYSICS_DT,
  simulateDeterministic,
  stepClampedSpringDamper,
} from '../../physics/deterministicKernel';

/**
 * Engine3D V5.0 — Vehicle, Animal-Hitched & Sailing Vessel Mechanical Physics.
 *
 * Guarantees zero wheel slip (`deltaWheelAngle * radius === deltaDistance`),
 * 4-point terrain-reactive suspension, animal pulling tension synchronization,
 * and wind/wave-coupled sailing vessel inertia.
 */

export interface WheeledVehicleDynamicsInput {
  timeSec: number;
  wheelRadius: number;
  wheelbaseM: number;
  trackWidthM: number;
  /** Target cruise speed (m/s) */
  cruiseSpeedMps: number;
  /** Acceleration phase duration from rest (seconds) */
  accelDurationSec?: number;
  /** Braking start time (seconds; undefined = never brake) */
  brakeStartSec?: number;
  /** Optional constant curvature (1/turnRadius, rad/m) */
  pathCurvature?: number;
  /** Optional terrain height sampler */
  terrainHeightFn?: (x: number, z: number) => number;
  /** Vehicle travel origin & heading yaw */
  origin?: [number, number, number];
  yaw?: number;
}

export interface WheeledVehicleDynamicsState {
  position: [number, number, number];
  yaw: number;
  speedMps: number;
  distanceTraveled: number;
  /** Guaranteed zero-slip wheel angle: `distanceTraveled / wheelRadius` */
  wheelAngleRad: number;
  /** Front axle steering angle derived from Ackermann curvature */
  steeringAngleRad: number;
  chassisPitch: number;
  chassisRoll: number;
  chassisHeaveY: number;
  /** Individual corner suspension compressions [FL, FR, RL, RR] (meters) */
  cornerCompression: [number, number, number, number];
  braking: boolean;
}

interface VehicleSimStep {
  dist: number;
  vel: number;
  heave: number;
  heaveVel: number;
  pitch: number;
  pitchVel: number;
  roll: number;
  rollVel: number;
}

/**
 * Deterministically integrates wheeled vehicle momentum, braking, steering,
 * exact zero-slip wheel rotation, and 4-corner terrain suspension.
 */
export function evaluateWheeledVehicleDynamics(
  input: WheeledVehicleDynamicsInput
): WheeledVehicleDynamicsState {
  const {
    timeSec,
    wheelRadius,
    wheelbaseM,
    trackWidthM,
    cruiseSpeedMps,
    accelDurationSec = 1.6,
    brakeStartSec,
    pathCurvature = 0,
    terrainHeightFn = () => 0,
    origin = [0, 0, 0],
    yaw = 0,
  } = input;

  const halfL = wheelbaseM * 0.5;
  const halfW = trackWidthM * 0.5;

  const sampleTerrain = (dist: number) => {
    const heading = yaw + dist * pathCurvature;
    const cx = origin[0] + Math.sin(yaw) * dist;
    const cz = origin[2] + Math.cos(yaw) * dist;
    const sinY = Math.sin(heading);
    const cosY = Math.cos(heading);
    const fl = terrainHeightFn(cx + sinY * halfL - cosY * halfW, cz + cosY * halfL + sinY * halfW);
    const fr = terrainHeightFn(cx + sinY * halfL + cosY * halfW, cz + cosY * halfL - sinY * halfW);
    const rl = terrainHeightFn(cx - sinY * halfL - cosY * halfW, cz - cosY * halfL + sinY * halfW);
    const rr = terrainHeightFn(cx - sinY * halfL + cosY * halfW, cz - cosY * halfL - sinY * halfW);
    const avg = (fl + fr + rl + rr) * 0.25;
    const pitch = Math.atan2(((rl + rr) * 0.5) - ((fl + fr) * 0.5), wheelbaseM);
    const roll = Math.atan2(((fl + rl) * 0.5) - ((fr + rr) * 0.5), trackWidthM);
    return { fl, fr, rl, rr, avg, pitch, roll, heading, cx, cz };
  };

  const t0Terrain = sampleTerrain(0);
  const init: VehicleSimStep = {
    dist: 0,
    vel: 0,
    heave: t0Terrain.avg,
    heaveVel: 0,
    pitch: t0Terrain.pitch,
    pitchVel: 0,
    roll: t0Terrain.roll,
    rollVel: 0,
  };

  const state = simulateDeterministic(
    Math.min(30, Math.max(0, timeSec)),
    init,
    (s, t, dt) => {
      const braking = brakeStartSec !== undefined && t >= brakeStartSec;
      const targetSpeed = braking
        ? 0
        : t < accelDurationSec
          ? cruiseSpeedMps * Math.min(1, (t / Math.max(0.1, accelDurationSec)))
          : cruiseSpeedMps;
      const maxAccel = braking ? 4.8 : cruiseSpeedMps / Math.max(0.35, accelDurationSec);
      const dv = targetSpeed - s.vel;
      const stepDv = Math.max(-maxAccel * dt, Math.min(maxAccel * dt, dv));
      const nextVel = Math.max(0, s.vel + stepDv);
      const nextDist = s.dist + nextVel * dt;

      const ter = sampleTerrain(nextDist);
      const h = stepClampedSpringDamper(s.heave, s.heaveVel, ter.avg, 65, 0.72, dt);
      const p = stepClampedSpringDamper(
        s.pitch,
        s.pitchVel,
        ter.pitch + (braking && nextVel > 0.1 ? 0.055 : 0),
        52,
        0.74,
        dt
      );
      const r = stepClampedSpringDamper(s.roll, s.rollVel, ter.roll, 52, 0.74, dt);
      return {
        dist: nextDist,
        vel: nextVel,
        heave: h.value,
        heaveVel: h.velocity,
        pitch: p.value,
        pitchVel: p.velocity,
        roll: r.value,
        rollVel: r.velocity,
      };
    },
    { dt: FIXED_PHYSICS_DT }
  );

  const terNow = sampleTerrain(state.dist);
  const wheelAngleRad = state.dist / Math.max(0.05, wheelRadius);
  const steeringAngleRad = Math.max(
    -0.55,
    Math.min(0.55, Math.atan(wheelbaseM * pathCurvature))
  );

  return {
    position: [terNow.cx, origin[1] + state.heave, terNow.cz],
    yaw: terNow.heading,
    speedMps: state.vel,
    distanceTraveled: state.dist,
    wheelAngleRad,
    steeringAngleRad,
    chassisPitch: state.pitch,
    chassisRoll: state.roll,
    chassisHeaveY: state.heave,
    cornerCompression: [
      Math.max(-0.12, Math.min(0.12, terNow.fl - state.heave)),
      Math.max(-0.12, Math.min(0.12, terNow.fr - state.heave)),
      Math.max(-0.12, Math.min(0.12, terNow.rl - state.heave)),
      Math.max(-0.12, Math.min(0.12, terNow.rr - state.heave)),
    ],
    braking: brakeStartSec !== undefined && timeSec >= brakeStartSec,
  };
}

export interface AnimalHitchResult {
  animalPosition: [number, number, number];
  animalYaw: number;
  wagonPosition: [number, number, number];
  wagonYaw: number;
  shaftPitch: number;
  shaftLength: number;
  wheelAngleRad: number;
  pullTension: number;
}

/**
 * Synchronizes a draft animal pulling a wheeled wagon/cart via a rigid shaft constraint
 * so hitch distance never stretches and the wagon tracks the animal's path naturally.
 */
export function evaluateAnimalHitchDynamics(
  animalPos: [number, number, number],
  animalYaw: number,
  distanceTraveled: number,
  wheelRadius: number,
  shaftLength = 1.95,
  pullingSpeedMps = 1.4,
  terrainHeightFn: (x: number, z: number) => number = () => 0
): AnimalHitchResult {
  const sinY = Math.sin(animalYaw);
  const cosY = Math.cos(animalYaw);
  const wagX = animalPos[0] - sinY * shaftLength;
  const wagZ = animalPos[2] - cosY * shaftLength;
  const wagY = terrainHeightFn(wagX, wagZ);
  const animalY = terrainHeightFn(animalPos[0], animalPos[2]);
  const shaftPitch = Math.atan2(animalY - wagY, shaftLength);
  return {
    animalPosition: [animalPos[0], animalY, animalPos[2]],
    animalYaw,
    wagonPosition: [wagX, wagY, wagZ],
    wagonYaw: animalYaw,
    shaftPitch,
    shaftLength,
    wheelAngleRad: distanceTraveled / Math.max(0.05, wheelRadius),
    pullTension: Math.max(0, Math.min(1, pullingSpeedMps / 3.2)),
  };
}

export interface SailingVesselDynamicsResult {
  position: [number, number, number];
  yaw: number;
  pitch: number;
  rollHeel: number;
  sailBillow: number;
  forwardSpeedMps: number;
}

/**
 * Computes wind-responsive sailing vessel thrust, heel roll, sail billow deformation,
 * and 4-point wave buoyancy pitch/roll inertia.
 */
export function evaluateSailingVesselDynamics(params: {
  origin: [number, number, number];
  headingYaw: number;
  timeSec: number;
  windDirXZ: [number, number];
  windSpeedMps: number;
  hullLengthM?: number;
  hullBeamM?: number;
  waveAmplitude?: number;
}): SailingVesselDynamicsResult {
  const {
    origin,
    headingYaw,
    timeSec,
    windDirXZ,
    windSpeedMps,
    hullLengthM = 8.5,
    hullBeamM = 2.6,
    waveAmplitude = 0.24,
  } = params;

  const wMag = Math.max(0.001, Math.hypot(windDirXZ[0], windDirXZ[1]));
  const wx = windDirXZ[0] / wMag;
  const wz = windDirXZ[1] / wMag;
  const fx = Math.sin(headingYaw);
  const fz = Math.cos(headingYaw);
  const rx = Math.cos(headingYaw);
  const rz = -Math.sin(headingYaw);

  const windAlign = Math.max(0.15, wx * fx + wz * fz * 0.65 + 0.35);
  const crossWind = wx * rx + wz * rz;
  const forwardSpeedMps = Math.min(7.5, windSpeedMps * 0.42 * windAlign);
  const dist = forwardSpeedMps * Math.max(0, timeSec);
  const cx = origin[0] + fx * dist;
  const cz = origin[2] + fz * dist;

  const waveSpec = { waveHeight: waveAmplitude };
  const bowY = getWaterWaveHeight(cx + fx * hullLengthM * 0.42, cz + fz * hullLengthM * 0.42, timeSec, waveSpec);
  const sternY = getWaterWaveHeight(cx - fx * hullLengthM * 0.42, cz - fz * hullLengthM * 0.42, timeSec, waveSpec);
  const portY = getWaterWaveHeight(cx - rx * hullBeamM * 0.45, cz - rz * hullBeamM * 0.45, timeSec, waveSpec);
  const stbdY = getWaterWaveHeight(cx + rx * hullBeamM * 0.45, cz + rz * hullBeamM * 0.45, timeSec, waveSpec);

  const avgY = (bowY + sternY + portY + stbdY) * 0.25;
  const wavePitch = Math.atan2(bowY - sternY, hullLengthM * 0.84);
  const waveRoll = Math.atan2(portY - stbdY, hullBeamM * 0.9);
  const windHeel = crossWind * Math.min(0.24, windSpeedMps * 0.018);

  return {
    position: [cx, origin[1] + avgY, cz],
    yaw: headingYaw,
    pitch: wavePitch,
    rollHeel: waveRoll + windHeel,
    sailBillow: Math.min(1, 0.2 + (windSpeedMps / 12) * windAlign),
    forwardSpeedMps,
  };
}

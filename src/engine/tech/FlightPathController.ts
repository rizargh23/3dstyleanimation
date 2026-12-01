import * as THREE from 'three';
import type { FlightPathSpec } from '../../schema/tech';
import { applyEasing, clamp } from '../core/prng';
import { evalScalarTrack } from '../hard-surface/HardSurfacePrimitives';

export interface FlightPathSample {
  position: [number, number, number];
  /** Euler [pitch, yaw, roll] in radians oriented for `-Z` forward aircraft convention */
  rotation: [number, number, number];
  /** Unit forward tangent vector */
  forward: [number, number, number];
  /** Unit right vector */
  right: [number, number, number];
  /** Computed roll/bank angle in radians */
  bankAngle: number;
}

/**
 * Pure deterministic 3D Spline FlightPathController (v3.2).
 * Evaluates a Catmull-Rom 3D spline at `progress` (0..1), automatically computing:
 * - world position (with optional wingman `formationOffset` in local right/up/back frame)
 * - exact yaw & pitch tangent alignment for `-Z` forward aircraft models
 * - automatic turn-rate banking roll (`bankMultiplier`) + maneuver overlays (`takeoff`, `landing`, `dogfight`)
 */
export function evaluateFlightPath(
  spec: FlightPathSpec,
  progress: number,
  timeSec = 0
): FlightPathSample {
  const clamped = clamp(progress, 0, 1);
  const eased = applyEasing(clamped, spec.easing ?? 'linear');

  const pts = spec.waypoints.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  if (pts.length < 2) {
    const p0 = pts[0] ?? new THREE.Vector3();
    return {
      position: [p0.x, p0.y, p0.z],
      rotation: [0, 0, 0],
      forward: [0, 0, -1],
      right: [1, 0, 0],
      bankAngle: 0,
    };
  }

  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', spec.tension ?? 0.5);
  const pos = curve.getPoint(eased);
  const tan = curve.getTangent(eased).normalize();

  // Sample slightly behind & ahead to compute deterministic lateral curvature -> automatic banking roll
  const dt = 0.035;
  const tPrev = clamp(eased - dt, 0, 1);
  const tNext = clamp(eased + dt, 0, 1);
  const tanPrev = curve.getTangent(tPrev).normalize();
  const tanNext = curve.getTangent(tNext).normalize();

  const worldUp = new THREE.Vector3(0, 1, 0);
  const rightVec = new THREE.Vector3().crossVectors(tan, worldUp);
  if (rightVec.lengthSq() < 0.0001) {
    rightVec.set(1, 0, 0);
  } else {
    rightVec.normalize();
  }
  const upVec = new THREE.Vector3().crossVectors(rightVec, tan).normalize();

  // Signed turn curvature projected onto local right vector
  const deltaTan = new THREE.Vector3().subVectors(tanNext, tanPrev);
  const lateralTurn = deltaTan.dot(rightVec);
  const bankMult = spec.bankMultiplier ?? 1.0;
  let bankAngle = clamp(-lateralTurn * 2.8 * bankMult, -0.95, 0.95);

  if (spec.bankAngle !== undefined) {
    bankAngle += evalScalarTrack(spec.bankAngle, clamped, 0);
  }

  // Maneuver overlays (100% deterministic)
  let pitchOffset = 0;
  if (spec.maneuver === 'takeoff') {
    pitchOffset = 0.18 * applyEasing(clamped, 'ease-out');
  } else if (spec.maneuver === 'landing') {
    pitchOffset = 0.08 * (1 - clamped);
  } else if (spec.maneuver === 'dogfight') {
    bankAngle += Math.sin(timeSec * 1.9) * 0.48;
    pitchOffset += Math.cos(timeSec * 1.4) * 0.12;
  }

  // Apply formation wingman offset `[right, up, back]` relative to leader tangent frame
  if (spec.formationOffset) {
    const [offRight, offUp, offBack] = spec.formationOffset;
    pos.addScaledVector(rightVec, offRight);
    pos.addScaledVector(upVec, offUp);
    pos.addScaledVector(tan, -offBack);
  }

  // Convert forward tangent to Euler [pitch, yaw, roll] for `-Z` forward aircraft convention
  const yaw = Math.atan2(-tan.x, -tan.z);
  const horizLen = Math.hypot(tan.x, tan.z) || 0.0001;
  const pitch = Math.atan2(tan.y, horizLen) + pitchOffset;

  return {
    position: [pos.x, pos.y, pos.z],
    rotation: [pitch, yaw, bankAngle],
    forward: [tan.x, tan.y, tan.z],
    right: [rightVec.x, rightVec.y, rightVec.z],
    bankAngle,
  };
}

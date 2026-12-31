import * as THREE from 'three';
import {
  resolveBallisticTrajectoryWithBounce,
  resolveHandObjectSurfaceContact,
} from '../physics/collisions';
import type { Vec3Tuple } from '../physics/deterministicKernel';
import type { HandGripPose } from '../rigging/skinning';

/**
 * Engine3D V5.0 — Physical Object Interaction System.
 * Coordinates hand IK targets, surface contacts, attachments, hinges, and ballistic throws.
 */

export type ObjectInteractionMode =
  | 'pickup'
  | 'hold'
  | 'place'
  | 'carry'
  | 'push'
  | 'pull'
  | 'open-door'
  | 'close-door'
  | 'lift'
  | 'throw'
  | 'catch';

export interface ObjectInteractionSpec {
  mode: ObjectInteractionMode;
  startSec: number;
  endSec: number;
  /** Object resting start position (world meters) */
  objectStartPos: Vec3Tuple;
  /** Object destination position for pickup/place/carry/lift/push/pull */
  objectEndPos?: Vec3Tuple;
  /** Optional carry/hold offset relative to active hand/torso midpoint */
  handOffset?: Vec3Tuple;
  /** Approximate object AABB half extents for non-penetrating hand contact */
  objectHalfExtents?: Vec3Tuple;
  /** Hinge pivot for `open-door` / `close-door` */
  hingePivot?: Vec3Tuple;
  /** Hinge sweep angle in radians */
  hingeAngleRad?: number;
  /** Initial velocity for `throw` / `catch` */
  throwVelocity?: Vec3Tuple;
  /** Optional terrain sampler for bouncing thrown props */
  groundYFn?: (x: number, z: number) => number;
  /** Which hand(s) engage the object */
  hands?: 'left' | 'right' | 'both';
}

export interface ObjectInteractionResult {
  objectPosition: Vec3Tuple;
  objectQuaternion: THREE.Quaternion;
  leftHandTarget?: Vec3Tuple;
  rightHandTarget?: Vec3Tuple;
  handGrip: HandGripPose;
  /** Forward lean pitch angle driven by load/effort (radians) */
  bodyLeanPitch: number;
  /** True while hand maintains physical grip/contact with object */
  attachedToHand: boolean;
  /** Normalized interaction phase (0..1) */
  progress: number;
}

function smooth01(u: number): number {
  const t = Math.max(0, Math.min(1, u));
  return t * t * (3 - 2 * t);
}

function lerp3(a: Vec3Tuple, b: Vec3Tuple, t: number): Vec3Tuple {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/**
 * Evaluates a deterministic physical interaction between character hand(s) and a prop/object.
 */
export function evaluateObjectInteraction(
  spec: ObjectInteractionSpec,
  timeSec: number
): ObjectInteractionResult {
  const dur = Math.max(0.01, spec.endSec - spec.startSec);
  const p = Math.max(0, Math.min(1, (timeSec - spec.startSec) / dur));
  const half = spec.objectHalfExtents ?? [0.09, 0.09, 0.09];
  const hands = spec.hands ?? 'right';
  const objEnd = spec.objectEndPos ?? [
    spec.objectStartPos[0],
    spec.objectStartPos[1] + 0.35,
    spec.objectStartPos[2] + 0.15,
  ];

  let objectPosition: Vec3Tuple = [...spec.objectStartPos];
  let objectQuaternion = new THREE.Quaternion();
  let attachedToHand = false;
  let handGrip: HandGripPose = 'open';
  let bodyLeanPitch = 0;
  let leftHandTarget: Vec3Tuple | undefined;
  let rightHandTarget: Vec3Tuple | undefined;

  const setHandTargetsAround = (center: Vec3Tuple, sideSpread = half[0] + 0.025) => {
    const rawL: Vec3Tuple = [center[0] - sideSpread, center[1], center[2]];
    const rawR: Vec3Tuple = [center[0] + sideSpread, center[1], center[2]];
    if (hands === 'left' || hands === 'both') {
      leftHandTarget = resolveHandObjectSurfaceContact(rawL, center, half, 0.022).position;
    }
    if (hands === 'right' || hands === 'both') {
      rightHandTarget = resolveHandObjectSurfaceContact(
        hands === 'right' ? [center[0] + half[0] * 0.65, center[1], center[2]] : rawR,
        center,
        half,
        0.022
      ).position;
    }
  };

  switch (spec.mode) {
    case 'pickup': {
      if (p < 0.38) {
        // Reach toward object with forward anticipation lean
        const r = smooth01(p / 0.38);
        handGrip = r > 0.8 ? 'power' : 'open';
        bodyLeanPitch = 0.28 * r;
        objectPosition = [...spec.objectStartPos];
        setHandTargetsAround(spec.objectStartPos);
      } else {
        // Lift cleanly along curved arc to target carry height
        const l = smooth01((p - 0.38) / 0.62);
        const arcY = Math.sin(l * Math.PI) * 0.08;
        const pos = lerp3(spec.objectStartPos, objEnd, l);
        objectPosition = [pos[0], pos[1] + arcY, pos[2]];
        attachedToHand = true;
        handGrip = 'power';
        bodyLeanPitch = 0.28 * (1 - l);
        setHandTargetsAround(objectPosition);
      }
      break;
    }

    case 'place': {
      if (p < 0.65) {
        const l = smooth01(p / 0.65);
        objectPosition = lerp3(spec.objectStartPos, objEnd, l);
        attachedToHand = true;
        handGrip = 'power';
        bodyLeanPitch = 0.24 * l;
        setHandTargetsAround(objectPosition);
      } else {
        const rel = smooth01((p - 0.65) / 0.35);
        objectPosition = [...objEnd];
        attachedToHand = false;
        handGrip = 'open';
        bodyLeanPitch = 0.24 * (1 - rel);
        setHandTargetsAround([objEnd[0], objEnd[1] + rel * 0.14, objEnd[2] - rel * 0.12]);
      }
      break;
    }

    case 'hold':
    case 'carry': {
      const sway = Math.sin(timeSec * 3.1) * 0.012;
      objectPosition = [
        lerp3(spec.objectStartPos, objEnd, smooth01(p))[0],
        lerp3(spec.objectStartPos, objEnd, smooth01(p))[1] + sway,
        lerp3(spec.objectStartPos, objEnd, smooth01(p))[2],
      ];
      attachedToHand = true;
      handGrip = 'power';
      bodyLeanPitch = spec.mode === 'carry' ? 0.08 : 0.02;
      setHandTargetsAround(objectPosition);
      break;
    }

    case 'lift': {
      const l = smooth01(p);
      objectPosition = lerp3(spec.objectStartPos, objEnd, l);
      attachedToHand = true;
      handGrip = 'power';
      bodyLeanPitch = Math.sin(p * Math.PI) * 0.32;
      setHandTargetsAround(objectPosition);
      break;
    }

    case 'push':
    case 'pull': {
      const l = smooth01(p);
      objectPosition = lerp3(spec.objectStartPos, objEnd, l);
      attachedToHand = true;
      handGrip = spec.mode === 'push' ? 'palm-push' : 'power';
      bodyLeanPitch = spec.mode === 'push' ? 0.32 * Math.sin(p * Math.PI) : -0.22 * Math.sin(p * Math.PI);
      setHandTargetsAround(objectPosition);
      break;
    }

    case 'open-door':
    case 'close-door': {
      const pivot = spec.hingePivot ?? [spec.objectStartPos[0] - half[0], spec.objectStartPos[1], spec.objectStartPos[2]];
      const sweep = spec.hingeAngleRad ?? Math.PI * 0.52;
      const angle = spec.mode === 'open-door' ? sweep * smooth01(p) : sweep * (1 - smooth01(p));
      const rx = spec.objectStartPos[0] - pivot[0];
      const rz = spec.objectStartPos[2] - pivot[2];
      const ca = Math.cos(angle);
      const sa = Math.sin(angle);
      objectPosition = [pivot[0] + rx * ca + rz * sa, spec.objectStartPos[1], pivot[2] - rx * sa + rz * ca];
      objectQuaternion = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, angle, 0));
      attachedToHand = true;
      handGrip = 'power';
      bodyLeanPitch = spec.mode === 'open-door' ? 0.14 : -0.1;
      setHandTargetsAround(objectPosition, half[0] * 0.45);
      break;
    }

    case 'throw': {
      const releaseP = 0.42;
      if (p < releaseP) {
        // Wind-up back then forward acceleration
        const w = p / releaseP;
        const backOff = w < 0.55 ? -Math.sin((w / 0.55) * Math.PI * 0.5) * 0.32 : -0.32 + ((w - 0.55) / 0.45) * 0.65;
        objectPosition = [
          spec.objectStartPos[0],
          spec.objectStartPos[1] + w * 0.18,
          spec.objectStartPos[2] + backOff,
        ];
        attachedToHand = true;
        handGrip = 'power';
        bodyLeanPitch = w < 0.55 ? -0.14 : 0.24;
        setHandTargetsAround(objectPosition);
      } else {
        const flightTime = (p - releaseP) * dur;
        const releaseOrigin: Vec3Tuple = [spec.objectStartPos[0], spec.objectStartPos[1] + 0.18, spec.objectStartPos[2] + 0.33];
        const vel = spec.throwVelocity ?? [0, 3.2, 5.2];
        const ballistic = resolveBallisticTrajectoryWithBounce(
          releaseOrigin,
          vel,
          flightTime,
          spec.groundYFn,
          0.32,
          half[1]
        );
        objectPosition = ballistic.position;
        attachedToHand = false;
        handGrip = 'open';
        bodyLeanPitch = Math.max(0, 0.24 * (1 - (p - releaseP) * 2));
        setHandTargetsAround(releaseOrigin);
      }
      break;
    }

    case 'catch': {
      const catchP = 0.55;
      if (p < catchP) {
        const f = p / catchP;
        objectPosition = lerp3(spec.objectStartPos, objEnd, f);
        attachedToHand = false;
        handGrip = 'open';
        setHandTargetsAround(objEnd);
      } else {
        // Soft recoil absorb toward torso
        const absorb = Math.sin(((p - catchP) / (1 - catchP)) * Math.PI) * 0.14;
        objectPosition = [objEnd[0], objEnd[1] - absorb * 0.3, objEnd[2] - absorb];
        attachedToHand = true;
        handGrip = 'power';
        bodyLeanPitch = -0.12 * absorb * 5;
        setHandTargetsAround(objectPosition);
      }
      break;
    }
  }

  return {
    objectPosition,
    objectQuaternion,
    leftHandTarget,
    rightHandTarget,
    handGrip,
    bodyLeanPitch,
    attachedToHand,
    progress: p,
  };
}

import { resolveCharacterProximity } from '../physics/collisions';
import type { Vec3Tuple } from '../physics/deterministicKernel';
import type { HandGripPose } from '../rigging/skinning';

/**
 * Engine3D V5.0 — Multi-Character Physical Interaction Coordinator.
 * Prevents body intersections and aligns hand IK targets accurately across actors.
 */

export type CharacterInteractionMode =
  | 'handshake'
  | 'gesture'
  | 'point'
  | 'touch-shoulder'
  | 'help-stand'
  | 'carry-character'
  | 'pass-object'
  | 'group-interact';

export interface CharacterInteractionSpec {
  mode: CharacterInteractionMode;
  startSec: number;
  endSec: number;
  actorAPos: Vec3Tuple;
  actorBPos: Vec3Tuple;
  /** Optional world point for `point` mode */
  pointTarget?: Vec3Tuple;
  /** Minimum torso separation enforced to prevent clipping */
  minSeparation?: number;
}

export interface CharacterInteractionResult {
  actorAPos: Vec3Tuple;
  actorBPos: Vec3Tuple;
  actorARightHandTarget?: Vec3Tuple;
  actorBRightHandTarget?: Vec3Tuple;
  actorALeftHandTarget?: Vec3Tuple;
  actorBLeftHandTarget?: Vec3Tuple;
  actorAGrip: HandGripPose;
  actorBGrip: HandGripPose;
  /** World-space position of any passed object (`pass-object`) */
  sharedObjectPos?: Vec3Tuple;
  /** True once ownership transfers from Actor A to Actor B */
  objectHeldByB: boolean;
  separationDistance: number;
  progress: number;
}

function smooth01(u: number): number {
  const t = Math.max(0, Math.min(1, u));
  return t * t * (3 - 2 * t);
}

/**
 * Computes synchronized non-penetrating positions and hand IK targets for two interacting characters.
 */
export function evaluateCharacterInteraction(
  spec: CharacterInteractionSpec,
  timeSec: number
): CharacterInteractionResult {
  const dur = Math.max(0.01, spec.endSec - spec.startSec);
  const p = Math.max(0, Math.min(1, (timeSec - spec.startSec) / dur));
  const minSep = spec.minSeparation ?? (spec.mode === 'handshake' || spec.mode === 'pass-object' ? 0.86 : 0.68);
  const prox = resolveCharacterProximity(spec.actorAPos, spec.actorBPos, minSep);
  const midX = (prox.posA[0] + prox.posB[0]) * 0.5;
  const midY = (prox.posA[1] + prox.posB[1]) * 0.5;
  const midZ = (prox.posA[2] + prox.posB[2]) * 0.5;

  let actorARightHandTarget: Vec3Tuple | undefined;
  let actorBRightHandTarget: Vec3Tuple | undefined;
  let actorALeftHandTarget: Vec3Tuple | undefined;
  let actorBLeftHandTarget: Vec3Tuple | undefined;
  let actorAGrip: HandGripPose = 'relaxed';
  let actorBGrip: HandGripPose = 'relaxed';
  let sharedObjectPos: Vec3Tuple | undefined;
  let objectHeldByB = false;

  switch (spec.mode) {
    case 'handshake': {
      const engage = Math.sin(p * Math.PI);
      const pump = p > 0.2 && p < 0.8 ? Math.sin((p - 0.2) * Math.PI * 6) * 0.045 : 0;
      const clasp: Vec3Tuple = [midX, midY + 1.04 + pump, midZ];
      actorARightHandTarget = [
        prox.posA[0] + (clasp[0] - prox.posA[0]) * engage,
        midY + 0.94 + (clasp[1] - (midY + 0.94)) * engage,
        prox.posA[2] + (clasp[2] - prox.posA[2]) * engage,
      ];
      actorBRightHandTarget = [
        prox.posB[0] + (clasp[0] - prox.posB[0]) * engage,
        midY + 0.94 + (clasp[1] - (midY + 0.94)) * engage,
        prox.posB[2] + (clasp[2] - prox.posB[2]) * engage,
      ];
      actorAGrip = engage > 0.5 ? 'power' : 'open';
      actorBGrip = engage > 0.5 ? 'power' : 'open';
      break;
    }

    case 'pass-object': {
      const transferP = 0.52;
      const meet: Vec3Tuple = [midX, midY + 1.12, midZ];
      if (p < transferP) {
        const w = smooth01(p / transferP);
        sharedObjectPos = [
          prox.posA[0] + (meet[0] - prox.posA[0]) * (0.28 + 0.72 * w),
          midY + 1.02 + 0.1 * w,
          prox.posA[2] + (meet[2] - prox.posA[2]) * (0.28 + 0.72 * w),
        ];
        actorARightHandTarget = [...sharedObjectPos];
        actorBLeftHandTarget = [
          prox.posB[0] + (meet[0] - prox.posB[0]) * w,
          midY + 0.96 + 0.16 * w,
          prox.posB[2] + (meet[2] - prox.posB[2]) * w,
        ];
        actorAGrip = 'pinch';
        actorBGrip = w > 0.75 ? 'pinch' : 'open';
        objectHeldByB = false;
      } else {
        const w = smooth01((p - transferP) / (1 - transferP));
        sharedObjectPos = [
          meet[0] + (prox.posB[0] - meet[0]) * w * 0.65,
          midY + 1.12 - 0.12 * w,
          meet[2] + (prox.posB[2] - meet[2]) * w * 0.65,
        ];
        actorBLeftHandTarget = [...sharedObjectPos];
        actorARightHandTarget = [
          meet[0] + (prox.posA[0] - meet[0]) * w * 0.48,
          midY + 1.04 - 0.12 * w,
          meet[2] + (prox.posA[2] - meet[2]) * w * 0.48,
        ];
        actorAGrip = 'open';
        actorBGrip = 'pinch';
        objectHeldByB = true;
      }
      break;
    }

    case 'touch-shoulder': {
      const e = Math.sin(p * Math.PI);
      const target: Vec3Tuple = [prox.posB[0] - 0.16, prox.posB[1] + 1.38, prox.posB[2] + 0.02];
      actorARightHandTarget = [
        prox.posA[0] + (target[0] - prox.posA[0]) * e,
        prox.posA[1] + 0.95 + (target[1] - (prox.posA[1] + 0.95)) * e,
        prox.posA[2] + (target[2] - prox.posA[2]) * e,
      ];
      actorAGrip = 'open';
      break;
    }

    case 'help-stand': {
      const lift = smooth01(p);
      const handPt: Vec3Tuple = [midX, midY + 0.72 + lift * 0.45, midZ];
      actorARightHandTarget = [...handPt];
      actorBLeftHandTarget = [...handPt];
      actorAGrip = 'power';
      actorBGrip = 'power';
      break;
    }

    case 'point': {
      const pt = spec.pointTarget ?? [prox.posA[0] + 1.2, prox.posA[1] + 1.45, prox.posA[2] + 1.5];
      actorARightHandTarget = pt;
      actorAGrip = 'point';
      break;
    }

    case 'carry-character': {
      actorALeftHandTarget = [prox.posA[0] - 0.25, prox.posA[1] + 1.1, prox.posA[2] + 0.18];
      actorARightHandTarget = [prox.posA[0] + 0.25, prox.posA[1] + 1.1, prox.posA[2] + 0.18];
      actorAGrip = 'power';
      break;
    }

    case 'gesture':
    case 'group-interact': {
      const wave = Math.sin(timeSec * 2.6);
      actorARightHandTarget = [prox.posA[0] + 0.22, prox.posA[1] + 1.22 + wave * 0.07, prox.posA[2] + 0.34];
      actorBLeftHandTarget = [prox.posB[0] - 0.2, prox.posB[1] + 1.16 - wave * 0.06, prox.posB[2] + 0.32];
      actorAGrip = 'open';
      actorBGrip = 'relaxed';
      break;
    }
  }

  return {
    actorAPos: prox.posA,
    actorBPos: prox.posB,
    actorARightHandTarget,
    actorBRightHandTarget,
    actorALeftHandTarget,
    actorBLeftHandTarget,
    actorAGrip,
    actorBGrip,
    sharedObjectPos,
    objectHeldByB,
    separationDistance: prox.distance,
    progress: p,
  };
}

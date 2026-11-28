import type { CharacterActionType } from '../../schema/rig';
import { clamp, lerp, smoothstep } from './prng';

export interface CharacterPose {
  rootOffsetY: number;
  torsoPitch: number;
  torsoYaw: number;
  headPitch: number;
  headYaw: number;
  headRoll: number;
  leftShoulder: [number, number, number];
  leftElbow: number;
  rightShoulder: [number, number, number];
  rightElbow: number;
  leftHip: number;
  leftHipZ: number;
  leftKnee: number;
  rightHip: number;
  rightHipZ: number;
  rightKnee: number;
  cloakSway: number;
  cloakLowerSway: number;
}

/**
 * Reusable deterministic Animation Primitives library v2 for Before the Dawn 3D CharacterRig.
 * Strictly driven by elapsed timeSec (from Remotion useCurrentFrame() / fps). Zero side effects.
 */
export function computeCharacterPose(
  action: CharacterActionType,
  timeSec: number,
  phaseOffset = 0
): CharacterPose {
  const t = timeSec + phaseOffset;

  const base: CharacterPose = {
    rootOffsetY: 0,
    torsoPitch: 0,
    torsoYaw: 0,
    headPitch: 0,
    headYaw: 0,
    headRoll: 0,
    leftShoulder: [0, 0, 0.14],
    leftElbow: -0.18,
    rightShoulder: [0, 0, -0.14],
    rightElbow: -0.18,
    leftHip: 0,
    leftHipZ: 0,
    leftKnee: 0,
    rightHip: 0,
    rightHipZ: 0,
    rightKnee: 0,
    cloakSway: Math.sin(t * 2.1) * 0.04,
    cloakLowerSway: Math.sin(t * 2.1 - 0.65) * 0.06,
  };

  switch (action) {
    case 'idle': {
      const breath = Math.sin(t * 2.2);
      return {
        ...base,
        rootOffsetY: breath * 0.014,
        torsoPitch: 0.02 + breath * 0.015,
        headYaw: Math.sin(t * 0.85) * 0.15,
        headPitch: Math.sin(t * 1.1) * 0.04,
        leftShoulder: [0.05 + breath * 0.03, 0, 0.16],
        rightShoulder: [0.05 - breath * 0.03, 0, -0.16],
        leftElbow: -0.22,
        rightElbow: -0.22,
      };
    }

    case 'walk': {
      const freq = 5.4;
      const stride = Math.sin(t * freq);
      const liftL = Math.max(0, Math.cos(t * freq));
      const liftR = Math.max(0, -Math.cos(t * freq));
      return {
        ...base,
        rootOffsetY: Math.abs(Math.sin(t * freq)) * 0.052,
        torsoPitch: 0.08,
        torsoYaw: stride * 0.11,
        headYaw: -stride * 0.05 + Math.sin(t * 1.1) * 0.07,
        headPitch: 0.02,
        leftHip: stride * 0.52,
        leftKnee: liftL * 0.58,
        rightHip: -stride * 0.52,
        rightKnee: liftR * 0.58,
        leftShoulder: [-stride * 0.44, 0, 0.15],
        leftElbow: -0.35 - Math.max(0, stride) * 0.25,
        rightShoulder: [stride * 0.44, 0, -0.15],
        rightElbow: -0.35 - Math.max(0, -stride) * 0.25,
        cloakSway: 0.14 + Math.sin(t * freq * 2) * 0.06,
        cloakLowerSway: 0.18 + Math.sin(t * freq * 2 - 0.7) * 0.09,
      };
    }

    case 'run': {
      const freq = 9.2;
      const stride = Math.sin(t * freq);
      const liftL = Math.max(0, Math.cos(t * freq));
      const liftR = Math.max(0, -Math.cos(t * freq));
      return {
        ...base,
        rootOffsetY: Math.abs(Math.sin(t * freq)) * 0.09,
        torsoPitch: 0.24,
        torsoYaw: stride * 0.18,
        headPitch: -0.08,
        leftHip: stride * 0.85,
        leftKnee: liftL * 1.05,
        rightHip: -stride * 0.85,
        rightKnee: liftR * 1.05,
        leftShoulder: [-stride * 0.82, 0, 0.2],
        leftElbow: -1.05,
        rightShoulder: [stride * 0.82, 0, -0.2],
        rightElbow: -1.05,
        cloakSway: 0.34 + Math.sin(t * freq) * 0.12,
        cloakLowerSway: 0.42 + Math.sin(t * freq - 0.8) * 0.16,
      };
    }

    case 'formationMarch': {
      const freq = 4.8;
      const stride = Math.sin(t * freq);
      const liftL = Math.max(0, Math.cos(t * freq));
      const liftR = Math.max(0, -Math.cos(t * freq));
      return {
        ...base,
        rootOffsetY: Math.abs(Math.sin(t * freq)) * 0.045,
        torsoPitch: 0.06,
        torsoYaw: stride * 0.06,
        leftHip: stride * 0.44,
        leftKnee: liftL * 0.46,
        rightHip: -stride * 0.44,
        rightKnee: liftR * 0.46,
        // Left holds shield steady forward-left; right holds upright spear clear of body
        leftShoulder: [-0.45, 0.22, 0.22],
        leftElbow: -0.65,
        rightShoulder: [-0.52 + stride * 0.08, -0.06, -0.2],
        rightElbow: -0.74,
        cloakSway: 0.16 + Math.sin(t * freq) * 0.05,
        cloakLowerSway: 0.22 + Math.sin(t * freq - 0.6) * 0.08,
      };
    }

    case 'inspectProp': {
      const check = Math.sin(t * 2.3);
      const nod = Math.sin(t * 1.7);
      return {
        ...base,
        rootOffsetY: Math.sin(t * 2.0) * 0.012,
        torsoPitch: 0.12,
        torsoYaw: check * 0.14,
        headPitch: 0.24 + nod * 0.06,
        headYaw: check * 0.18,
        leftShoulder: [-0.72 + check * 0.1, 0.32, 0.18],
        leftElbow: -0.92,
        rightShoulder: [-0.84 - check * 0.14, -0.18, -0.2],
        rightElbow: -0.78,
        leftHip: 0.08,
        rightHip: -0.1,
        leftKnee: 0.08,
        rightKnee: 0.1,
      };
    }

    case 'assistCarry': {
      const cycle = Math.sin(t * 2.6);
      const heave = Math.max(0, cycle);
      return {
        ...base,
        rootOffsetY: -0.05 + heave * 0.07,
        torsoPitch: 0.26 - heave * 0.18,
        torsoYaw: Math.sin(t * 1.3) * 0.12,
        headPitch: 0.12 - heave * 0.2,
        headYaw: Math.sin(t * 1.4) * 0.18,
        leftShoulder: [-0.78 - heave * 0.54, 0.22, 0.2],
        leftElbow: -0.72 + heave * 0.22,
        rightShoulder: [-0.82 - heave * 0.52, -0.22, -0.2],
        rightElbow: -0.72 + heave * 0.22,
        leftHip: -0.22 + heave * 0.16,
        leftKnee: 0.34 - heave * 0.22,
        rightHip: -0.16 + heave * 0.12,
        rightKnee: 0.28 - heave * 0.18,
      };
    }

    case 'twoWayTalk': {
      const cadence = Math.sin(t * 3.1);
      const emphasis = Math.max(0, Math.sin(t * 1.6));
      return {
        ...base,
        rootOffsetY: Math.sin(t * 2.1) * 0.012,
        torsoPitch: 0.04 + emphasis * 0.05,
        torsoYaw: Math.sin(t * 1.2) * 0.12,
        headPitch: Math.sin(t * 2.4) * 0.08,
        headYaw: Math.sin(t * 1.1) * 0.16,
        headRoll: Math.sin(t * 1.5) * 0.05,
        // Keep right arm angled slightly outward so held swords/scrolls stay clear of face
        rightShoulder: [-0.46 - emphasis * 0.3, 0.12 + cadence * 0.12, -0.34],
        rightElbow: -0.68 + cadence * 0.18,
        leftShoulder: [-0.28 - emphasis * 0.16, 0.16, 0.2],
        leftElbow: -0.58 + cadence * 0.1,
      };
    }

    case 'gesture': {
      const wave = Math.sin(t * 2.8);
      return {
        ...base,
        torsoPitch: 0.06,
        torsoYaw: -0.12 + wave * 0.08,
        headYaw: 0.1 + wave * 0.1,
        rightShoulder: [-0.78 + wave * 0.2, 0.14, -0.34],
        rightElbow: -0.58 + wave * 0.18,
        leftShoulder: [-0.25, 0.1, 0.18],
        leftElbow: -0.45,
      };
    }

    case 'point': {
      const hold = Math.sin(t * 2.0) * 0.06;
      return {
        ...base,
        torsoPitch: 0.08,
        torsoYaw: -0.18,
        headYaw: -0.12,
        headPitch: -0.05,
        // Outward shoulder roll (-0.3) ensures held sword/pointing arm clears the head & bicorne hat
        rightShoulder: [-1.18 + hold, 0.16, -0.32],
        rightElbow: -0.14,
        leftShoulder: [-0.22, 0.14, 0.2],
        leftElbow: -0.5,
      };
    }

    case 'turn': {
      const s = Math.sin(t * 1.5);
      return {
        ...base,
        torsoYaw: s * 0.45,
        headYaw: s * 0.65,
        leftShoulder: [0.1, 0, 0.18],
        rightShoulder: [-0.15, 0, -0.18],
        leftElbow: -0.3,
        rightElbow: -0.35,
      };
    }

    case 'lookAt': {
      return {
        ...base,
        torsoYaw: 0.18,
        headYaw: 0.35 + Math.sin(t * 1.4) * 0.08,
        headPitch: -0.04,
        leftShoulder: [-0.15, 0, 0.18],
        rightShoulder: [-0.25, 0, -0.18],
        leftElbow: -0.35,
        rightElbow: -0.42,
      };
    }

    case 'react': {
      const alert = Math.min(1, Math.max(0, t * 1.8));
      return {
        ...base,
        rootOffsetY: -alert * 0.03,
        torsoPitch: -0.08 * alert,
        torsoYaw: 0.22 * alert,
        headYaw: 0.42 * alert,
        leftShoulder: [-0.45 * alert, 0.15, 0.26],
        leftElbow: -0.75 * alert,
        rightShoulder: [-0.52 * alert, 0.1, -0.3],
        rightElbow: -0.78 * alert,
      };
    }

    case 'rideMount': {
      // Seated cleanly astride trotting horse/camel with hip abduction (no barrel clipping!)
      const bounce = Math.sin(t * 6.2);
      return {
        ...base,
        rootOffsetY: bounce * 0.035,
        torsoPitch: 0.1 + bounce * 0.025,
        torsoYaw: Math.sin(t * 1.2) * 0.07,
        headYaw: Math.sin(t * 0.9) * 0.15,
        headPitch: -0.02,
        // Straddling thighs angled outward via leftHipZ / rightHipZ so boots rest outside saddle
        leftHip: -0.78,
        leftHipZ: -0.44,
        leftKnee: 0.72,
        rightHip: -0.78,
        rightHipZ: 0.44,
        rightKnee: 0.72,
        // Left hand holds reins, right hand holds spear/sword clear of neck
        leftShoulder: [-0.68, 0.18, 0.22],
        leftElbow: -0.62,
        rightShoulder: [-0.56 + bounce * 0.05, 0.12, -0.3],
        rightElbow: -0.68,
        cloakSway: 0.16 + Math.sin(t * 6.2) * 0.06,
        cloakLowerSway: 0.12 + Math.sin(t * 6.2 - 0.75) * 0.08,
      };
    }

    default:
      return base;
  }
}

/**
 * Smoothly blends two CharacterPoses (weight 0 = poseA, weight 1 = poseB).
 * Enables organic transitions such as idle -> react -> point without snapping.
 */
export function blendPoses(
  poseA: CharacterPose,
  poseB: CharacterPose,
  weight: number
): CharacterPose {
  const w = smoothstep(weight);
  return {
    rootOffsetY: lerp(poseA.rootOffsetY, poseB.rootOffsetY, w),
    torsoPitch: lerp(poseA.torsoPitch, poseB.torsoPitch, w),
    torsoYaw: lerp(poseA.torsoYaw, poseB.torsoYaw, w),
    headPitch: lerp(poseA.headPitch, poseB.headPitch, w),
    headYaw: lerp(poseA.headYaw, poseB.headYaw, w),
    headRoll: lerp(poseA.headRoll, poseB.headRoll, w),
    leftShoulder: [
      lerp(poseA.leftShoulder[0], poseB.leftShoulder[0], w),
      lerp(poseA.leftShoulder[1], poseB.leftShoulder[1], w),
      lerp(poseA.leftShoulder[2], poseB.leftShoulder[2], w),
    ],
    leftElbow: lerp(poseA.leftElbow, poseB.leftElbow, w),
    rightShoulder: [
      lerp(poseA.rightShoulder[0], poseB.rightShoulder[0], w),
      lerp(poseA.rightShoulder[1], poseB.rightShoulder[1], w),
      lerp(poseA.rightShoulder[2], poseB.rightShoulder[2], w),
    ],
    rightElbow: lerp(poseA.rightElbow, poseB.rightElbow, w),
    leftHip: lerp(poseA.leftHip, poseB.leftHip, w),
    leftHipZ: lerp(poseA.leftHipZ, poseB.leftHipZ, w),
    leftKnee: lerp(poseA.leftKnee, poseB.leftKnee, w),
    rightHip: lerp(poseA.rightHip, poseB.rightHip, w),
    rightHipZ: lerp(poseA.rightHipZ, poseB.rightHipZ, w),
    rightKnee: lerp(poseA.rightKnee, poseB.rightKnee, w),
    cloakSway: lerp(poseA.cloakSway, poseB.cloakSway, w),
    cloakLowerSway: lerp(poseA.cloakLowerSway, poseB.cloakLowerSway, w),
  };
}

/**
 * Layers an upper-body action (e.g. `point`, `twoWayTalk`, `gesture`) cleanly on top of
 * a lower-body locomotion pose (`walk`, `formationMarch`, `rideMount`).
 */
export function layerPoses(
  lowerBody: CharacterPose,
  upperBody: CharacterPose
): CharacterPose {
  return {
    ...lowerBody,
    torsoPitch: (lowerBody.torsoPitch + upperBody.torsoPitch) * 0.55,
    torsoYaw: lowerBody.torsoYaw * 0.4 + upperBody.torsoYaw * 0.6,
    headPitch: upperBody.headPitch,
    headYaw: upperBody.headYaw,
    headRoll: upperBody.headRoll,
    leftShoulder: upperBody.leftShoulder,
    leftElbow: upperBody.leftElbow,
    rightShoulder: upperBody.rightShoulder,
    rightElbow: upperBody.rightElbow,
  };
}

/**
 * Converts actual world-space distance traveled into an equivalent locomotion time
 * so stride phase locks tightly to ground speed (zero foot sliding).
 */
export function computeFootSyncedTime(
  action: CharacterActionType,
  distanceTraveled: number | undefined,
  fallbackTimeSec: number
): number {
  if (distanceTraveled === undefined || distanceTraveled <= 0.0001) {
    return fallbackTimeSec;
  }
  if (action === 'walk') {
    // 1 full walk cycle (2*PI / 5.4) covers ~1.35 world units
    return (distanceTraveled / 1.35) * ((Math.PI * 2) / 5.4);
  }
  if (action === 'formationMarch') {
    return (distanceTraveled / 1.25) * ((Math.PI * 2) / 4.8);
  }
  if (action === 'run') {
    return (distanceTraveled / 2.2) * ((Math.PI * 2) / 9.2);
  }
  return fallbackTimeSec;
}

/**
 * Computes natural clamped local head & upper-torso angles so a character
 * turns their gaze deterministically toward a world-space lookAtTarget.
 */
export function computeLookAtAngles(
  charPos: [number, number, number],
  charRotY: number,
  targetPos: [number, number, number]
): { headYaw: number; headPitch: number; torsoYaw: number } {
  const dx = targetPos[0] - charPos[0];
  const dy = targetPos[1] - (charPos[1] + 1.55); // approximate eye height
  const dz = targetPos[2] - charPos[2];
  const horiz = Math.max(0.001, Math.hypot(dx, dz));

  const worldYaw = Math.atan2(dx, dz);
  let relYaw = worldYaw - charRotY;
  while (relYaw > Math.PI) relYaw -= Math.PI * 2;
  while (relYaw < -Math.PI) relYaw += Math.PI * 2;

  const clampedYaw = clamp(relYaw, -1.05, 1.05);
  const rawPitch = -Math.atan2(dy, horiz);
  const clampedPitch = clamp(rawPitch, -0.45, 0.45);

  return {
    torsoYaw: clampedYaw * 0.28,
    headYaw: clampedYaw * 0.72,
    headPitch: clampedPitch,
  };
}

import {
  FIXED_PHYSICS_DT,
  simulateDeterministic,
  stepClampedSpringDamper,
  type Vec3Tuple,
} from './deterministicKernel';

/**
 * Engine3D V5.0 — Deterministic Spring-Damper Secondary Motion System.
 * Drives physically motivated, subtle sway for hair, capes, cloth hems, sleeves,
 * belts, straps, bags, and hanging equipment.
 */

export type SecondaryMotionKind =
  | 'hair'
  | 'cape'
  | 'cloth-hem'
  | 'sleeve'
  | 'belt'
  | 'strap'
  | 'bag'
  | 'hanging-equipment';

export interface SecondaryMotionPreset {
  stiffness: number;
  dampingRatio: number;
  windSensitivity: number;
  inertiaSensitivity: number;
  maxAngleRad: number;
}

export const SECONDARY_MOTION_PRESETS: Record<SecondaryMotionKind, SecondaryMotionPreset> = {
  hair: { stiffness: 36, dampingRatio: 0.72, windSensitivity: 0.55, inertiaSensitivity: 0.6, maxAngleRad: 0.36 },
  cape: { stiffness: 20, dampingRatio: 0.58, windSensitivity: 1.0, inertiaSensitivity: 0.85, maxAngleRad: 0.72 },
  'cloth-hem': { stiffness: 28, dampingRatio: 0.65, windSensitivity: 0.75, inertiaSensitivity: 0.68, maxAngleRad: 0.45 },
  sleeve: { stiffness: 42, dampingRatio: 0.78, windSensitivity: 0.32, inertiaSensitivity: 0.42, maxAngleRad: 0.24 },
  belt: { stiffness: 52, dampingRatio: 0.82, windSensitivity: 0.25, inertiaSensitivity: 0.35, maxAngleRad: 0.22 },
  strap: { stiffness: 44, dampingRatio: 0.75, windSensitivity: 0.38, inertiaSensitivity: 0.48, maxAngleRad: 0.3 },
  bag: { stiffness: 30, dampingRatio: 0.68, windSensitivity: 0.14, inertiaSensitivity: 0.62, maxAngleRad: 0.28 },
  'hanging-equipment': { stiffness: 26, dampingRatio: 0.6, windSensitivity: 0.22, inertiaSensitivity: 0.78, maxAngleRad: 0.42 },
};

export interface SecondaryMotionOutput {
  /** Primary pitch sway (forward/backward swing) in radians */
  pitch: number;
  /** Secondary tip/lower pitch lag in radians */
  lowerPitch: number;
  /** Lateral roll sway in radians */
  roll: number;
}

interface SpringPairState {
  pitch: number;
  pitchVel: number;
  lowerPitch: number;
  lowerPitchVel: number;
  roll: number;
  rollVel: number;
}

/**
 * Evaluates deterministic damped secondary motion from anchor acceleration and wind force.
 * Calling at `timeSec = 3.33` directly matches stepping sequentially from `t = 0`.
 */
export function evaluateSecondarySpringMotion(
  kind: SecondaryMotionKind,
  timeSec: number,
  windStrength: number,
  windDirXZ: [number, number] = [0, -1],
  anchorAccel: Vec3Tuple = [0, 0, 0],
  phaseSeed = 0
): SecondaryMotionOutput {
  const preset = SECONDARY_MOTION_PRESETS[kind];
  const initial: SpringPairState = {
    pitch: 0,
    pitchVel: 0,
    lowerPitch: 0,
    lowerPitchVel: 0,
    roll: 0,
    rollVel: 0,
  };

  const state = simulateDeterministic(
    Math.min(12, Math.max(0, timeSec)),
    initial,
    (s, t, dt) => {
      const gust =
        1 +
        0.28 * Math.sin(t * 2.1 + phaseSeed) +
        0.14 * Math.sin(t * 4.7 + phaseSeed * 1.7);
      const targetPitch = Math.max(
        -preset.maxAngleRad,
        Math.min(
          preset.maxAngleRad,
          -windDirXZ[1] * windStrength * gust * preset.windSensitivity * 0.28 -
            anchorAccel[2] * preset.inertiaSensitivity * 0.045
        )
      );
      const targetRoll = Math.max(
        -preset.maxAngleRad * 0.75,
        Math.min(
          preset.maxAngleRad * 0.75,
          windDirXZ[0] * windStrength * gust * preset.windSensitivity * 0.22 -
            anchorAccel[0] * preset.inertiaSensitivity * 0.04
        )
      );

      const p1 = stepClampedSpringDamper(
        s.pitch,
        s.pitchVel,
        targetPitch,
        preset.stiffness,
        preset.dampingRatio,
        dt
      );
      // Lower segment trails upper segment slightly with lower stiffness
      const p2 = stepClampedSpringDamper(
        s.lowerPitch,
        s.lowerPitchVel,
        p1.value * 1.18,
        preset.stiffness * 0.65,
        Math.max(0.45, preset.dampingRatio - 0.08),
        dt
      );
      const r1 = stepClampedSpringDamper(
        s.roll,
        s.rollVel,
        targetRoll,
        preset.stiffness * 0.9,
        preset.dampingRatio,
        dt
      );
      return {
        pitch: p1.value,
        pitchVel: p1.velocity,
        lowerPitch: p2.value,
        lowerPitchVel: p2.velocity,
        roll: r1.value,
        rollVel: r1.velocity,
      };
    },
    {
      dt: FIXED_PHYSICS_DT,
      interpolate: (a, b, alpha) => ({
        pitch: a.pitch + (b.pitch - a.pitch) * alpha,
        pitchVel: a.pitchVel + (b.pitchVel - a.pitchVel) * alpha,
        lowerPitch: a.lowerPitch + (b.lowerPitch - a.lowerPitch) * alpha,
        lowerPitchVel: a.lowerPitchVel + (b.lowerPitchVel - a.lowerPitchVel) * alpha,
        roll: a.roll + (b.roll - a.roll) * alpha,
        rollVel: a.rollVel + (b.rollVel - a.rollVel) * alpha,
      }),
    }
  );

  return {
    pitch: state.pitch,
    lowerPitch: state.lowerPitch,
    roll: state.roll,
  };
}

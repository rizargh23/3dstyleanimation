/**
 * Centralized rig proportions, cadence timings, and shared constants for CharacterRig.
 */

export const ZERO_POS: [number, number, number] = [0, 0, 0];

export const RIG_CADENCE = {
  blinkCycleSec: 3.4,
  blinkStartSec: 3.24,
  speakingWaveFreq: 14.5,
  speakingOpenHighThreshold: 0.35,
  speakingOpenLowThreshold: -0.25,
} as const;

export const RIG_DIMENSIONS = {
  pelvisY: 0.78,
  torsoOffsetY: 0.12,
  neckOffsetY: 0.62,
  headOffsetY: 0.34,
  headSize: [0.54, 0.52, 0.5] as [number, number, number],
  facialDecalPlaneSize: [0.44, 0.44] as [number, number],
  facialDecalOffsetZ: 0.256,
  shoulderOffsetX: 0.41,
  shoulderOffsetY: 0.48,
  hipOffsetX: 0.16,
  hipOffsetY: -0.08,
} as const;

export const CONTACT_SHADOW_CHARACTER = {
  position: [0, 0.018, 0] as [number, number, number],
  radiusX: 0.48,
  radiusZ: 0.42,
  opacity: 0.68,
} as const;

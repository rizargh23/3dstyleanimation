/**
 * Centralized rig proportions (Soft-Oval Head 1:1.20), cadence timings, and shared constants.
 */

export const ZERO_POS: [number, number, number] = [0, 0, 0];

export const RIG_CADENCE = {
  blinkCycleSec: 3.6,
  blinkDurationSec: 0.16,
  speakingWaveFreq: 13.5,
} as const;

export const RIG_DIMENSIONS = {
  pelvisY: 0.78,
  torsoOffsetY: 0.12,
  neckOffsetY: 0.61,
  headOffsetY: 0.37,
  // Soft-oval head proportions (width : height = 0.50 : 0.60 = 1 : 1.20)
  headSize: [0.5, 0.6, 0.48] as [number, number, number],
  facialDecalPlaneSize: [0.43, 0.48] as [number, number],
  facialDecalOffsetZ: 0.244,
  earOffsetX: 0.248,
  earOffsetY: -0.02,
  earOffsetZ: -0.015,
  shoulderOffsetX: 0.41,
  shoulderOffsetY: 0.48,
  hipOffsetX: 0.16,
  hipOffsetY: -0.08,
} as const;

export const CONTACT_SHADOW_CHARACTER = {
  position: [0, 0.018, 0] as [number, number, number],
  radiusX: 0.48,
  radiusZ: 0.42,
  opacity: 0.62,
} as const;

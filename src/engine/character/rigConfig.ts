/**
 * Centralized rig proportions (Balanced Soft-Oval Head & Expressive Face Preset v3.3),
 * cadence timings, and shared constants.
 *
 * Locked as the global default for all characters & next projects:
 * - Sleeker head geometry `[0.44, 0.52, 0.43]` (ratio 1 : 1.182, balanced against 0.58 torso height)
 * - Wider & larger facial feature layout on `[0.40, 0.45]` planar front decal (no cramped features)
 * - Proportional headgear/beard scaling derived directly from `HEAD_PROPORTION_SCALE`
 */

export const ZERO_POS: [number, number, number] = [0, 0, 0];

export const RIG_CADENCE = {
  blinkCycleSec: 3.6,
  blinkDurationSec: 0.16,
  speakingWaveFreq: 13.5,
} as const;

/** Reference v3.0–v3.2 head box used to scale legacy headgear/beard coordinates cleanly without clipping */
const BASE_HEAD_REFERENCE: [number, number, number] = [0.5, 0.6, 0.48];

/**
 * Global Default Head-to-Face Proportion Preset (v3.3 — Balanced & Expressive).
 * All facial coordinates are in the 256x256 logical space (rendered at 2x = 512x512 crisp DPI).
 */
export const HEAD_FACE_PRESET = {
  presetId: 'btd-balanced-v3.3',
  /** Balanced Soft-Oval Head dimensions (width : height : depth = 0.44 : 0.52 : 0.43) */
  headSize: [0.44, 0.52, 0.43] as [number, number, number],
  /** Gentler bevel preserves a wider quasi-planar front face for distortion-free decals */
  headBevelRadius: 0.11,
  /** Snug neck-to-chin offset for 0.52 head height */
  headOffsetY: 0.33,
  /** Proportional front decal plane covering ~91% width x ~86.5% height of head */
  facialDecalPlaneSize: [0.4, 0.45] as [number, number],
  facialDecalOffsetY: 0.005,
  facialDecalOffsetZ: 0.219,
  /** Proportional stylized ears */
  earSize: [0.068, 0.128, 0.076] as [number, number, number],
  earBevelRadius: 0.028,
  earOffsetX: 0.218,
  earOffsetY: -0.015,
  earOffsetZ: -0.012,
  /** Enlarged & well-spaced facial feature layout (256x256 logical canvas -> 512x512 texture) */
  facialLayout: {
    leftEyeX: 76,
    rightEyeX: 180,
    eyeY: 114,
    eyeRx: 17.5,
    eyeRy: 19.0,
    irisRx: 10.8,
    irisRy: 12.2,
    catchlightRadius: 3.5,
    catchlightOffsetX: 3.6,
    catchlightOffsetY: -4.4,
    socketRx: 30,
    socketRy: 20,
    gazeTravelX: 6.5,
    gazeTravelY: 4.5,
    browBaseY: 78,
    browLeftOuterX: 44,
    browLeftMidX: 74,
    browLeftInnerX: 106,
    browRightInnerX: 150,
    browRightMidX: 182,
    browRightOuterX: 212,
    browLineWidth: 8.8,
    browFurrowLineWidth: 10.4,
    browInnerLiftAmp: 14,
    browOuterLiftAmp: 12.5,
    noseTopY: 114,
    noseTipX: 121,
    noseTipY: 150,
    noseBaseX: 135,
    noseBaseY: 153,
    noseLineWidth: 4.6,
    mouthY: 196,
    mouthLineWidth: 6.2,
    mouthCurveAmp: 16,
    mouthEndAmp: 4.5,
    foreheadLineTopY: 50,
    foreheadLineBotY: 59,
    glabellaTopY: 78,
    glabellaBotY: 95,
    glassesRoundRadius: 34,
    glassesRectHalfW: 36,
    glassesRectHalfH: 25,
    glassesStrokeWidth: 5.6,
  },
} as const;

/** Exact proportional scale factor from reference head `[0.50, 0.60, 0.48]` to balanced head `[0.44, 0.52, 0.43]` */
export const HEAD_PROPORTION_SCALE: [number, number, number] = [
  HEAD_FACE_PRESET.headSize[0] / BASE_HEAD_REFERENCE[0],
  HEAD_FACE_PRESET.headSize[1] / BASE_HEAD_REFERENCE[1],
  HEAD_FACE_PRESET.headSize[2] / BASE_HEAD_REFERENCE[2],
];

export const RIG_DIMENSIONS = {
  pelvisY: 0.78,
  torsoOffsetY: 0.12,
  neckOffsetY: 0.61,
  headOffsetY: HEAD_FACE_PRESET.headOffsetY,
  headSize: HEAD_FACE_PRESET.headSize,
  headBevelRadius: HEAD_FACE_PRESET.headBevelRadius,
  facialDecalPlaneSize: HEAD_FACE_PRESET.facialDecalPlaneSize,
  facialDecalOffsetY: HEAD_FACE_PRESET.facialDecalOffsetY,
  facialDecalOffsetZ: HEAD_FACE_PRESET.facialDecalOffsetZ,
  earSize: HEAD_FACE_PRESET.earSize,
  earBevelRadius: HEAD_FACE_PRESET.earBevelRadius,
  earOffsetX: HEAD_FACE_PRESET.earOffsetX,
  earOffsetY: HEAD_FACE_PRESET.earOffsetY,
  earOffsetZ: HEAD_FACE_PRESET.earOffsetZ,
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

/**
 * v3.5 Smooth Organic Articulated Limb & Joint Proportions:
 * Capsule limb segments bridged by spherical joint caps eliminate boxy gaps during bending
 * while preserving BTD's crisp stylized silhouette & exact grounding at y = 0.
 */
export const LIMB_DIMENSIONS = {
  // Leg joint chain (hip world y = 0.70 -> knee y = 0.36 -> ankle y = 0.07 -> sole bottom y = 0.00)
  hipJointRadius: 0.104,
  thighRadius: 0.096,
  thighLength: 0.2,
  thighOffsetY: -0.17,
  kneeOffsetY: -0.34,
  kneeJointRadius: 0.09,
  calfRadius: 0.084,
  calfLength: 0.17,
  calfOffsetY: -0.148,
  ankleOffsetY: -0.29,
  ankleJointRadius: 0.072,
  bootUpperSize: [0.185, 0.09, 0.26] as [number, number, number],
  bootUpperOffset: [0, -0.018, 0.044] as [number, number, number],
  bootSoleSize: [0.198, 0.034, 0.286] as [number, number, number],
  bootSoleOffset: [0, -0.055, 0.048] as [number, number, number],
  // Arm joint chain
  shoulderJointRadius: 0.1,
  upperArmRadius: 0.084,
  upperArmLength: 0.17,
  upperArmOffsetY: -0.15,
  elbowOffsetY: -0.305,
  elbowJointRadius: 0.076,
  forearmRadius: 0.074,
  forearmLength: 0.155,
  forearmOffsetY: -0.135,
  wristOffset: [0, -0.285, 0.015] as [number, number, number],
  handRadius: 0.078,
  mittenRadius: 0.088,
  // Per-foot grounded shadow discs
  footShadowRadiusX: 0.19,
  footShadowRadiusZ: 0.24,
  footShadowOpacity: 0.44,
} as const;

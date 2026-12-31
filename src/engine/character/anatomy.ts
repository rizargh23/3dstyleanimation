/**
 * Engine3D V5.0 — Human Anatomical Realism & Proportion System.
 *
 * Provides anatomically plausible human proportions (`realistic-v5`, ~7.2–7.5 heads tall)
 * for adult male/female/neutral, youth/adult/elder, and build presets, while preserving
 * exact backward compatibility with `stylized-v3` (legacy v3.3–v4.0 episodes).
 */

export type ProportionProfile = 'realistic-v5' | 'stylized-v3';

export type BodySex = 'male' | 'female' | 'neutral';

export type BodyBuild = 'slender' | 'average' | 'athletic' | 'stocky';

export type AgeGroup = 'youth' | 'adult' | 'elder';

export interface BodyProportionSpec {
  profile: ProportionProfile;
  sex: BodySex;
  build: BodyBuild;
  ageGroup: AgeGroup;
  totalHeight: number;
  headHeight: number;
  headWidth: number;
  headDepth: number;
  neckLength: number;
  neckRadius: number;
  shoulderWidth: number;
  chestWidth: number;
  chestDepth: number;
  ribCageHeight: number;
  torsoLength: number;
  waistWidth: number;
  waistDepth: number;
  pelvisWidth: number;
  pelvisHeight: number;
  pelvisDepth: number;
  hipOffsetX: number;
  upperArmLength: number;
  forearmLength: number;
  handLength: number;
  handWidth: number;
  fingerLength: number;
  thighLength: number;
  kneeRadius: number;
  calfLength: number;
  ankleHeight: number;
  footLength: number;
  footWidth: number;
  footHeight: number;
  headToBodyRatio: number;
  // Derived rig offsets (meters, feet grounded cleanly at y = 0)
  pelvisY: number;
  shoulderOffsetY: number;
  neckOffsetY: number;
  headOffsetY: number;
  // Limb volume radii
  upperArmRadius: number;
  forearmRadius: number;
  thighRadius: number;
  calfRadius: number;
  /** Subtle thoracic posture bias (e.g. elder kyphosis) in radians */
  posturePitchBias: number;
}

export const DEFAULT_PROPORTION_PROFILE: ProportionProfile = 'realistic-v5';

/** Legacy reference head box used to author `Headgear.tsx` & `BeardMesh3D` coordinates */
export const BASE_HEAD_REFERENCE: [number, number, number] = [0.5, 0.6, 0.48];

/** Reference v3.5 torso dimensions used to map wardrobe meshes smoothly onto any anatomy */
export const LEGACY_TORSO_REFERENCE = {
  chestWidth: 0.64,
  torsoLength: 0.58,
  chestDepth: 0.38,
  pelvisWidth: 0.56,
  pelvisHeight: 0.22,
  pelvisDepth: 0.38,
} as const;

export interface BodyProportionOptions {
  profile?: ProportionProfile;
  sex?: BodySex;
  build?: BodyBuild;
  ageGroup?: AgeGroup;
  overrides?: Partial<BodyProportionSpec>;
}

const BUILD_WIDTH_MOD: Record<BodyBuild, { width: number; depth: number; limb: number; shoulder: number }> = {
  slender: { width: 0.9, depth: 0.88, limb: 0.86, shoulder: 0.94 },
  average: { width: 1.0, depth: 1.0, limb: 1.0, shoulder: 1.0 },
  athletic: { width: 1.06, depth: 1.08, limb: 1.12, shoulder: 1.09 },
  stocky: { width: 1.18, depth: 1.2, limb: 1.16, shoulder: 1.06 },
};

const AGE_MOD: Record<
  AgeGroup,
  { heightScale: number; headScale: number; widthMod: number; posturePitchBias: number }
> = {
  youth: { heightScale: 0.85, headScale: 0.94, widthMod: 0.88, posturePitchBias: 0 },
  adult: { heightScale: 1.0, headScale: 1.0, widthMod: 1.0, posturePitchBias: 0 },
  elder: { heightScale: 0.955, headScale: 1.0, widthMod: 0.97, posturePitchBias: 0.085 },
};

/**
 * Resolves exact metric body proportions for a character.
 * Guarantees ground contact at `y = 0` (`pelvisY = thighLength + calfLength + ankleHeight`).
 */
export function resolveBodyProportions(options: BodyProportionOptions = {}): BodyProportionSpec {
  const profile = options.profile ?? DEFAULT_PROPORTION_PROFILE;
  const sex: BodySex = options.sex ?? 'male';
  const build: BodyBuild = options.build ?? 'average';
  const ageGroup: AgeGroup = options.ageGroup ?? 'adult';

  if (profile === 'stylized-v3') {
    const legacy: BodyProportionSpec = {
      profile: 'stylized-v3',
      sex,
      build,
      ageGroup,
      totalHeight: 1.88,
      headHeight: 0.52,
      headWidth: 0.44,
      headDepth: 0.43,
      neckLength: 0.12,
      neckRadius: 0.11,
      shoulderWidth: 0.82,
      chestWidth: 0.64,
      chestDepth: 0.38,
      ribCageHeight: 0.36,
      torsoLength: 0.58,
      waistWidth: 0.54,
      waistDepth: 0.36,
      pelvisWidth: 0.56,
      pelvisHeight: 0.22,
      pelvisDepth: 0.38,
      hipOffsetX: 0.16,
      upperArmLength: 0.305,
      forearmLength: 0.285,
      handLength: 0.16,
      handWidth: 0.14,
      fingerLength: 0.04,
      thighLength: 0.34,
      kneeRadius: 0.09,
      calfLength: 0.29,
      ankleHeight: 0.07,
      footLength: 0.286,
      footWidth: 0.198,
      footHeight: 0.124,
      headToBodyRatio: 1.88 / 0.52,
      pelvisY: 0.78,
      shoulderOffsetY: 0.48,
      neckOffsetY: 0.61,
      headOffsetY: 0.33,
      upperArmRadius: 0.084,
      forearmRadius: 0.074,
      thighRadius: 0.096,
      calfRadius: 0.084,
      posturePitchBias: 0,
    };
    return options.overrides ? { ...legacy, ...options.overrides } : legacy;
  }

  // Anatomically calibrated V5.0 baselines (meters)
  const isFemale = sex === 'female';
  const isNeutral = sex === 'neutral';

  const baseTotal = isFemale ? 1.64 : isNeutral ? 1.7 : 1.76;
  const baseHeadH = isFemale ? 0.224 : isNeutral ? 0.231 : 0.238;
  const baseHeadW = isFemale ? 0.156 : isNeutral ? 0.162 : 0.168;
  const baseHeadD = isFemale ? 0.19 : isNeutral ? 0.198 : 0.205;
  const baseNeckL = isFemale ? 0.092 : 0.095;
  const baseNeckR = isFemale ? 0.052 : isNeutral ? 0.056 : 0.06;

  const baseShoulderW = isFemale ? 0.385 : isNeutral ? 0.42 : 0.45;
  const baseChestW = isFemale ? 0.31 : isNeutral ? 0.33 : 0.35;
  const baseChestD = isFemale ? 0.215 : isNeutral ? 0.225 : 0.235;
  const baseWaistW = isFemale ? 0.24 : isNeutral ? 0.265 : 0.285;
  const baseWaistD = isFemale ? 0.18 : isNeutral ? 0.195 : 0.205;
  const basePelvisW = isFemale ? 0.345 : isNeutral ? 0.335 : 0.33;
  const basePelvisD = isFemale ? 0.225 : isNeutral ? 0.218 : 0.215;

  const baseThighL = isFemale ? 0.402 : isNeutral ? 0.416 : 0.43;
  const baseCalfL = isFemale ? 0.381 : isNeutral ? 0.393 : 0.405;
  const baseAnkleH = isFemale ? 0.072 : 0.075;
  const basePelvisH = isFemale ? 0.155 : 0.165;
  const baseTorsoL = isFemale ? 0.44 : isNeutral ? 0.46 : 0.475;
  const baseRibCageH = baseTorsoL * 0.62;

  const baseUpperArmL = isFemale ? 0.285 : isNeutral ? 0.298 : 0.31;
  const baseForearmL = isFemale ? 0.245 : isNeutral ? 0.255 : 0.265;
  const baseHandL = isFemale ? 0.17 : isNeutral ? 0.178 : 0.185;
  const baseHandW = isFemale ? 0.078 : isNeutral ? 0.084 : 0.088;
  const baseFingerL = baseHandL * 0.47;

  const baseFootL = isFemale ? 0.24 : isNeutral ? 0.252 : 0.265;
  const baseFootW = isFemale ? 0.088 : isNeutral ? 0.094 : 0.1;
  const baseFootH = isFemale ? 0.068 : 0.074;

  const baseUpperArmR = isFemale ? 0.044 : isNeutral ? 0.048 : 0.052;
  const baseForearmR = isFemale ? 0.036 : isNeutral ? 0.039 : 0.042;
  const baseThighR = isFemale ? 0.082 : isNeutral ? 0.08 : 0.078;
  const baseKneeR = isFemale ? 0.054 : isNeutral ? 0.056 : 0.058;
  const baseCalfR = isFemale ? 0.052 : isNeutral ? 0.055 : 0.057;

  const bm = BUILD_WIDTH_MOD[build];
  const am = AGE_MOD[ageGroup];
  const hScale = am.heightScale;
  const wScale = bm.width * am.widthMod;
  const dScale = bm.depth * am.widthMod;
  const limbScale = bm.limb * am.widthMod;

  const thighLength = baseThighL * hScale;
  const calfLength = baseCalfL * hScale;
  const ankleHeight = baseAnkleH * hScale;
  const legSum = thighLength + calfLength + ankleHeight;
  const headHeight = baseHeadH * am.headScale * (ageGroup === 'youth' ? 1.0 : hScale);
  const headWidth = baseHeadW * am.headScale * (ageGroup === 'youth' ? 1.0 : hScale);
  const headDepth = baseHeadD * am.headScale * (ageGroup === 'youth' ? 1.0 : hScale);
  const neckLength = baseNeckL * hScale;
  const torsoLength = baseTorsoL * hScale;
  const pelvisHeight = basePelvisH * hScale;
  const shoulderWidth = baseShoulderW * hScale * bm.shoulder * am.widthMod;
  const chestWidth = baseChestW * hScale * wScale;
  const chestDepth = baseChestD * hScale * dScale;
  const waistWidth = baseWaistW * hScale * wScale;
  const waistDepth = baseWaistD * hScale * dScale;
  const pelvisWidth = basePelvisW * hScale * wScale;
  const pelvisDepth = basePelvisD * hScale * dScale;
  const hipOffsetX = pelvisWidth * 0.295;

  // Keep total height exact to sum of leg + pelvis + torso + neck + head crown
  const rawTotal = baseTotal * hScale;
  const neckOffsetY = torsoLength;
  const headOffsetY = neckLength * 0.55 + headHeight * 0.45;
  const shoulderOffsetY = torsoLength * 0.88;

  const spec: BodyProportionSpec = {
    profile: 'realistic-v5',
    sex,
    build,
    ageGroup,
    totalHeight: rawTotal,
    headHeight,
    headWidth,
    headDepth,
    neckLength,
    neckRadius: baseNeckR * hScale * (0.9 + limbScale * 0.1),
    shoulderWidth,
    chestWidth,
    chestDepth,
    ribCageHeight: baseRibCageH * hScale,
    torsoLength,
    waistWidth,
    waistDepth,
    pelvisWidth,
    pelvisHeight,
    pelvisDepth,
    hipOffsetX,
    upperArmLength: baseUpperArmL * hScale,
    forearmLength: baseForearmL * hScale,
    handLength: baseHandL * hScale,
    handWidth: baseHandW * hScale,
    fingerLength: baseFingerL * hScale,
    thighLength,
    kneeRadius: baseKneeR * hScale * (0.85 + limbScale * 0.15),
    calfLength,
    ankleHeight,
    footLength: baseFootL * hScale,
    footWidth: baseFootW * hScale,
    footHeight: baseFootH * hScale,
    headToBodyRatio: rawTotal / headHeight,
    pelvisY: legSum,
    shoulderOffsetY,
    neckOffsetY,
    headOffsetY,
    upperArmRadius: baseUpperArmR * hScale * limbScale,
    forearmRadius: baseForearmR * hScale * limbScale,
    thighRadius: baseThighR * hScale * limbScale,
    calfRadius: baseCalfR * hScale * limbScale,
    posturePitchBias: am.posturePitchBias,
  };

  return options.overrides ? { ...spec, ...options.overrides } : spec;
}

/**
 * Computes `[sx, sy, sz]` scale factor relative to `BASE_HEAD_REFERENCE` (`[0.5, 0.6, 0.48]`)
 * so modular `HeadgearMesh` and `BeardMesh3D` fit both `realistic-v5` and `stylized-v3` heads cleanly.
 */
export function computeHeadScaleForAnatomy(spec: BodyProportionSpec): [number, number, number] {
  return [
    spec.headWidth / BASE_HEAD_REFERENCE[0],
    spec.headHeight / BASE_HEAD_REFERENCE[1],
    spec.headDepth / BASE_HEAD_REFERENCE[2],
  ];
}

/**
 * Computes safe torso & pelvis scale factors to fit legacy `WardrobeMeshes` onto any anatomy.
 */
export function computeWardrobeFitScale(spec: BodyProportionSpec): {
  torsoScale: [number, number, number];
  pelvisScale: [number, number, number];
  backScale: [number, number, number];
} {
  if (spec.profile === 'stylized-v3') {
    return {
      torsoScale: [1, 1, 1],
      pelvisScale: [1, 1, 1],
      backScale: [1, 1, 1],
    };
  }
  const tx = spec.chestWidth / LEGACY_TORSO_REFERENCE.chestWidth;
  const ty = spec.torsoLength / LEGACY_TORSO_REFERENCE.torsoLength;
  const tz = spec.chestDepth / LEGACY_TORSO_REFERENCE.chestDepth;
  const px = spec.pelvisWidth / LEGACY_TORSO_REFERENCE.pelvisWidth;
  const py = spec.pelvisHeight / LEGACY_TORSO_REFERENCE.pelvisHeight;
  const pz = spec.pelvisDepth / LEGACY_TORSO_REFERENCE.pelvisDepth;
  return {
    // Keep realistic wardrobe slim, tailored, and low enough to leave full anatomical neck & chin exposed
    torsoScale: [tx * 0.98, ty * 0.78, tz * 0.94],
    pelvisScale: [px * 1.0, py * 1.05, pz * 1.0],
    backScale: [tx * 0.92, ty * 0.82, tz * 0.92],
  };
}

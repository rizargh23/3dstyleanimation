import type { CharacterBodySpec, CharacterSpec } from '../Core/contracts/characterSpec';
import { createRng, hashString } from '../../engine/core/prng';

export interface CharacterAsymmetryBias {
  clavicleDropRad: number;
  browTilt: number;
  earYawRad: number;
  noseOffsetX: number;
  jawBiasX: number;
}

export interface BodyProportionsV6 {
  canon: CharacterBodySpec['canon'];
  ageYears: number;
  sexPresentation: number;
  totalHeight: number;
  headHeight: number;
  headWidth: number;
  headDepth: number;
  neckLength: number;
  neckRadius: number;
  shoulderWidth: number;
  chestWidth: number;
  chestDepth: number;
  waistWidth: number;
  waistDepth: number;
  pelvisWidth: number;
  pelvisHeight: number;
  pelvisDepth: number;
  hipOffsetX: number;
  torsoLength: number;
  upperArmLength: number;
  forearmLength: number;
  handLength: number;
  handWidth: number;
  thighLength: number;
  calfLength: number;
  ankleHeight: number;
  footLength: number;
  footWidth: number;
  footHeight: number;
  pelvisY: number;
  headToBodyRatio: number;
  posturePitchBiasRad: number;
  asymmetry: CharacterAsymmetryBias;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Deterministic ANSUR II calibrated allometric human proportions (`R-CHR-01..02`, `R-CHR-06`).
 * Guarantees exact grounded height identity:
 *   `pelvisY + pelvisHeight * 0.5 + torsoLength + neckLength + headHeight === totalHeight` (±1e-4 m)
 *   and soles at `y = 0`.
 */
export function resolveAnatomyV6(
  bodySpec: Partial<CharacterBodySpec> = {},
  asymmetrySeed = 'default-seed',
  asymmetryStrength = 0.35
): BodyProportionsV6 {
  const canon = bodySpec.canon ?? 'realistic-7.5h';
  const ageYears = clamp(bodySpec.ageYears ?? 28, 0.5, 95);
  const sexP = clamp(bodySpec.sexPresentation ?? 0.5, 0, 1); // 0 = feminine, 1 = masculine
  const weight = clamp(bodySpec.weight ?? 0.5, 0, 1);
  const muscle = clamp(bodySpec.muscle ?? 0.45, 0, 1);

  // ANSUR II adult baseline heights (female 1.628 m, male 1.756 m, F/M = 0.927)
  const adultHeight = lerp(1.628, 1.756, sexP);

  // Allometric age curve: infant <=3.5H, child ~5.0H, adolescent ~6.5H, adult 7.5H/8.0H, elder kyphosis
  let heightAgeScale = 1.0;
  let targetHeads = canon === 'heroic-8h' ? 8.0 : canon === 'stylized' ? 6.2 : 7.5;
  let elderPitchBias = 0;

  if (ageYears < 2) {
    heightAgeScale = lerp(0.42, 0.5, ageYears / 2);
    targetHeads = lerp(2.8, 3.4, ageYears / 2);
  } else if (ageYears < 10) {
    const t = (ageYears - 2) / 8;
    heightAgeScale = lerp(0.5, 0.8, t);
    targetHeads = lerp(3.8, 5.6, t);
  } else if (ageYears < 18) {
    const t = (ageYears - 10) / 8;
    heightAgeScale = lerp(0.8, 1.0, t);
    targetHeads = lerp(5.6, targetHeads, t);
  } else if (ageYears > 60) {
    const t = clamp((ageYears - 60) / 35, 0, 1);
    heightAgeScale = lerp(1.0, 0.945, t);
    elderPitchBias = lerp(0, 0.11, t);
  }

  const totalHeight = clamp(bodySpec.heightMeters ?? adultHeight * heightAgeScale, 0.55, 2.3);
  const headHeight = totalHeight / targetHeads;
  const headWidth = headHeight * lerp(0.68, 0.71, sexP);
  const headDepth = headHeight * lerp(0.84, 0.87, sexP);

  // Exact vertical stack fractions summing strictly to (totalHeight - headHeight)
  const remaining = totalHeight - headHeight;
  const isChild = ageYears < 12;
  const fAnkle = 0.048;
  const fCalf = isChild ? 0.245 : 0.268;
  const fThigh = isChild ? 0.252 : 0.28;
  const fPelvisHalf = 0.056;
  const fTorso = isChild ? 0.335 : 0.292;
  const fNeck = 1 - (fAnkle + fCalf + fThigh + fPelvisHalf + fTorso);

  const ankleHeight = remaining * fAnkle;
  const calfLength = remaining * fCalf;
  const thighLength = remaining * fThigh;
  const pelvisY = ankleHeight + calfLength + thighLength;
  const pelvisHeight = remaining * fPelvisHalf * 2;
  const torsoLength = remaining * fTorso;
  const neckLength = remaining * fNeck;

  // Width & depth modulation from sex presentation, muscle, weight, and optional WHR
  const massScale = lerp(0.84, 1.24, weight);
  const muscScale = lerp(0.92, 1.14, muscle);
  const shoulderBase = lerp(0.215, 0.258, sexP) * totalHeight;
  const shoulderWidth = shoulderBase * lerp(0.94, 1.12, muscle) * lerp(0.96, 1.06, weight);
  const chestWidth = lerp(0.18, 0.21, sexP) * totalHeight * massScale * lerp(0.96, 1.09, muscle);
  const chestDepth = lerp(0.125, 0.138, sexP) * totalHeight * massScale * lerp(0.96, 1.08, muscle);

  const defaultWhr = lerp(0.74, 0.88, sexP);
  const whr = clamp(bodySpec.waistToHipRatio ?? defaultWhr, 0.62, 1.02);
  const pelvisWidth = lerp(0.205, 0.186, sexP) * totalHeight * lerp(0.88, 1.22, weight);
  const pelvisDepth = lerp(0.13, 0.122, sexP) * totalHeight * lerp(0.86, 1.24, weight);
  const waistWidth = pelvisWidth * whr;
  const waistDepth = pelvisDepth * lerp(0.8, 0.92, weight);
  const hipOffsetX = pelvisWidth * 0.295;

  const neckRadius = headWidth * lerp(0.32, 0.37, sexP) * lerp(0.92, 1.1, muscle);
  const upperArmLength = totalHeight * 0.172;
  const forearmLength = totalHeight * 0.146;
  const handLength = totalHeight * 0.106;
  const handWidth = handLength * lerp(0.45, 0.49, sexP);

  const footLength = totalHeight * lerp(0.146, 0.153, sexP);
  const footWidth = footLength * 0.38;
  const footHeight = ankleHeight * 0.92;

  // Deterministic seeded micro-asymmetry (0 when asymmetryStrength === 0)
  const asym = clamp(asymmetryStrength, 0, 1);
  const rng = createRng(hashString(asymmetrySeed || 'default-seed'));
  const asymmetry: CharacterAsymmetryBias =
    asym === 0
      ? { clavicleDropRad: 0, browTilt: 0, earYawRad: 0, noseOffsetX: 0, jawBiasX: 0 }
      : {
          clavicleDropRad: (rng() - 0.5) * 0.052 * asym,
          browTilt: (rng() - 0.5) * 0.14 * asym,
          earYawRad: (rng() - 0.5) * 0.08 * asym,
          noseOffsetX: (rng() - 0.5) * headWidth * 0.025 * asym,
          jawBiasX: (rng() - 0.5) * headWidth * 0.018 * asym,
        };

  return {
    canon,
    ageYears,
    sexPresentation: sexP,
    totalHeight,
    headHeight,
    headWidth,
    headDepth,
    neckLength,
    neckRadius,
    shoulderWidth,
    chestWidth,
    chestDepth,
    waistWidth,
    waistDepth,
    pelvisWidth,
    pelvisHeight,
    pelvisDepth,
    hipOffsetX,
    torsoLength,
    upperArmLength,
    forearmLength,
    handLength,
    handWidth,
    thighLength,
    calfLength,
    ankleHeight,
    footLength,
    footWidth,
    footHeight,
    pelvisY,
    headToBodyRatio: totalHeight / headHeight,
    posturePitchBiasRad: bodySpec.posturePitchBiasRad ?? elderPitchBias,
    asymmetry,
  };
}

/**
 * Pure deterministic distance-based character LOD selector (zero frame hysteresis).
 */
export function selectCharacterLod(
  cameraDistanceM: number,
  policy: CharacterSpec['lodPolicy'] = 'auto-distance'
): 'lod0' | 'lod1' | 'lod2' | 'lod3' {
  if (policy !== 'auto-distance') return policy;
  const d = Math.max(0, cameraDistanceM);
  if (d < 4.5) return 'lod0';
  if (d < 10.0) return 'lod1';
  if (d < 22.0) return 'lod2';
  return 'lod3';
}

import type {
  LightingProfile,
  LightingProfileId,
  LinearGradeConfig,
} from '../Core/contracts/lighting';
import type { StyleProfile } from '../Core/contracts/styleProfile';
import type { ToneMappingMode } from '../Core/contracts/types';

export const CORE_LIGHTING_PROFILES: Readonly<Record<string, LightingProfile>> = Object.freeze({
  'natural-daylight': Object.freeze({
    id: 'natural-daylight',
    label: 'Natural Daylight',
    ev100: 14.0,
    keyLight: Object.freeze({
      kelvinTemp: 5600,
      intensity: 3.1,
      azimuthDeg: 38,
      elevationDeg: 46,
      shadowSoftness: 0.35,
    }),
    keyToFillStops: 1.5,
    rimLight: Object.freeze({ kelvinTemp: 7000, intensityRatio: 0.32, azimuthOffsetDeg: 148 }),
    ibl: Object.freeze({
      skyZenith: '#4A78B8',
      skyHorizon: '#C8DCEB',
      groundBounce: '#6A6358',
      envIntensity: 0.95,
      studioRoomWeight: 0.15,
    }),
    atmosphere: Object.freeze({
      fogColor: '#CAD8E6',
      fogDensity: 0.012,
      heightFalloff: 0.08,
      volumetricStrength: 0.12,
    }),
    grade: Object.freeze({
      exposureStops: 0,
      kelvinTemp: 6500,
      tintMagentaGreen: 0,
      lift: [0, 0, 0] as [number, number, number],
      gamma: [1, 1, 1] as [number, number, number],
      gain: [1, 1, 1] as [number, number, number],
      contrast: 1.04,
      saturation: 1.0,
      vignetteStrength: 0.12,
      grainIntensity: 0.012,
      toneMapping: 'agx',
    }),
  }),
  'warm-sunset': Object.freeze({
    id: 'warm-sunset',
    label: 'Warm Sunset',
    ev100: 11.0,
    keyLight: Object.freeze({
      kelvinTemp: 3200,
      intensity: 3.3,
      azimuthDeg: 64,
      elevationDeg: 14,
      shadowSoftness: 0.48,
    }),
    keyToFillStops: 2.5,
    rimLight: Object.freeze({ kelvinTemp: 2800, intensityRatio: 0.45, azimuthOffsetDeg: 160 }),
    ibl: Object.freeze({
      skyZenith: '#2C3D63',
      skyHorizon: '#E0925D',
      groundBounce: '#523A2B',
      envIntensity: 0.72,
      studioRoomWeight: 0.1,
    }),
    atmosphere: Object.freeze({
      fogColor: '#B87A5C',
      fogDensity: 0.022,
      heightFalloff: 0.12,
      volumetricStrength: 0.34,
    }),
    grade: Object.freeze({
      exposureStops: 0.05,
      kelvinTemp: 6100,
      tintMagentaGreen: 0.02,
      lift: [-0.01, -0.005, 0.015] as [number, number, number],
      gamma: [1.02, 1.0, 0.98] as [number, number, number],
      gain: [1.06, 1.0, 0.92] as [number, number, number],
      contrast: 1.1,
      saturation: 1.12,
      vignetteStrength: 0.22,
      grainIntensity: 0.018,
      toneMapping: 'agx',
    }),
  }),
  'cool-moonlight': Object.freeze({
    id: 'cool-moonlight',
    label: 'Cool Moonlight',
    ev100: 3.5,
    keyLight: Object.freeze({
      kelvinTemp: 7800,
      intensity: 1.8,
      azimuthDeg: -42,
      elevationDeg: 34,
      shadowSoftness: 0.42,
    }),
    keyToFillStops: 3.0,
    rimLight: Object.freeze({ kelvinTemp: 8600, intensityRatio: 0.55, azimuthOffsetDeg: 155 }),
    ibl: Object.freeze({
      skyZenith: '#0B1326',
      skyHorizon: '#283C5C',
      groundBounce: '#181E2B',
      envIntensity: 0.42,
      studioRoomWeight: 0.05,
    }),
    atmosphere: Object.freeze({
      fogColor: '#1E2C44',
      fogDensity: 0.026,
      heightFalloff: 0.1,
      volumetricStrength: 0.22,
    }),
    grade: Object.freeze({
      exposureStops: -0.1,
      kelvinTemp: 7200,
      tintMagentaGreen: -0.02,
      lift: [-0.01, 0.0, 0.025] as [number, number, number],
      gamma: [0.96, 0.99, 1.04] as [number, number, number],
      gain: [0.92, 0.98, 1.08] as [number, number, number],
      contrast: 1.14,
      saturation: 0.84,
      vignetteStrength: 0.32,
      grainIntensity: 0.028,
      toneMapping: 'agx',
    }),
  }),
  'golden-hour': Object.freeze({
    id: 'golden-hour',
    label: 'Golden Hour',
    ev100: 12.0,
    keyLight: Object.freeze({
      kelvinTemp: 3800,
      intensity: 3.4,
      azimuthDeg: 52,
      elevationDeg: 20,
      shadowSoftness: 0.42,
    }),
    keyToFillStops: 2.0,
    rimLight: Object.freeze({ kelvinTemp: 3400, intensityRatio: 0.42, azimuthOffsetDeg: 152 }),
    ibl: Object.freeze({
      skyZenith: '#385C94',
      skyHorizon: '#EBB97E',
      groundBounce: '#6B5139',
      envIntensity: 0.85,
      studioRoomWeight: 0.12,
    }),
    atmosphere: Object.freeze({
      fogColor: '#D4B08B',
      fogDensity: 0.018,
      heightFalloff: 0.1,
      volumetricStrength: 0.28,
    }),
    grade: Object.freeze({
      exposureStops: 0.08,
      kelvinTemp: 6200,
      tintMagentaGreen: 0.01,
      lift: [-0.006, -0.002, 0.012] as [number, number, number],
      gamma: [1.02, 1.0, 0.97] as [number, number, number],
      gain: [1.05, 1.01, 0.93] as [number, number, number],
      contrast: 1.06,
      saturation: 1.1,
      vignetteStrength: 0.18,
      grainIntensity: 0.016,
      toneMapping: 'agx',
    }),
  }),
  'dramatic-interior': Object.freeze({
    id: 'dramatic-interior',
    label: 'Dramatic Interior',
    ev100: 6.5,
    keyLight: Object.freeze({
      kelvinTemp: 3000,
      intensity: 2.8,
      azimuthDeg: 58,
      elevationDeg: 28,
      shadowSoftness: 0.55,
    }),
    keyToFillStops: 3.0,
    rimLight: Object.freeze({ kelvinTemp: 5200, intensityRatio: 0.38, azimuthOffsetDeg: 145 }),
    ibl: Object.freeze({
      skyZenith: '#1B1A22',
      skyHorizon: '#4A392E',
      groundBounce: '#2B221B',
      envIntensity: 0.35,
      studioRoomWeight: 0.45,
    }),
    atmosphere: Object.freeze({
      fogColor: '#2B2622',
      fogDensity: 0.014,
      heightFalloff: 0.06,
      volumetricStrength: 0.3,
    }),
    grade: Object.freeze({
      exposureStops: 0.0,
      kelvinTemp: 6200,
      tintMagentaGreen: 0.0,
      lift: [-0.012, -0.008, 0.008] as [number, number, number],
      gamma: [1.02, 1.0, 0.98] as [number, number, number],
      gain: [1.04, 1.0, 0.94] as [number, number, number],
      contrast: 1.18,
      saturation: 0.96,
      vignetteStrength: 0.34,
      grainIntensity: 0.024,
      toneMapping: 'agx',
    }),
  }),
  overcast: Object.freeze({
    id: 'overcast',
    label: 'Overcast',
    ev100: 12.5,
    keyLight: Object.freeze({
      kelvinTemp: 6500,
      intensity: 1.9,
      azimuthDeg: 22,
      elevationDeg: 66,
      shadowSoftness: 0.82,
    }),
    keyToFillStops: 0.8,
    rimLight: Object.freeze({ kelvinTemp: 6800, intensityRatio: 0.25, azimuthOffsetDeg: 140 }),
    ibl: Object.freeze({
      skyZenith: '#7B8794',
      skyHorizon: '#BFC7CE',
      groundBounce: '#5C6166',
      envIntensity: 1.1,
      studioRoomWeight: 0.25,
    }),
    atmosphere: Object.freeze({
      fogColor: '#B5BCC2',
      fogDensity: 0.024,
      heightFalloff: 0.09,
      volumetricStrength: 0.08,
    }),
    grade: Object.freeze({
      exposureStops: 0.0,
      kelvinTemp: 6600,
      tintMagentaGreen: -0.01,
      lift: [0.005, 0.005, 0.01] as [number, number, number],
      gamma: [0.99, 1.0, 1.01] as [number, number, number],
      gain: [0.98, 1.0, 1.02] as [number, number, number],
      contrast: 0.96,
      saturation: 0.9,
      vignetteStrength: 0.1,
      grainIntensity: 0.014,
      toneMapping: 'agx',
    }),
  }),
  'high-key-animation': Object.freeze({
    id: 'high-key-animation',
    label: 'High-Key Animation',
    ev100: 13.5,
    keyLight: Object.freeze({
      kelvinTemp: 5200,
      intensity: 2.7,
      azimuthDeg: 32,
      elevationDeg: 52,
      shadowSoftness: 0.65,
    }),
    keyToFillStops: 0.5,
    rimLight: Object.freeze({ kelvinTemp: 6000, intensityRatio: 0.4, azimuthOffsetDeg: 150 }),
    ibl: Object.freeze({
      skyZenith: '#6BA2E8',
      skyHorizon: '#EBF2FA',
      groundBounce: '#A8A29A',
      envIntensity: 1.15,
      studioRoomWeight: 0.45,
    }),
    atmosphere: Object.freeze({
      fogColor: '#E2EBF5',
      fogDensity: 0.008,
      heightFalloff: 0.05,
      volumetricStrength: 0.06,
    }),
    grade: Object.freeze({
      exposureStops: 0.12,
      kelvinTemp: 6400,
      tintMagentaGreen: 0,
      lift: [0.01, 0.01, 0.01] as [number, number, number],
      gamma: [1.02, 1.02, 1.01] as [number, number, number],
      gain: [1.02, 1.01, 1.0] as [number, number, number],
      contrast: 0.98,
      saturation: 1.14,
      vignetteStrength: 0.06,
      grainIntensity: 0.006,
      toneMapping: 'aces-filmic',
    }),
  }),
  'low-key-dramatic': Object.freeze({
    id: 'low-key-dramatic',
    label: 'Low-Key Dramatic',
    ev100: 4.5,
    keyLight: Object.freeze({
      kelvinTemp: 4400,
      intensity: 3.0,
      azimuthDeg: 78,
      elevationDeg: 26,
      shadowSoftness: 0.3,
    }),
    keyToFillStops: 4.0,
    rimLight: Object.freeze({ kelvinTemp: 6800, intensityRatio: 0.65, azimuthOffsetDeg: 162 }),
    ibl: Object.freeze({
      skyZenith: '#0A0C12',
      skyHorizon: '#232834',
      groundBounce: '#141519',
      envIntensity: 0.22,
      studioRoomWeight: 0.1,
    }),
    atmosphere: Object.freeze({
      fogColor: '#161A22',
      fogDensity: 0.016,
      heightFalloff: 0.08,
      volumetricStrength: 0.38,
    }),
    grade: Object.freeze({
      exposureStops: -0.08,
      kelvinTemp: 6400,
      tintMagentaGreen: 0,
      lift: [-0.018, -0.014, -0.004] as [number, number, number],
      gamma: [0.98, 0.99, 1.02] as [number, number, number],
      gain: [1.05, 1.01, 0.96] as [number, number, number],
      contrast: 1.24,
      saturation: 0.88,
      vignetteStrength: 0.38,
      grainIntensity: 0.026,
      toneMapping: 'agx',
    }),
  }),
  fantasy: Object.freeze({
    id: 'fantasy',
    label: 'Fantasy',
    ev100: 9.5,
    keyLight: Object.freeze({
      kelvinTemp: 4800,
      intensity: 3.2,
      azimuthDeg: 45,
      elevationDeg: 32,
      shadowSoftness: 0.5,
    }),
    keyToFillStops: 2.2,
    rimLight: Object.freeze({ kelvinTemp: 8200, intensityRatio: 0.6, azimuthOffsetDeg: 158 }),
    ibl: Object.freeze({
      skyZenith: '#2C2A66',
      skyHorizon: '#7CB8C8',
      groundBounce: '#3B2F4A',
      envIntensity: 0.88,
      studioRoomWeight: 0.15,
    }),
    atmosphere: Object.freeze({
      fogColor: '#5B6A8C',
      fogDensity: 0.028,
      heightFalloff: 0.14,
      volumetricStrength: 0.42,
    }),
    grade: Object.freeze({
      exposureStops: 0.05,
      kelvinTemp: 6300,
      tintMagentaGreen: 0.04,
      lift: [-0.008, 0.0, 0.02] as [number, number, number],
      gamma: [1.01, 1.0, 1.03] as [number, number, number],
      gain: [1.04, 1.01, 1.06] as [number, number, number],
      contrast: 1.12,
      saturation: 1.22,
      vignetteStrength: 0.24,
      grainIntensity: 0.015,
      toneMapping: 'aces-filmic',
    }),
  }),
  'neutral-photoreal': Object.freeze({
    id: 'neutral-photoreal',
    label: 'Neutral Photoreal',
    ev100: 13.0,
    keyLight: Object.freeze({
      kelvinTemp: 5500,
      intensity: 2.9,
      azimuthDeg: 36,
      elevationDeg: 42,
      shadowSoftness: 0.4,
    }),
    keyToFillStops: 1.2,
    rimLight: Object.freeze({ kelvinTemp: 5800, intensityRatio: 0.3, azimuthOffsetDeg: 145 }),
    ibl: Object.freeze({
      skyZenith: '#6283B0',
      skyHorizon: '#CED6DE',
      groundBounce: '#686868',
      envIntensity: 1.0,
      studioRoomWeight: 0.35,
    }),
    atmosphere: Object.freeze({
      fogColor: '#CFD4D8',
      fogDensity: 0.006,
      heightFalloff: 0.04,
      volumetricStrength: 0.04,
    }),
    grade: Object.freeze({
      exposureStops: 0,
      kelvinTemp: 6500,
      tintMagentaGreen: 0,
      lift: [0, 0, 0] as [number, number, number],
      gamma: [1, 1, 1] as [number, number, number],
      gain: [1, 1, 1] as [number, number, number],
      contrast: 1.0,
      saturation: 1.0,
      vignetteStrength: 0.0,
      grainIntensity: 0.0,
      toneMapping: 'agx',
    }),
  }),
});

export const DEFAULT_LIGHTING_PROFILE_ID: LightingProfileId = 'natural-daylight';

export function resolveLightingProfile(
  id?: LightingProfileId,
  customRegistry?: Readonly<Record<string, LightingProfile>>
): LightingProfile {
  if (!id) return CORE_LIGHTING_PROFILES[DEFAULT_LIGHTING_PROFILE_ID];
  if (customRegistry && id in customRegistry) {
    return customRegistry[id];
  }
  if (id in CORE_LIGHTING_PROFILES) {
    return CORE_LIGHTING_PROFILES[id];
  }
  return CORE_LIGHTING_PROFILES[DEFAULT_LIGHTING_PROFILE_ID];
}

export interface ResolveEffectiveGradeInput {
  styleProfile: StyleProfile;
  lightingProfile: LightingProfile;
  sceneOverride?: Partial<LinearGradeConfig>;
  shotOverride?: Partial<LinearGradeConfig>;
}

/**
 * Deterministic grade & tone-map resolution with explicit field-level precedence (`DL-23`):
 * - General grading fields: `Lighting < Scene < Shot`
 * - `toneMapping`: `ShotOverride ?? SceneOverride ?? StyleProfile ?? LightingProfile ?? 'agx'`
 *   so pairing `feature-animation` (`aces-filmic`) or `graphic-comic` (`neutral`) with
 *   `natural-daylight` (`agx`) never silently overrides the style's tone map.
 */
export function resolveEffectiveGrade(input: ResolveEffectiveGradeInput): LinearGradeConfig {
  const { styleProfile, lightingProfile, sceneOverride, shotOverride } = input;
  const merged: LinearGradeConfig = {
    ...lightingProfile.grade,
    ...(sceneOverride ?? {}),
    ...(shotOverride ?? {}),
  };
  const toneMapping: ToneMappingMode =
    shotOverride?.toneMapping ??
    sceneOverride?.toneMapping ??
    styleProfile.toneMapping ??
    lightingProfile.grade.toneMapping ??
    'agx';
  return {
    ...merged,
    toneMapping,
  };
}

function srgbToLinear(c: number): number {
  const v = Math.max(0, Math.min(1, c));
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

/**
 * Deterministic correlated color temperature (Kelvin 1000K..15000K) to linear RGB
 * using Tanner Helland's blackbody approximation.
 */
export function kelvinToLinearRgb(kelvin: number): [number, number, number] {
  const temp = Math.max(1000, Math.min(15000, kelvin)) / 100;
  let r: number;
  let g: number;
  let b: number;

  if (temp <= 66) {
    r = 255;
    g = 99.4708025861 * Math.log(temp) - 161.1195681661;
    b = temp <= 19 ? 0 : 138.5177312231 * Math.log(temp - 10) - 305.0447927307;
  } else {
    r = 329.698727446 * (temp - 60) ** -0.1332047592;
    g = 288.1221695283 * (temp - 60) ** -0.0755148492;
    b = 255;
  }

  return [
    srgbToLinear(Math.max(0, Math.min(255, r)) / 255),
    srgbToLinear(Math.max(0, Math.min(255, g)) / 255),
    srgbToLinear(Math.max(0, Math.min(255, b)) / 255),
  ];
}

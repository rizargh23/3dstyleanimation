import type { LightingProfile } from '../../../Engine3D/Core/contracts/lighting';

/**
 * BeforeTheDawn Fajr Sky signature lighting profile adapted onto V6 `LightingProfile`.
 * Kept strictly inside `Projects/BeforeTheDawn/` so core Engine3D stays brand-neutral.
 */
export const BTD_LIGHTING_PROFILES: Readonly<Record<string, LightingProfile>> = Object.freeze({
  'fajr-dawn': Object.freeze({
    id: 'fajr-dawn',
    label: 'Fajr Dawn (Before the Dawn)',
    ev100: 10.5,
    keyLight: Object.freeze({
      kelvinTemp: 3600,
      intensity: 3.1,
      azimuthDeg: 54,
      elevationDeg: 18,
      shadowSoftness: 0.44,
    }),
    keyToFillStops: 2.3,
    rimLight: Object.freeze({ kelvinTemp: 7600, intensityRatio: 0.46, azimuthOffsetDeg: 152 }),
    ibl: Object.freeze({
      skyZenith: '#131B2E',
      skyHorizon: '#E8A86B',
      groundBounce: '#2E4369',
      envIntensity: 0.82,
      studioRoomWeight: 0.08,
    }),
    atmosphere: Object.freeze({
      fogColor: '#2E4369',
      fogDensity: 0.02,
      heightFalloff: 0.11,
      volumetricStrength: 0.28,
    }),
    grade: Object.freeze({
      exposureStops: 0.04,
      kelvinTemp: 6200,
      tintMagentaGreen: 0.015,
      lift: [-0.012, -0.004, 0.022] as [number, number, number],
      gamma: [1.02, 1.0, 0.98] as [number, number, number],
      gain: [1.06, 1.01, 0.94] as [number, number, number],
      contrast: 1.08,
      saturation: 1.04,
      vignetteStrength: 0.22,
      grainIntensity: 0.018,
      toneMapping: 'agx',
    }),
  }),
});

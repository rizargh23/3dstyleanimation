import type { StyleProfile, StyleProfileId } from '../Core/contracts/styleProfile';

export const CORE_STYLE_PROFILES: Readonly<Record<string, StyleProfile>> = Object.freeze({
  photorealistic: Object.freeze({
    id: 'photorealistic',
    label: 'Photorealistic',
    shading: 'pbr',
    toneMapping: 'agx',
    diffuseBands: 0,
    outline: Object.freeze({ mode: 'none', widthPx: 0, lightFade: 0, color: '#000000' }),
    skin: Object.freeze({
      sssMode: 'penner-lut',
      sssTint: [0.85, 0.36, 0.25] as [number, number, number],
      poreStrength: 1.0,
      roughnessFloor: 0.04,
    }),
    npr: Object.freeze({
      halftone: 0,
      brushstroke: 0,
      normalSphereBlend: 0,
      chromaticOffset: 0,
    }),
    faceRenderMode: 'hybrid-3d',
    timing: Object.freeze({ bodyCadence: 'ones', fxCadence: 'ones' }),
    animationDefaults: Object.freeze({ physicsWeight: 1.0, artisticOverrideWeight: 0.0 }),
    microDetailIntensity: 1.0,
    geometryExaggeration: 1.0,
    facialExaggeration: 1.0,
  }),
  'cinematic-realism': Object.freeze({
    id: 'cinematic-realism',
    label: 'Cinematic Realism',
    shading: 'pbr',
    toneMapping: 'agx',
    diffuseBands: 0,
    outline: Object.freeze({ mode: 'none', widthPx: 0, lightFade: 0, color: '#000000' }),
    skin: Object.freeze({
      sssMode: 'penner-lut',
      sssTint: [0.86, 0.38, 0.27] as [number, number, number],
      poreStrength: 0.92,
      roughnessFloor: 0.06,
    }),
    npr: Object.freeze({
      halftone: 0,
      brushstroke: 0,
      normalSphereBlend: 0,
      chromaticOffset: 0,
    }),
    faceRenderMode: 'hybrid-3d',
    timing: Object.freeze({ bodyCadence: 'ones', fxCadence: 'ones' }),
    animationDefaults: Object.freeze({ physicsWeight: 0.95, artisticOverrideWeight: 0.08 }),
    microDetailIntensity: 0.95,
    geometryExaggeration: 1.0,
    facialExaggeration: 1.04,
  }),
  'expressive-cinematic-realism': Object.freeze({
    id: 'expressive-cinematic-realism',
    label: 'Expressive Cinematic Realism',
    shading: 'hybrid-ecr',
    toneMapping: 'agx',
    diffuseBands: 0,
    outline: Object.freeze({ mode: 'none', widthPx: 0, lightFade: 0.3, color: '#1A1614' }),
    skin: Object.freeze({
      sssMode: 'penner-lut',
      sssTint: [0.88, 0.42, 0.3] as [number, number, number],
      poreStrength: 0.85,
      roughnessFloor: 0.08,
    }),
    npr: Object.freeze({
      halftone: 0,
      brushstroke: 0,
      normalSphereBlend: 0,
      chromaticOffset: 0,
    }),
    faceRenderMode: 'hybrid-3d',
    timing: Object.freeze({ bodyCadence: 'ones', fxCadence: 'ones' }),
    animationDefaults: Object.freeze({ physicsWeight: 0.9, artisticOverrideWeight: 0.15 }),
    microDetailIntensity: 0.85,
    geometryExaggeration: 1.03,
    facialExaggeration: 1.12,
  }),
  'stylized-realism': Object.freeze({
    id: 'stylized-realism',
    label: 'Stylized Realism',
    shading: 'hybrid-ecr',
    toneMapping: 'agx',
    diffuseBands: 0,
    outline: Object.freeze({ mode: 'none', widthPx: 0, lightFade: 0.4, color: '#1F1A17' }),
    skin: Object.freeze({
      sssMode: 'wrap',
      sssTint: [0.92, 0.46, 0.32] as [number, number, number],
      poreStrength: 0.45,
      roughnessFloor: 0.18,
    }),
    npr: Object.freeze({
      halftone: 0,
      brushstroke: 0.18,
      normalSphereBlend: 0.15,
      chromaticOffset: 0,
    }),
    faceRenderMode: 'hybrid-3d',
    timing: Object.freeze({ bodyCadence: 'ones', fxCadence: 'ones' }),
    animationDefaults: Object.freeze({ physicsWeight: 0.8, artisticOverrideWeight: 0.35 }),
    microDetailIntensity: 0.65,
    geometryExaggeration: 1.08,
    facialExaggeration: 1.22,
  }),
  'feature-animation': Object.freeze({
    id: 'feature-animation',
    label: 'Feature Animation',
    shading: 'hybrid-ecr',
    toneMapping: 'aces-filmic',
    diffuseBands: 0,
    outline: Object.freeze({ mode: 'none', widthPx: 0, lightFade: 0, color: '#000000' }),
    skin: Object.freeze({
      sssMode: 'wrap',
      sssTint: [0.95, 0.5, 0.36] as [number, number, number],
      poreStrength: 0.2,
      roughnessFloor: 0.22,
    }),
    npr: Object.freeze({
      halftone: 0,
      brushstroke: 0,
      normalSphereBlend: 0.25,
      chromaticOffset: 0,
    }),
    faceRenderMode: 'hybrid-3d',
    timing: Object.freeze({ bodyCadence: 'ones', fxCadence: 'ones' }),
    animationDefaults: Object.freeze({ physicsWeight: 0.7, artisticOverrideWeight: 0.65 }),
    microDetailIntensity: 0.45,
    geometryExaggeration: 1.15,
    facialExaggeration: 1.38,
  }),
  'anime-cinematic': Object.freeze({
    id: 'anime-cinematic',
    label: 'Anime Cinematic',
    shading: 'cel-stylized',
    toneMapping: 'agx',
    diffuseBands: 3,
    outline: Object.freeze({ mode: 'edge-post', widthPx: 1.2, lightFade: 0.65, color: '#1C1924' }),
    skin: Object.freeze({
      sssMode: 'wrap',
      sssTint: [0.96, 0.56, 0.46] as [number, number, number],
      poreStrength: 0,
      roughnessFloor: 0.3,
    }),
    npr: Object.freeze({
      halftone: 0,
      brushstroke: 0,
      normalSphereBlend: 0.85,
      chromaticOffset: 0,
    }),
    faceRenderMode: 'stylized-3d',
    timing: Object.freeze({ bodyCadence: 'twos', fxCadence: 'twos' }),
    animationDefaults: Object.freeze({ physicsWeight: 0.65, artisticOverrideWeight: 0.7 }),
    microDetailIntensity: 0.2,
    geometryExaggeration: 1.12,
    facialExaggeration: 1.3,
  }),
  painterly: Object.freeze({
    id: 'painterly',
    label: 'Painterly',
    shading: 'painterly',
    toneMapping: 'agx',
    diffuseBands: 0,
    outline: Object.freeze({ mode: 'edge-post', widthPx: 0.8, lightFade: 0.55, color: '#2B211A' }),
    skin: Object.freeze({
      sssMode: 'wrap',
      sssTint: [0.9, 0.48, 0.34] as [number, number, number],
      poreStrength: 0.15,
      roughnessFloor: 0.24,
    }),
    npr: Object.freeze({
      halftone: 0,
      brushstroke: 0.72,
      normalSphereBlend: 0.35,
      chromaticOffset: 0,
    }),
    faceRenderMode: 'stylized-3d',
    timing: Object.freeze({ bodyCadence: 'twos', fxCadence: 'twos' }),
    animationDefaults: Object.freeze({ physicsWeight: 0.75, artisticOverrideWeight: 0.5 }),
    microDetailIntensity: 0.35,
    geometryExaggeration: 1.06,
    facialExaggeration: 1.18,
  }),
  'graphic-comic': Object.freeze({
    id: 'graphic-comic',
    label: 'Graphic / Comic',
    shading: 'cel-stylized',
    toneMapping: 'neutral',
    diffuseBands: 2,
    outline: Object.freeze({ mode: 'edge-post', widthPx: 1.8, lightFade: 0.35, color: '#111116' }),
    skin: Object.freeze({
      sssMode: 'none',
      sssTint: [0.9, 0.55, 0.45] as [number, number, number],
      poreStrength: 0,
      roughnessFloor: 0.36,
    }),
    npr: Object.freeze({
      halftone: 0.55,
      brushstroke: 0.2,
      normalSphereBlend: 0.65,
      chromaticOffset: 0.0012,
    }),
    faceRenderMode: 'decal-2d',
    timing: Object.freeze({ bodyCadence: 'twos', fxCadence: 'threes' }),
    animationDefaults: Object.freeze({ physicsWeight: 0.6, artisticOverrideWeight: 0.75 }),
    microDetailIntensity: 0.1,
    geometryExaggeration: 1.18,
    facialExaggeration: 1.42,
  }),
  fantasy: Object.freeze({
    id: 'fantasy',
    label: 'Fantasy',
    shading: 'pbr',
    toneMapping: 'aces-filmic',
    diffuseBands: 0,
    outline: Object.freeze({ mode: 'none', widthPx: 0, lightFade: 0, color: '#000000' }),
    skin: Object.freeze({
      sssMode: 'wrap',
      sssTint: [0.94, 0.48, 0.42] as [number, number, number],
      poreStrength: 0.6,
      roughnessFloor: 0.1,
    }),
    npr: Object.freeze({
      halftone: 0,
      brushstroke: 0,
      normalSphereBlend: 0,
      chromaticOffset: 0,
    }),
    faceRenderMode: 'hybrid-3d',
    timing: Object.freeze({ bodyCadence: 'ones', fxCadence: 'ones' }),
    animationDefaults: Object.freeze({ physicsWeight: 0.85, artisticOverrideWeight: 0.4 }),
    microDetailIntensity: 0.75,
    geometryExaggeration: 1.08,
    facialExaggeration: 1.2,
  }),
  minimalist: Object.freeze({
    id: 'minimalist',
    label: 'Minimalist',
    shading: 'pbr',
    toneMapping: 'neutral',
    diffuseBands: 0,
    outline: Object.freeze({ mode: 'none', widthPx: 0, lightFade: 0, color: '#000000' }),
    skin: Object.freeze({
      sssMode: 'wrap',
      sssTint: [0.85, 0.55, 0.46] as [number, number, number],
      poreStrength: 0,
      roughnessFloor: 0.38,
    }),
    npr: Object.freeze({
      halftone: 0,
      brushstroke: 0,
      normalSphereBlend: 0.3,
      chromaticOffset: 0,
    }),
    faceRenderMode: 'decal-2d',
    timing: Object.freeze({ bodyCadence: 'ones', fxCadence: 'ones' }),
    animationDefaults: Object.freeze({ physicsWeight: 0.8, artisticOverrideWeight: 0.2 }),
    microDetailIntensity: 0,
    geometryExaggeration: 1.0,
    facialExaggeration: 1.0,
  }),
});

export const DEFAULT_STYLE_PROFILE_ID: StyleProfileId = 'expressive-cinematic-realism';

const STYLE_PROFILE_ALIASES: Readonly<Record<string, string>> = Object.freeze({
  ecr: 'expressive-cinematic-realism',
});

export function resolveStyleProfile(
  id?: StyleProfileId,
  customRegistry?: Readonly<Record<string, StyleProfile>>
): StyleProfile {
  if (!id) return CORE_STYLE_PROFILES[DEFAULT_STYLE_PROFILE_ID];
  const canonical = STYLE_PROFILE_ALIASES[id] ?? id;
  if (customRegistry && canonical in customRegistry) {
    return customRegistry[canonical];
  }
  if (canonical in CORE_STYLE_PROFILES) {
    return CORE_STYLE_PROFILES[canonical];
  }
  return CORE_STYLE_PROFILES[DEFAULT_STYLE_PROFILE_ID];
}

export interface DefineStyleProfileInput extends Partial<Omit<StyleProfile, 'id' | 'outline' | 'skin' | 'npr' | 'timing' | 'animationDefaults'>> {
  id: StyleProfileId;
  extends?: StyleProfileId;
  outline?: Partial<StyleProfile['outline']>;
  skin?: Partial<StyleProfile['skin']>;
  npr?: Partial<StyleProfile['npr']>;
  timing?: Partial<StyleProfile['timing']>;
  animationDefaults?: Partial<StyleProfile['animationDefaults']>;
}

/**
 * Pure immutable builder for registering custom client `StyleProfile` presets without core edits.
 */
export function defineStyleProfile(
  input: DefineStyleProfileInput,
  customRegistry?: Readonly<Record<string, StyleProfile>>
): StyleProfile {
  const base = resolveStyleProfile(input.extends ?? DEFAULT_STYLE_PROFILE_ID, customRegistry);
  return Object.freeze({
    ...base,
    ...input,
    id: input.id,
    label: input.label ?? input.id,
    outline: Object.freeze({ ...base.outline, ...(input.outline ?? {}) }),
    skin: Object.freeze({ ...base.skin, ...(input.skin ?? {}) }),
    npr: Object.freeze({ ...base.npr, ...(input.npr ?? {}) }),
    timing: Object.freeze({ ...base.timing, ...(input.timing ?? {}) }),
    animationDefaults: Object.freeze({
      ...base.animationDefaults,
      ...(input.animationDefaults ?? {}),
    }),
  });
}

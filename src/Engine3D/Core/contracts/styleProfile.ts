import type { CadenceSpec, HeadFaceMode, SubsurfaceMode, ToneMappingMode } from './types';

export type StyleProfileId =
  | 'photorealistic'
  | 'cinematic-realism'
  | 'expressive-cinematic-realism'
  | 'stylized-realism'
  | 'feature-animation'
  | 'anime-cinematic'
  | 'painterly'
  | 'graphic-comic'
  | 'fantasy'
  | 'minimalist'
  | (string & {});

export interface StyleProfileOutline {
  mode: 'none' | 'edge-post' | 'hull-legacy';
  widthPx: number;
  lightFade: number;
  color: string;
}

export interface StyleProfileSkin {
  sssMode: Exclude<SubsurfaceMode, 'thin-foliage'>;
  sssTint: [number, number, number];
  poreStrength: number;
  roughnessFloor: number;
}

export interface StyleProfileNpr {
  halftone: number;
  brushstroke: number;
  normalSphereBlend: number;
  chromaticOffset: number;
}

export interface StyleProfileTiming {
  bodyCadence: CadenceSpec;
  fxCadence: CadenceSpec;
}

export interface StyleProfileAnimationDefaults {
  physicsWeight: number;
  artisticOverrideWeight: number;
}

export interface StyleProfile {
  id: StyleProfileId;
  label: string;
  shading: 'pbr' | 'hybrid-ecr' | 'cel-stylized' | 'painterly';
  toneMapping: ToneMappingMode;
  /** 0 = continuous PBR; 2..3 = quantized cel bands. */
  diffuseBands: number;
  outline: StyleProfileOutline;
  skin: StyleProfileSkin;
  npr: StyleProfileNpr;
  faceRenderMode: HeadFaceMode;
  timing: StyleProfileTiming;
  animationDefaults: StyleProfileAnimationDefaults;
  /** 0..1 surface micro-detail strength multiplier. */
  microDetailIntensity: number;
  /** Optional geometry exaggeration factor (1.0 = canonical). */
  geometryExaggeration: number;
  /** Optional facial expression exaggeration multiplier (1.0 = canonical). */
  facialExaggeration: number;
}

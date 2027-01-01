import type { StyleProfileId } from './styleProfile';
import type { QualityTierId, RenderMode, ToneMappingMode } from './types';

export interface RenderPipelineConfig {
  mode: 'legacy-v5' | 'v6-hdr';
  tier: QualityTierId;
  renderMode: RenderMode;
  /** preview default 0.5..0.75; final default 1.0 (GIF previews use 0.35). */
  outputScale?: number;
  styleProfile: StyleProfileId;
  hdrBuffer: boolean;
  toneMapping: ToneMappingMode;
  exposure: number;
  ibl: {
    enabled: boolean;
    source: 'procedural-sky' | 'room-environment' | 'custom-hdri';
    intensity: number;
    pmremResolution: 128 | 256;
  };
  /** MSAA resolves BEFORE post-passes; FXAA/SMAA run strictly AFTER OutputPass on LDR [0..1]. */
  antiAliasing: 'none' | 'fxaa' | 'smaa' | 'msaa4' | 'msaa4+smaa' | 'ssaa2';
  ao: {
    enabled: boolean;
    technique: 'none' | 'deterministic-gtao';
    scale: 0.5 | 1.0;
    intensity: number;
    radius: number;
  };
  shadows: {
    technique: 'none' | 'pcf-soft' | 'vsm' | 'pcss' | 'csm-pcf' | 'csm-pcss';
    mapSize: 512 | 1024 | 2048 | 4096;
    cascades: 1 | 2 | 3;
    maxDistance: number;
    softness: number;
  };
  bloom: { enabled: boolean; threshold: number; strength: number; radius: number };
  dof: {
    enabled: boolean;
    focalLengthMm: number;
    fStop: number;
    sensorWidthMm: number;
    focusDistance: number;
    halfRes: boolean;
    maxBokehPx: number;
  };
  motionBlur: { enabled: boolean; shutterAngleDeg: number; maxSamples: 5 | 9 | 15 };
  volumetrics: { enabled: boolean; depthSoftFade: boolean; aerialPerspective: boolean };
  planarReflections: { enabled: boolean; scale: number; blurLevels: 0 | 2 | 3 };
  gradingInCanvas: boolean;
  ssaaScale: 1 | 1.5 | 2;
}

export interface RenderTelemetrySnapshot {
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  programs: number;
  renderTargets: number;
  estimatedVramMb: number;
  maxTextureSize?: number;
  bootMs?: number;
  frameRenderMs?: number;
}

export interface RenderBudgetLimit {
  tier: Exclude<QualityTierId, 'adaptive'>;
  maxVramMb: number;
  maxTextureRes: 256 | 512 | 1024 | 2048;
  maxDrawCalls: number;
  maxTriangles: number;
  targetFrameMs: number;
  shadowMapSize: 512 | 1024 | 2048 | 4096;
}

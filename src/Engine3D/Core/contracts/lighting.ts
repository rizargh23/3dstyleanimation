import type { RenderPipelineConfig } from './renderPipeline';
import type { ToneMappingMode } from './types';

export type LightingProfileId =
  | 'natural-daylight'
  | 'warm-sunset'
  | 'cool-moonlight'
  | 'golden-hour'
  | 'dramatic-interior'
  | 'overcast'
  | 'high-key-animation'
  | 'low-key-dramatic'
  | 'fantasy'
  | 'neutral-photoreal'
  | (string & {});

export interface LinearGradeConfig {
  exposureStops: number;
  kelvinTemp: number;
  tintMagentaGreen: number;
  lift: [number, number, number];
  gamma: [number, number, number];
  gain: [number, number, number];
  contrast: number;
  saturation: number;
  vignetteStrength: number;
  /** Deterministic spatial-XY hash grain only (never time-random). */
  grainIntensity: number;
  /** Optional: StyleProfile.toneMapping takes precedence over LightingProfile.grade.toneMapping. */
  toneMapping?: ToneMappingMode;
}

export interface LightingProfile {
  id: LightingProfileId;
  label: string;
  ev100: number;
  keyLight: {
    kelvinTemp: number;
    intensity: number;
    azimuthDeg: number;
    elevationDeg: number;
    shadowSoftness: number;
  };
  keyToFillStops: number;
  rimLight: {
    kelvinTemp: number;
    intensityRatio: number;
    azimuthOffsetDeg: number;
  };
  ibl: {
    skyZenith: string;
    skyHorizon: string;
    groundBounce: string;
    envIntensity: number;
    studioRoomWeight: number;
  };
  atmosphere: {
    fogColor: string;
    fogDensity: number;
    heightFalloff: number;
    volumetricStrength: number;
  };
  grade: LinearGradeConfig;
}

export interface ShotPreset {
  id: string;
  emotionIntent: 'awe' | 'intimacy' | 'isolation' | 'tension' | 'observation' | 'urgency' | 'heroic';
  shotScale: 'establishing' | 'wide' | 'medium-wide' | 'medium' | 'ots' | 'closeup' | 'extreme-closeup';
  lens: {
    focalLengthMm: number;
    sensorFormat: 'full-frame' | 'super35' | 'aps-c' | 'anamorphic-2x';
    fStop: number;
    focusMode: 'manual' | 'target' | 'rack';
    focusDistanceM?: number;
    focusTargetId?: string;
  };
  framingRule: 'rule-of-thirds' | 'center-vertical' | 'golden-ratio' | 'ots-stack' | 'symmetrical';
  minHeadroomPct: { portrait916: number; landscape169: number };
  cameraMove: 'locked' | 'push-in' | 'pull-back' | 'crane' | 'arc' | 'whip-pan' | 'handheld';
  handheldIntensity: number;
  dutchRollDeg?: number;
  transitionBlendSec?: number;
  dofOverride?: Partial<RenderPipelineConfig['dof']>;
  gradeOverride?: Partial<LinearGradeConfig>;
}

import type { StyleProfileId } from './styleProfile';
import type { HeadFaceMode } from './types';

export interface GarmentLayerSpec {
  id: string;
  slot: 'base' | 'mid' | 'outer' | 'footwear' | 'headgear' | 'accessory';
  assetUri?: string;
  proceduralArchetype?: string;
  bodyMaskRegions?: string[];
  materialOverrideId?: string;
}

export interface CharacterBodySpec {
  canon: 'realistic-7.5h' | 'heroic-8h' | 'stylized' | 'custom';
  ageYears: number;
  /** 0 = feminine baseline, 1 = masculine baseline (continuous). */
  sexPresentation: number;
  heightMeters: number;
  /** Normalized body mass index factor (0..1, 0.5 = median). */
  weight: number;
  /** Normalized musculature factor (0..1). */
  muscle: number;
  waistToHipRatio?: number;
  ethnicBlend: { african: number; asian: number; caucasian: number };
  posturePitchBiasRad?: number;
}

export interface CharacterFaceSpec {
  mode: HeadFaceMode;
  asymmetrySeed: string;
  asymmetryStrength: number;
  structure: Record<string, number>;
}

export interface CharacterSpec {
  id: string;
  styleProfile: StyleProfileId;
  meshSource: 'auto' | 'glb' | 'procedural';
  skinningMode: 'lbs' | 'dqs';
  skeletonProfile: 'humanoid-v6' | 'humanoid-v5';
  lodPolicy: 'auto-distance' | 'lod0' | 'lod1' | 'lod2' | 'lod3';
  body: CharacterBodySpec;
  face: CharacterFaceSpec;
  garmentLayers: GarmentLayerSpec[];
}

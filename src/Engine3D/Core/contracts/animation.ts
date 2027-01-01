import type { CadenceSpec } from './types';

export interface BoneMaskSpec {
  includeBones: string[];
  feather?: number;
}

export interface PerformanceLayerBlendPolicy {
  physicsWeight: number;
  artisticOverrideWeight: number;
  arcBoost?: number;
  followThroughMultiplier?: number;
}

export interface PerformanceLayer {
  id: string;
  priority: number;
  weight: number;
  blendMode: 'override' | 'additive' | 'masked';
  mask?: BoneMaskSpec;
  cadence: CadenceSpec;
  blendPolicy: PerformanceLayerBlendPolicy;
}

export interface GripSocketSpec {
  id: string;
  hand: 'left' | 'right' | 'both';
  /** Local-space grip position relative to object root (meters). */
  localPosition: [number, number, number];
  /** Local-space grip orientation Euler XYZ (radians). */
  localRotationEuler: [number, number, number];
  gripPose: 'relaxed' | 'open' | 'pinch' | 'power' | 'point' | 'palm-push';
}

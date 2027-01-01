import type { SubsurfaceMode } from './types';

export type MaterialCategory =
  | 'skin'
  | 'hair'
  | 'cloth'
  | 'leather'
  | 'wood'
  | 'stone'
  | 'metal'
  | 'glass'
  | 'water'
  | 'soil'
  | 'sand'
  | 'foliage'
  | 'ceramic'
  | 'paint'
  | 'fur'
  | 'feathers'
  | 'scales';

export interface SurfaceLayerSpec {
  category: MaterialCategory;
  baseColor: string;
  roughness: number;
  metalness?: number;
  sheen?: { intensity: number; color: string; roughness: number };
  clearcoat?: { intensity: number; roughness: number };
  anisotropy?: { strength: number; rotation: number; dualLobeShift?: [number, number] };
  subsurface?: { mode: SubsurfaceMode; tint: string; scatterRadius: number };
  transmission?: {
    factor: number;
    ior: number;
    thickness: number;
    attenuationColor?: string;
    attenuationDistance?: number;
    dispersion?: number;
  };
  iridescence?: { intensity: number; ior: number; thicknessNm: [number, number] };
  maps?: {
    albedoId?: string;
    normalId?: string;
    ormHeightId?: string;
    poreDetailId?: string;
    repeat?: [number, number];
    triplanar?: 'off' | 'object' | 'world';
  };
}

export interface MaterialWeatheringSpec {
  wearAmount: number;
  dirtAmount: number;
  wetness: number;
  heightContrast: number;
  wearColor?: string;
  dirtColor?: string;
}

export interface MaterialProfile {
  id: string;
  seed: number;
  base: SurfaceLayerSpec;
  overlay?: SurfaceLayerSpec;
  weathering?: MaterialWeatheringSpec;
}

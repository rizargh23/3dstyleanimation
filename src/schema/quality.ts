/**
 * Quality Profiles, Hybrid Stylized-PBR Material Modes & Cinematic Color Grading Schema (v4.0).
 * Keeps BeforeTheDawn's approved Cel-Shaded Diorama identity as default while exposing
 * full procedural PBR, planar reflections, bloom, DoF, god rays, and color grading presets.
 */

export type QualityProfileId = 'ultra' | 'high' | 'medium' | 'low' | 'adaptive';

export type MaterialMode = 'cel-shaded' | 'hybrid-stylized-pbr' | 'cinematic-pbr';

export type PbrMaterialPresetId =
  | 'aged-stone'
  | 'weathered-wood'
  | 'bronze-patina'
  | 'forged-iron'
  | 'woven-linen'
  | 'wet-cobble'
  | 'sandstone'
  | 'polished-marble'
  | 'leather-worn'
  | 'packed-snow';

export type ColorLutPresetId =
  | 'none'
  | 'fajr-cinematic'
  | 'warm-parchment'
  | 'alpine-cold'
  | 'nocturne-teal'
  | 'archival-sepia';

export interface QualityProfileConfig {
  id: Exclude<QualityProfileId, 'adaptive'>;
  label: string;
  shadowMapSize: 512 | 1024 | 2048;
  planarReflections: boolean;
  planarReflectionScale: number;
  pbrNormalMaps: boolean;
  triplanarMapping: boolean;
  bloomEnabled: boolean;
  dofEnabled: boolean;
  godRaysEnabled: boolean;
  maxInstancedCount: number;
  lodDistanceScale: number;
  particleMultiplier: number;
  reflectionBlurTaps: number;
}

export interface ColorGradingSpec {
  /** Linear exposure multiplier (default 1.0) */
  exposure?: number;
  /** Contrast multiplier around mid-gray (default 1.0, range 0.6..1.5) */
  contrast?: number;
  /** Saturation multiplier (default 1.0, range 0..1.8) */
  saturation?: number;
  /** White balance temperature shift (-1 cool .. +1 warm) */
  whiteBalance?: number;
  /** Shadow Lift RGB offset (-0.3..0.3) */
  lift?: [number, number, number];
  /** Midtone Gamma RGB exponent (0.6..1.6) */
  gamma?: [number, number, number];
  /** Highlight Gain RGB multiplier (0.6..1.6) */
  gain?: [number, number, number];
  /** Reusable named color-grading look-up preset */
  lutPreset?: ColorLutPresetId;
  /** Strength of LUT preset blend (0..1, default 0.65) */
  lutIntensity?: number;
}

export interface DepthOfFieldSpec {
  enabled?: boolean;
  /** Focal plane distance in meters */
  focusDistance: number;
  /** Simulated f-stop aperture (lower = stronger shallow DoF, e.g. 1.8..16) */
  aperture: number;
  /** Max optical edge falloff blur in px (default 5) */
  maxBlurPx?: number;
}

export interface GodRaysSpec {
  position: [number, number, number];
  target?: [number, number, number];
  color?: string;
  intensity?: number;
  rayCount?: number;
  length?: number;
  spread?: number;
}

export interface ProceduralTerrainSpec {
  kind:
    | 'rolling-hills'
    | 'alpine-valley'
    | 'desert-dunes'
    | 'coastal-cliff'
    | 'river-valley'
    | 'flat-courtyard';
  width?: number;
  depth?: number;
  segments?: number;
  heightScale?: number;
  seed?: number;
  materialPreset?: PbrMaterialPresetId;
  baseColor?: string;
  ridgeColor?: string;
  peakColor?: string;
  yOffset?: number;
  /** Flat radius centered at (0,0) for staging characters/buildings cleanly */
  flatCenterRadius?: number;
}

export interface WaterBodySpec {
  position?: [number, number, number];
  width?: number;
  depth?: number;
  color?: string;
  deepColor?: string;
  foamColor?: string;
  waveHeight?: number;
  waveSpeed?: number;
  flowDirection?: [number, number];
  enablePlanarReflection?: boolean;
  reflectionOpacity?: number;
}

export type InstancedScatterKind =
  | 'pine-trees'
  | 'olive-trees'
  | 'palm-trees'
  | 'boulders'
  | 'grass-tufts'
  | 'desert-scrub';

export interface InstancedScatterSpec {
  kind: InstancedScatterKind;
  count: number;
  seed?: number;
  areaWidth?: number;
  areaDepth?: number;
  center?: [number, number];
  minRadius?: number;
  scaleRange?: [number, number];
  /** Optional exclusion circles [x, z, radius] for roads/buildings/staging */
  excludeZones?: Array<[number, number, number]>;
  alignToTerrain?: boolean;
  lodNear?: number;
  lodFar?: number;
  colorTint?: string;
}

import type { CameraPhysicsConfig } from '../engine/core/cameraPhysics';
import type { EasingKind } from '../engine/core/prng';
import type { AnimalHerdSpec, AnimalPlacementSpec } from './animals';
import type {
  ArchitecturePlacementSpec,
  HistoricalPropSpec,
  HistoricalVehicleSpec,
} from './historical';
import type {
  ColorGradingSpec,
  DepthOfFieldSpec,
  GodRaysSpec,
  InstancedScatterSpec,
  MaterialMode,
  ProceduralTerrainSpec,
  QualityProfileId,
  WaterBodySpec,
} from './quality';
import type {
  ActionTrackClip,
  CharacterActionType,
  CharacterReference3D,
  ExpressionCue,
  FacialExpression,
  MountKind,
  PropType,
  VisemeCue,
} from './rig';
import type {
  Callout3DSpec,
  ScaleComparisonSpec,
  SpecCardComparisonItem,
  TechEntitySpec,
  TechEnvironmentOptions,
  TechVfxEvent,
} from './tech';
import type { SubtitleStyleId, ThemePresetId } from './theme';

export * from './animals';
export * from './historical';
export * from './quality';
export * from './rig';
export * from './tech';
export * from './theme';

/**
 * Declarative 3D Scene-Based Storyboard Schema (v3.2 — Character Diorama + Hard-Surface & Tech History)
 */

export type ContentPillar =
  | 'islamic-history'
  | 'world-history'
  | 'cross-civilization'
  | 'technology-history'
  | 'documentary';

export type EpisodeFormat = 'standalone' | 'episodic';

export type LightingPresetId =
  | 'desert-daylight'
  | 'night-moonlight'
  | 'torchlight-campfire'
  | 'flashback-glow'
  | 'dusk-battlefield';

export type CameraShotType =
  | 'high-angle-establishing'
  | 'wide'
  | 'medium-wide'
  | 'medium'
  | 'close-up'
  | 'ots'
  | 'tracking'
  | 'dolly-push-in'
  | 'foreground-framing'
  | 'orbit'
  // v3.2 Tech & Vehicle Camera Modes:
  | 'chase-cam'
  | 'wingman-cam'
  | 'high-speed-flyby'
  | 'macro-orbit'
  | 'blueprint-ortho-transition'
  // v4.0 Cinematic Film Camera Presets:
  | 'crane'
  | 'arc'
  | 'reveal'
  | 'fly-through'
  | 'aerial'
  | 'pull-back';

export type ShotScale =
  | 'establishing'
  | 'wide'
  | 'medium-wide'
  | 'medium'
  | 'ots'
  | 'closeup';

export type CutawayRevealStyle =
  | 'blueprint-wipe'
  | 'panel-slide'
  | '3d-dim-backdrop';

export type SceneTransitionType =
  | 'hard-cut'
  | 'dip-to-black'
  | 'cross-dissolve'
  | 'whip-pan'
  | 'zoom-match'
  | 'cutaway-reveal'
  // Backwards-compatible v2 aliases:
  | 'quick-dip'
  | 'match-cut'
  | 'cutaway-2d'
  | 'end-card';

export interface CharacterPlacement {
  characterId: string;
  startPosition: [number, number, number];
  endPosition?: [number, number, number];
  moveEasing?: EasingKind;
  rotationY: number;
  endRotationY?: number;
  action: CharacterActionType;
  upperBodyAction?: CharacterActionType;
  transitionFromAction?: CharacterActionType;
  transitionDurationSec?: number;
  phaseOffset?: number;
  rightProp?: PropType;
  leftProp?: PropType;
  lookAtTarget?: [number, number, number];
  expressionOverride?: FacialExpression;
  /** v3.4 Mid-scene deterministic expression transitions (facial headMode only) */
  expressionCues?: ExpressionCue[];
  speakingOverride?: boolean;
  /** v3.4 Explicit [startSec, endSec] windows when the character's mouth animates */
  speakingWindows?: Array<[number, number]>;
  /** v4.0 Multi-clip timeline blending sequence (overrides base `action` when provided) */
  actionTrack?: ActionTrackClip[];
  /** v4.0 Frame-accurate viseme mouth-shape cues (facial headMode only) */
  visemeCues?: VisemeCue[];
  mountedOnId?: string;
}

export type StagePropSpec =
  | {
      kind: 'arabian-tent';
      position: [number, number, number];
      rotationY?: number;
      scale?: number;
      fabricColor?: string;
      trimColor?: string;
      warmInteriorGlow?: boolean;
    }
  | {
      kind: 'campfire';
      position: [number, number, number];
      castShadow?: boolean;
    }
  | {
      kind: 'standing-torch';
      position: [number, number, number];
      withVolumetricHalo?: boolean;
    }
  | {
      kind: 'weapon-supply-cluster';
      position: [number, number, number];
      rotationY?: number;
    }
  | {
      kind: 'stage-pedestal';
      position: [number, number, number];
      args?: [number, number, number];
      color?: string;
    }
  | {
      kind: 'valve-wheel-pipe';
      position: [number, number, number];
      rotationY?: number;
      scale?: number;
      pipeColor?: string;
      wheelColor?: string;
      wheelSpinSpeed?: number;
    }
  | {
      kind: 'control-panel';
      position: [number, number, number];
      rotationY?: number;
      scale?: number;
      alertMode?: 'normal' | 'warning' | 'critical';
    }
  | {
      kind: 'practical-lamp';
      position: [number, number, number];
      rotation?: [number, number, number];
      color?: string;
      coneLength?: number;
      coneRadius?: number;
    }
  | {
      kind: 'diegetic-document';
      position: [number, number, number];
      rotation?: [number, number, number];
      scale?: number;
      variant?: 'manuscript' | 'treaty' | 'map-sheet' | 'blueprint' | 'letter';
      title?: string;
      lines?: string[];
      footnote?: string;
      paperColor?: string;
      inkColor?: string;
      accentColor?: string;
      /** Scene-relative second when progressive ink-reveal starts (default 0.25s) */
      revealStartSec?: number;
      /** Scene-relative second when progressive ink-reveal completes (default 2.4s) */
      revealEndSec?: number;
      /** Optional static progress override (0..1) */
      revealProgress?: number;
      showSeal?: boolean;
    };

export interface InteriorRoomSpec {
  position?: [number, number, number];
  width?: number;
  depth?: number;
  height?: number;
  wallColor?: string;
  floorColor?: string;
  trimColor?: string;
  timeOfDay?: 'afternoon' | 'night' | 'fajr';
  withWindow?: boolean;
  windowSide?: 'left' | 'back' | 'right';
  withWindowLightShaft?: boolean;
  withDesk?: boolean;
  deskPosition?: [number, number, number];
  withBookshelf?: boolean;
}

export interface DepthSilhouetteSpec {
  kind: 'alpine-peaks' | 'mountain-ridges' | 'city-skyline' | 'desert-dunes';
  baseColor?: string;
  layers?: number;
  z?: number;
}

export interface ReflectiveFloorSpec {
  position?: [number, number, number];
  width?: number;
  depth?: number;
  kind?: 'wet-stone' | 'ice-sheen' | 'polished-marble';
  sheenOpacity?: number;
}

export interface StageWindSpec {
  strength: number;
  directionX?: number;
  directionZ?: number;
}

export interface StageSetDressingSpec {
  /** Background modular wall panels (concrete/brick seams, vents, conduits, fusebox) */
  wallBackdrop?: {
    position: [number, number, number];
    width?: number;
    height?: number;
    wallColor?: string;
    accentColor?: string;
    withVents?: boolean;
    withFuseBox?: boolean;
  };
  /** Midground floor grating & raised walkway */
  floorGrating?: {
    position: [number, number, number];
    width?: number;
    depth?: number;
  };
  /** Midground semi-transparent water surface with deterministic ripples */
  waterSurface?: {
    position: [number, number, number];
    width?: number;
    depth?: number;
    color?: string;
    rippleCenter?: [number, number];
  };
  /** Optional foreground framing pipes/columns at frame edges */
  foregroundPipes?: {
    leftX?: number;
    rightX?: number;
    z?: number;
    color?: string;
  };
  /** v3.4 Modular Interior Documentary Room (walls, time-of-day window, light shaft, desk, bookshelf) */
  interiorRoom?: InteriorRoomSpec;
  /** v3.5 Firewatch-style layered depth silhouette planes (alpine peaks, ridges, skyline, dunes) */
  depthSilhouettes?: DepthSilhouetteSpec;
  /** v3.5 Stylized cel-shaded wet/icy/polished reflective floor overlay */
  reflectiveFloor?: ReflectiveFloorSpec;
}

export interface StageMountSpec {
  mountId: string;
  kind: MountKind;
  startPosition: [number, number, number];
  endPosition?: [number, number, number];
  moveEasing?: EasingKind;
  rotationY: number;
  endRotationY?: number;
  isMoving?: boolean;
  hasCargoPacks?: boolean;
  coatColor?: string;
  saddleColor?: string;
}

export interface StageTerrainSpec {
  kind:
    | 'desert-camp'
    | 'industrial-floor'
    | 'clean-studio'
    | 'high-altitude-sky'
    | 'studio-blueprint'
    | 'hangar-tarmac'
    | 'open-ocean'
    | 'none';
  groundColor?: string;
  ridgeColor?: string;
  techOptions?: TechEnvironmentOptions;
}

export interface StageParticlesSpec {
  mode: 'dust' | 'embers' | 'snow' | 'rain';
  count?: number;
  seed?: number;
}

export interface SceneStage3D {
  terrain?: StageTerrainSpec;
  /** v4.0 Heightfield procedural terrain with exact `getTerrainHeight(x,z)` alignment */
  proceduralTerrain?: ProceduralTerrainSpec;
  /** v4.0 Animated river/lake/harbor water body with shoreline foam & Fresnel reflection */
  waterBody?: WaterBodySpec;
  /** v4.0 GPU-instanced chunked scatter (trees, boulders, grass, scrub) with LOD */
  instancedScatter?: InstancedScatterSpec[];
  /** v4.0 Volumetric sun/window god rays */
  godRays?: GodRaysSpec;
  setDressing?: StageSetDressingSpec;
  props?: StagePropSpec[];
  mounts?: StageMountSpec[];
  /** v4.0 First-class species-accurate articulated animals */
  animals?: AnimalPlacementSpec[];
  /** v4.0 GPU-instanced herds & bird flocks */
  herds?: AnimalHerdSpec[];
  /** v4.0 Modular historical vehicles (carts, wagons, carriages, chariots, sailing ships, boats) */
  historicalVehicles?: HistoricalVehicleSpec[];
  /** v4.0 Modular historical architecture (houses, palaces, walls, towers, bridges, markets) */
  architecture?: ArchitecturePlacementSpec[];
  /** v4.0 Historical everyday objects & equipment with aging/wear */
  historicalProps?: HistoricalPropSpec[];
  particles?: StageParticlesSpec | null;
  /** v3.5 Deterministic wind vector driving cloth flutter, alpine snow/rain drift & character sway */
  wind?: StageWindSpec;
}

export interface CameraKeyframe3D {
  shotType: CameraShotType;
  startPosition: [number, number, number];
  endPosition: [number, number, number];
  startLookAt: [number, number, number];
  endLookAt: [number, number, number];
  fov?: number;
  endFov?: number;
  easing?: EasingKind;
  waypoints?: Array<[number, number, number]>;
  orbitAngle?: number;
  handheldIntensity?: number;
  shakeIntensity?: number;
  /** v3 POV & framing controls */
  shotScale?: ShotScale;
  distanceMultiplier?: number;
  /** [offsetX, offsetY] world-space lookAt adjustment for headroom & lower subtitle safe-zone */
  framingOffset?: [number, number];
  /** Auto pulls back ~35–54% on 9:16 portrait aspect so framing stays spacious */
  autoAspectCompensate?: boolean;
  /** Smooths lookAt response (0 = instant, 0.25..0.55 = documentary damped follow) */
  dampedLookAt?: number;
  /** Nudges camera deterministically if too close to a placed character */
  occlusionGuard?: boolean;
  /** v3.2 Tech & Vehicle camera controls */
  /** EntityId tracked dynamically by `chase-cam`, `wingman-cam`, or `high-speed-flyby` */
  followEntityId?: string;
  /** Offset in world/entity space `[x, y, z]` for chase-cam / wingman-cam */
  chaseOffset?: [number, number, number];
  /** Subtle aerodynamic turbulence shake amplitude for chase/wingman/flyby */
  aeroShake?: number;
  /** Blueprint orthographic-like profile target (`top-down` or `side-profile`) */
  orthoProfile?: 'top-down' | 'side-profile';
  /** Macro orbit vertical tilt & turns for `macro-orbit` */
  macroTurns?: number;
  // v4.0 Cinematic Film Camera Optics & Orientation:
  /** 35mm cinema focal length in mm (overrides `fov` when specified; e.g. 24mm wide, 50mm standard, 85mm CU) */
  focalLengthMm?: number;
  /** Optical Depth-of-Field focus distance in meters */
  focusDistance?: number;
  /** Simulated lens aperture (f-stop, e.g. 1.8 shallow .. 11 deep) */
  aperture?: number;
  /** Smooth Quaternion SLERP orientation to avoid gimbal flip on steep crane/aerial/arc shots */
  useQuaternionSlerp?: boolean;
  /** Subtle deterministic directional motion-blur sheen hint (0..1) */
  motionBlurHint?: number;
  // v5.0 Physical Camera Inertia & Event-Driven Shake:
  /** Optional damped mass-spring camera physics config for inertia, anticipation & shake */
  cameraPhysics?: CameraPhysicsConfig;
}

export interface CinematicShotSpec {
  shotId: string;
  startSec: number;
  endSec: number;
  camera: CameraKeyframe3D;
  target?: [number, number, number];
  focalLengthMm?: number;
  focusDistance?: number;
  transitionType?: SceneTransitionType;
  transitionDurationSec?: number;
  theme?: ThemePresetId;
  lightingPreset?: LightingPresetId;
  notes?: string;
}

export interface CinematicShotSequence {
  sequenceId: string;
  title: string;
  shots: CinematicShotSpec[];
}

export interface Cutaway2DSpec {
  type: 'tactical-map' | 'timeline' | 'source-archive' | 'spec-card';
  title: string;
  subtitle: string;
  eraLabel: string;
  revealStyle?: CutawayRevealStyle;
  coastlinePathD?: string;
  waterColor?: string;
  waterLabel?: string;
  waterLabelPos?: [number, number, number];
  terrainMarks?: Array<[number, number]>;
  points?: Array<{
    label: string;
    sublabel?: string;
    x: number;
    y: number;
    highlight?: boolean;
  }>;
  routePathD?: string;
  secondaryRoutePathD?: string;
  timelineEvents?: Array<{
    year: string;
    title: string;
    detail: string;
    highlight?: boolean;
  }>;
  archiveQuote?: string;
  archiveSource?: string;
  archiveDate?: string;
  /** Technical comparison cards for `type: 'spec-card'` */
  specCards?: SpecCardComparisonItem[];
  footnote: string;
}

export interface SubtitleChunkSpec {
  text: string;
  highlightWord?: string;
  startSec: number;
  endSec: number;
  badge?: string;
  /** v3.4 Optional per-speaker/category badge accent hex (harmonized with Fajr Sky palette) */
  badgeAccentColor?: string;
  /** v3.4 Optional characterId link to auto-sync mouth lip-sync windows when speakingWindows is omitted */
  speakerCharacterId?: string;
}

export interface StoryboardScene3D {
  sceneId: string;
  narration: string;
  sceneObjective: string;
  locationAndTime: string;
  lightingPreset: LightingPresetId;
  /** Optional per-scene Theme Color Script override (takes precedence over episode.theme & lightingPreset) */
  theme?: ThemePresetId;
  /** v4.0 Optional per-scene rendering quality, material mode, color grading & DoF overrides */
  qualityProfile?: QualityProfileId;
  materialMode?: MaterialMode;
  colorGrading?: ColorGradingSpec;
  depthOfField?: DepthOfFieldSpec;
  /** v4.0 Era year hint for historical/vehicle anachronism validation */
  eraYear?: number;
  charactersPresent: string[];
  characterIds: string[];
  primaryAction: string;
  characterInteraction: string;
  environmentActivity: string;
  propsUsed: string[];
  cameraDirection: CameraKeyframe3D;
  characterAnimations: CharacterActionType[];
  durationSeconds: number;
  historicalAccuracyNote: string;
  transitionToNext: SceneTransitionType;
  cutawayRevealStyle?: CutawayRevealStyle;

  isHook0to3s: boolean;
  cutRhythmSeconds: number;
  cutaway2D?: Cutaway2DSpec;
  subtitleBadge?: string;
  subtitleChunks: SubtitleChunkSpec[];

  isEndCard?: boolean;
  /** v3.4 Holds the final frame of the preceding 3D scene behind EndCard's blur backdrop */
  holdLastSceneBackdrop?: boolean;
  stage?: SceneStage3D;
  placements: CharacterPlacement[];
  /** v3.2 Hard-Surface, Vehicle & Technology History declarative entities */
  techEntities?: TechEntitySpec[];
  /** v3.2 Stylized Tech VFX events (afterburner, radarPulse, stealthDeflect, airflow, wake, etc.) */
  techVfx?: TechVfxEvent[];
  /** v3.2 3D-Anchored Technical Callouts projected cleanly into Safe Zone */
  callouts3D?: Callout3DSpec[];
  /** v3.2 Precision multi-vehicle scale comparison rig */
  scaleComparison?: ScaleComparisonSpec;
  /** Optional episode-specific declarative metadata consumed by StoryboardRunner's `renderSceneExtra` plugin hook */
  customData?: Record<string, unknown>;
}

export interface EpisodeStoryboard3D {
  episodeId: string;
  title: string;
  seriesTitle: string;
  tagline?: string;
  watermarkLabel?: string;
  reconstructionNote?: string;
  /** Default Theme Color Script for the entire episode (overridable per scene) */
  theme?: ThemePresetId;
  /** v3.4 Subtitle visual preset (defaults to 'cinematic-stroke' — Clean No-Box Stroke & Soft Shadow) */
  subtitleStyle?: SubtitleStyleId;
  /** Shadow map budget: 'standard' (1024px, optimal for 10–15 min) or 'high' (2048px) */
  shadowQuality?: 'standard' | 'high';
  /** v4.0 Global quality profile ('ultra' | 'high' | 'medium' | 'low' | 'adaptive') */
  qualityProfile?: QualityProfileId;
  /** v4.0 Shading pipeline ('cel-shaded' | 'hybrid-stylized-pbr' default | 'cinematic-pbr' opt-in) */
  materialMode?: MaterialMode;
  /** v4.0 Global cinematic color grading (Lift/Gamma/Gain, WB, Contrast, Saturation, LUT) */
  colorGrading?: ColorGradingSpec;
  /** v4.0 Global era year hint for automated anachronism validation */
  eraYear?: number;
  pillar: ContentPillar;
  format: EpisodeFormat;
  partLabel?: string;
  fps: number;
  width: number;
  height: number;
  characters: Record<string, CharacterReference3D>;
  scenes: StoryboardScene3D[];
  closingVariant: 'standalone' | 'episodic';
  closingHeadline: string;
  closingSubline: string;
}

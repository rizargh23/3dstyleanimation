import type { EasingKind } from '../engine/core/prng';
import type {
  CharacterActionType,
  CharacterReference3D,
  FacialExpression,
  MountKind,
  PropType,
} from './rig';

export * from './rig';

/**
 * Declarative 3D Scene-Based Storyboard Schema (v2.1 — Modular & Data-Driven)
 * Supports 9:16 Vertical & 16:9 Landscape documentaries, declarative stage/props/mounts,
 * spline/orbit cameras, layered & blended poses, lookAt targeting, and multi-mode 2D cutaways.
 */

export type ContentPillar =
  | 'islamic-history'
  | 'world-history'
  | 'cross-civilization';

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
  | 'medium'
  | 'close-up'
  | 'ots'
  | 'tracking'
  | 'dolly-push-in'
  | 'foreground-framing'
  | 'orbit';

export type SceneTransitionType =
  | 'hard-cut'
  | 'match-cut'
  | 'quick-dip'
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
  /** Optional upper-body action layered onto lower-body locomotion (e.g. walk + point) */
  upperBodyAction?: CharacterActionType;
  /** Optional smooth pose blend from a starting action into `action` */
  transitionFromAction?: CharacterActionType;
  transitionDurationSec?: number;
  phaseOffset?: number;
  rightProp?: PropType;
  leftProp?: PropType;
  /** World-space point the character's head & upper torso automatically track */
  lookAtTarget?: [number, number, number];
  expressionOverride?: FacialExpression;
  speakingOverride?: boolean;
  /** Links character to a declarative mount instance by its `mountId` */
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
    }
  | {
      kind: 'standing-torch';
      position: [number, number, number];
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
    };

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
  kind: 'desert-camp' | 'none';
  groundColor?: string;
  ridgeColor?: string;
}

export interface StageParticlesSpec {
  mode: 'dust' | 'embers';
  count?: number;
  seed?: number;
}

/**
 * Fully declarative 3D stage definition so new 9:16 or 16:9 episodes can be authored
 * purely via storyboard data without modifying engine components.
 */
export interface SceneStage3D {
  terrain?: StageTerrainSpec;
  props?: StagePropSpec[];
  mounts?: StageMountSpec[];
  particles?: StageParticlesSpec | null;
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
}

export interface Cutaway2DSpec {
  type: 'tactical-map' | 'timeline' | 'source-archive';
  title: string;
  subtitle: string;
  eraLabel: string;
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
  footnote: string;
}

export interface SubtitleChunkSpec {
  text: string;
  highlightWord?: string;
  startSec: number;
  endSec: number;
  badge?: string;
}

/**
 * Declarative 15-Attribute Scene-Based Storyboard + Short-Form / Long-Form Controls.
 */
export interface StoryboardScene3D {
  sceneId: string;
  narration: string;
  sceneObjective: string;
  locationAndTime: string;
  lightingPreset: LightingPresetId;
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

  isHook0to3s: boolean;
  cutRhythmSeconds: number;
  cutaway2D?: Cutaway2DSpec;
  subtitleBadge?: string;
  subtitleChunks: SubtitleChunkSpec[];

  /** Marks scene as the closing End Card frame */
  isEndCard?: boolean;

  /** Declarative 3D stage (terrain, props, mounts, particles) for StoryboardRunner */
  stage?: SceneStage3D;

  /** 3D character placements */
  placements: CharacterPlacement[];
}

export interface EpisodeStoryboard3D {
  episodeId: string;
  title: string;
  seriesTitle: string;
  tagline?: string;
  watermarkLabel?: string;
  reconstructionNote?: string;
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

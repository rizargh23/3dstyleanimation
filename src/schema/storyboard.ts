import type { EasingKind } from '../engine/core/prng';
import type {
  CharacterActionType,
  CharacterReference3D,
  FacialExpression,
  MountKind,
  PropType,
} from './rig';
import type { ThemePresetId } from './theme';

export * from './rig';
export * from './theme';

/**
 * Declarative 3D Scene-Based Storyboard Schema (v3.0 — Theme-Adaptive, Multi-Aspect, Data-Driven)
 */

export type ContentPillar =
  | 'islamic-history'
  | 'world-history'
  | 'cross-civilization'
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
  | 'orbit';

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
  speakingOverride?: boolean;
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
    };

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
  kind: 'desert-camp' | 'industrial-floor' | 'clean-studio' | 'none';
  groundColor?: string;
  ridgeColor?: string;
}

export interface StageParticlesSpec {
  mode: 'dust' | 'embers';
  count?: number;
  seed?: number;
}

export interface SceneStage3D {
  terrain?: StageTerrainSpec;
  setDressing?: StageSetDressingSpec;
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
  /** v3 POV & framing controls */
  shotScale?: ShotScale;
  distanceMultiplier?: number;
  /** [offsetX, offsetY] world-space lookAt adjustment for headroom & lower subtitle safe-zone */
  framingOffset?: [number, number];
  /** Auto pulls back ~32–44% on 9:16 portrait aspect so framing stays spacious */
  autoAspectCompensate?: boolean;
  /** Smooths lookAt response (0 = instant, 0.25..0.55 = documentary damped follow) */
  dampedLookAt?: number;
  /** Nudges camera deterministically if too close to a placed character */
  occlusionGuard?: boolean;
}

export interface Cutaway2DSpec {
  type: 'tactical-map' | 'timeline' | 'source-archive';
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
  footnote: string;
}

export interface SubtitleChunkSpec {
  text: string;
  highlightWord?: string;
  startSec: number;
  endSec: number;
  badge?: string;
}

export interface StoryboardScene3D {
  sceneId: string;
  narration: string;
  sceneObjective: string;
  locationAndTime: string;
  lightingPreset: LightingPresetId;
  /** Optional per-scene Theme Color Script override (takes precedence over episode.theme & lightingPreset) */
  theme?: ThemePresetId;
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
  stage?: SceneStage3D;
  placements: CharacterPlacement[];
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
  /** Shadow map budget: 'standard' (1024px, optimal for 10–15 min) or 'high' (2048px) */
  shadowQuality?: 'standard' | 'high';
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

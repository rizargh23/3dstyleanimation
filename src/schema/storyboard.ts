import { EasingKind } from '../engine/prng';

/**
 * Before the Dawn — Declarative 3D Scene-Based Storyboard & Character Reference Schema (v2.0)
 * Supports 9:16 Short-Form Vertical (1080x1920, 30fps, 60-120s) + Dual-Policy 3D Characters,
 * spline/orbit cameras, layered & blended poses, lookAt targeting, and multi-mode 2D cutaways.
 */

export type ContentPillar =
  | 'islamic-history'
  | 'world-history'
  | 'cross-civilization';

export type EpisodeFormat = 'standalone' | 'episodic';

export type CharacterHeadMode = 'faceless' | 'facial' | 'restricted';

export type LightingPresetId =
  | 'desert-daylight'
  | 'night-moonlight'
  | 'torchlight-campfire'
  | 'flashback-glow'
  | 'dusk-battlefield';

export type CharacterActionType =
  | 'idle'
  | 'walk'
  | 'run'
  | 'turn'
  | 'lookAt'
  | 'gesture'
  | 'point'
  | 'react'
  | 'inspectProp'
  | 'assistCarry'
  | 'twoWayTalk'
  | 'rideMount'
  | 'formationMarch';

export type HeadgearType =
  | 'turban-arabian'
  | 'headwrap-desert'
  | 'helmet-iron-early'
  | 'bicorne-napoleon'
  | 'hair-short-blocky'
  | 'hair-parted-classic'
  | 'hair-swept-back'
  | 'hair-wild-einstein'
  | 'scholar-cap'
  | 'headscarf-draped'
  | 'none';

export type PropType =
  | 'none'
  | 'spear'
  | 'shield-round'
  | 'sword-curved'
  | 'scroll'
  | 'supply-bundle'
  | 'torch'
  | 'waterskin'
  | 'staff';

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

export type FacialExpression =
  | 'calm'
  | 'serious'
  | 'focused'
  | 'stern'
  | 'concerned'
  | 'surprised'
  | 'determined'
  | 'somber';

export interface FacialSpec {
  eyebrowColor: string;
  eyeColor: string;
  mustache?: 'none' | 'short' | 'full' | 'handlebar';
  beard?: 'none' | 'short' | 'trimmed' | 'full';
  beardColor?: string;
  glasses?: 'none' | 'round-wire' | 'rectangular';
  expression?: FacialExpression;
  ageLines?: boolean;
  blinkEnabled?: boolean;
  speaking?: boolean;
}

/**
 * 3D Historical Character Reference Sheet (Config-driven single source of truth).
 */
export interface CharacterReference3D {
  characterId: string;
  name: string;
  badgeLabel?: string; // Initials for Islamic History (e.g., "MQ", "SU") or short name for World History
  periodAndAge: string;
  historicalRole: string;
  headMode: CharacterHeadMode;
  visualReferences: string[];
  facialSpec?: FacialSpec; // Only populated when headMode === 'facial'
  headgear: HeadgearType;
  headgearColor: string;
  headgearAccentColor?: string;
  skinColor: string;
  tunicColor: string;
  cloakColor?: string;
  sashColor: string;
  trouserColor: string;
  bootColor: string;
  scale?: number; // Relative height proportion (default 1.0)
  shoulderWidthScale?: number;
  defaultRightProp?: PropType;
  defaultLeftProp?: PropType;
  consistencyNotes: string;
}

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
  mountedOnId?: string; // Links character to an articulated mount (camel/horse)
}

export interface CameraKeyframe3D {
  shotType: CameraShotType;
  startPosition: [number, number, number];
  endPosition: [number, number, number];
  startLookAt: [number, number, number];
  endLookAt: [number, number, number];
  fov?: number;
  /** Optional dynamic FOV end value for subtle dolly-zoom / tension push */
  endFov?: number;
  /** Per-shot camera motion curve (default: 'ease-in-out'; use 'linear' for continuous tracking) */
  easing?: EasingKind;
  /** Optional multi-point CatmullRomCurve3 spline path overriding straight start->end */
  waypoints?: Array<[number, number, number]>;
  /** Optional horizontal orbit arc in radians around the interpolated lookAt point */
  orbitAngle?: number;
  /** Deterministic documentary handheld micro-drift amplitude (e.g. 0.025..0.06) */
  handheldIntensity?: number;
  /** Deterministic camera impact shake amplitude (e.g. 0.05..0.18) */
  shakeIntensity?: number;
}

export interface Cutaway2DSpec {
  type: 'tactical-map' | 'timeline' | 'source-archive';
  title: string;
  subtitle: string;
  eraLabel: string;
  /** Generic tactical-map customization (zero hardcoded geography in engine) */
  coastlinePathD?: string;
  waterColor?: string;
  waterLabel?: string;
  waterLabelPos?: [number, number, number]; // [x, y, rotationDeg]
  terrainMarks?: Array<[number, number]>;
  points?: Array<{
    label: string;
    sublabel?: string;
    x: number; // 0..1080
    y: number; // 0..1920
    highlight?: boolean;
  }>;
  routePathD?: string;
  secondaryRoutePathD?: string;
  /** Timeline cutaway events (`type: 'timeline'`) */
  timelineEvents?: Array<{
    year: string;
    title: string;
    detail: string;
    highlight?: boolean;
  }>;
  /** Primary-source archival quotation (`type: 'source-archive'`) */
  archiveQuote?: string;
  archiveSource?: string;
  archiveDate?: string;
  footnote: string;
}

/**
 * Declarative 15-Attribute Scene-Based Storyboard + Short-Form 9:16 Controls.
 */
export interface StoryboardScene3D {
  // 15 Mandatory Scene-Based Storyboard Attributes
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
  transitionToNext: 'hard-cut' | 'match-cut' | 'quick-dip' | 'cutaway-2d' | 'end-card';

  // Short-Form 9:16 Controls
  isHook0to3s: boolean;
  cutRhythmSeconds: number;
  cutaway2D?: Cutaway2DSpec;
  subtitleBadge?: string;
  subtitleChunks: Array<{
    text: string;
    highlightWord?: string;
    startSec: number; // relative to scene start
    endSec: number;
    badge?: string;
  }>;

  // 3D Staging Placements
  placements: CharacterPlacement[];
}

export interface EpisodeStoryboard3D {
  episodeId: string;
  title: string;
  seriesTitle: string;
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

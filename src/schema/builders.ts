import type {
  CameraKeyframe3D,
  Cutaway2DSpec,
  CutawayRevealStyle,
  LightingPresetId,
  SceneStage3D,
  SceneTransitionType,
  StoryboardScene3D,
  SubtitleChunkSpec,
} from './storyboard';
import type { ThemePresetId } from './theme';

export type CameraInput = Omit<CameraKeyframe3D, 'shotType'> & {
  shotType?: CameraKeyframe3D['shotType'];
};

/**
 * Token-efficient v3.1 Camera Keyframe Builder.
 * Automatically applies spacious 9:16 portrait defaults (`autoAspectCompensate`, `occlusionGuard`,
 * `dampedLookAt`, `framingOffset`, `easing`) so storyboards never repeat boilerplate per scene.
 */
export function createCamera(input: CameraInput): CameraKeyframe3D {
  return {
    shotType: 'medium',
    fov: 44,
    easing: 'ease-in-out',
    autoAspectCompensate: true,
    dampedLookAt: 0.35,
    occlusionGuard: true,
    framingOffset: [0, -0.18],
    ...input,
  };
}

export interface CompactSceneInput {
  sceneId: string;
  durationSeconds: number;
  narration: string;
  theme?: ThemePresetId;
  lightingPreset?: LightingPresetId;
  locationAndTime?: string;
  sceneObjective?: string;
  primaryAction?: string;
  characterInteraction?: string;
  environmentActivity?: string;
  historicalAccuracyNote?: string;
  transitionToNext?: SceneTransitionType;
  isHook0to3s?: boolean;
  cutRhythmSeconds?: number;
  subtitleBadge?: string;
  subtitleChunks: SubtitleChunkSpec[];
  camera: CameraInput;
  stage?: SceneStage3D;
  placements?: StoryboardScene3D['placements'];
  customData?: Record<string, unknown>;
}

const THEME_DEFAULT_LIGHTING: Record<ThemePresetId, LightingPresetId> = {
  'daylight-clean': 'desert-daylight',
  'warm-documentary': 'desert-daylight',
  'golden-hour': 'dusk-battlefield',
  'historical-archive': 'flashback-glow',
  'editorial-pastel': 'desert-daylight',
  'moody-crisis': 'night-moonlight',
};

/**
 * Token-efficient v3.1 3D Scene Builder.
 * Derives `characterIds`, `characterAnimations`, `propsUsed`, and sensible documentary defaults
 * automatically from `placements` and `stage`, reducing storyboard boilerplate by ~40%.
 */
export function createScene(input: CompactSceneInput): StoryboardScene3D {
  const placements = input.placements ?? [];
  const characterIds = Array.from(new Set(placements.map((p) => p.characterId)));
  const characterAnimations = Array.from(new Set(placements.map((p) => p.action)));
  const propsUsed = Array.from(new Set((input.stage?.props ?? []).map((p) => p.kind)));
  const lightingPreset =
    input.lightingPreset ?? (input.theme ? THEME_DEFAULT_LIGHTING[input.theme] : 'desert-daylight');

  return {
    sceneId: input.sceneId,
    narration: input.narration,
    sceneObjective: input.sceneObjective ?? input.narration,
    locationAndTime: input.locationAndTime ?? input.subtitleBadge ?? input.sceneId,
    lightingPreset,
    theme: input.theme,
    charactersPresent: characterIds,
    characterIds,
    primaryAction: input.primaryAction ?? input.narration,
    characterInteraction: input.characterInteraction ?? '',
    environmentActivity: input.environmentActivity ?? '',
    propsUsed,
    cameraDirection: createCamera(input.camera),
    characterAnimations,
    durationSeconds: input.durationSeconds,
    historicalAccuracyNote: input.historicalAccuracyNote ?? '',
    transitionToNext: input.transitionToNext ?? 'hard-cut',
    isHook0to3s: input.isHook0to3s ?? false,
    cutRhythmSeconds: input.cutRhythmSeconds ?? input.durationSeconds,
    subtitleBadge: input.subtitleBadge,
    subtitleChunks: input.subtitleChunks,
    stage: input.stage,
    placements,
    customData: input.customData,
  };
}

export interface CompactCutawayInput {
  sceneId: string;
  durationSeconds: number;
  narration: string;
  theme?: ThemePresetId;
  lightingPreset?: LightingPresetId;
  subtitleBadge?: string;
  subtitleChunks: SubtitleChunkSpec[];
  cutaway2D: Cutaway2DSpec;
  revealStyle?: CutawayRevealStyle;
  transitionToNext?: SceneTransitionType;
  historicalAccuracyNote?: string;
}

/**
 * Token-efficient v3.1 Hybrid 2D Cutaway Scene Builder (recommended 1–3 seconds).
 */
export function createCutawayScene(input: CompactCutawayInput): StoryboardScene3D {
  const lightingPreset =
    input.lightingPreset ?? (input.theme ? THEME_DEFAULT_LIGHTING[input.theme] : 'flashback-glow');
  return {
    sceneId: input.sceneId,
    narration: input.narration,
    sceneObjective: input.cutaway2D.title,
    locationAndTime: input.cutaway2D.eraLabel,
    lightingPreset,
    theme: input.theme,
    charactersPresent: [],
    characterIds: [],
    primaryAction: input.cutaway2D.subtitle,
    characterInteraction: '',
    environmentActivity: '',
    propsUsed: [],
    cameraDirection: createCamera({
      shotType: 'wide',
      startPosition: [0, 2, 6],
      endPosition: [0, 2, 6],
      startLookAt: [0, 1, 0],
      endLookAt: [0, 1, 0],
      occlusionGuard: false,
    }),
    characterAnimations: [],
    durationSeconds: input.durationSeconds,
    historicalAccuracyNote: input.historicalAccuracyNote ?? input.cutaway2D.footnote,
    transitionToNext: input.transitionToNext ?? 'hard-cut',
    cutawayRevealStyle: input.revealStyle ?? input.cutaway2D.revealStyle,
    isHook0to3s: false,
    cutRhythmSeconds: input.durationSeconds,
    cutaway2D: input.cutaway2D,
    subtitleBadge: input.subtitleBadge,
    subtitleChunks: input.subtitleChunks,
    placements: [],
  };
}

export interface CompactEndCardInput {
  sceneId: string;
  durationSeconds: number;
  narration: string;
  theme?: ThemePresetId;
  lightingPreset?: LightingPresetId;
  camera: CameraInput;
  stage?: SceneStage3D;
  customData?: Record<string, unknown>;
}

/**
 * Token-efficient v3.1 End Card Scene Builder (recommended 5–8 seconds).
 */
export function createEndCardScene(input: CompactEndCardInput): StoryboardScene3D {
  const lightingPreset =
    input.lightingPreset ?? (input.theme ? THEME_DEFAULT_LIGHTING[input.theme] : 'dusk-battlefield');
  return {
    sceneId: input.sceneId,
    narration: input.narration,
    sceneObjective: 'Minimalist documentary End Card',
    locationAndTime: 'End Card',
    lightingPreset,
    theme: input.theme,
    charactersPresent: [],
    characterIds: [],
    primaryAction: 'End Card backdrop',
    characterInteraction: '',
    environmentActivity: '',
    propsUsed: (input.stage?.props ?? []).map((p) => p.kind),
    cameraDirection: createCamera({
      shotType: 'orbit',
      shotScale: 'wide',
      occlusionGuard: false,
      ...input.camera,
    }),
    characterAnimations: [],
    durationSeconds: input.durationSeconds,
    historicalAccuracyNote: '',
    transitionToNext: 'end-card',
    isHook0to3s: false,
    cutRhythmSeconds: input.durationSeconds,
    isEndCard: true,
    subtitleChunks: [],
    stage: input.stage,
    placements: [],
    customData: input.customData,
  };
}

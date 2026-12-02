import {
  BTD_BRAND_TAG,
  BTD_SERIES_TITLE,
  BTD_TAGLINE,
  normalizeBrandTag,
} from '../engine/core/brandTokens';
import { DEFAULT_THEME_ID } from '../engine/core/themes';
import type {
  CameraKeyframe3D,
  Cutaway2DSpec,
  CutawayRevealStyle,
  EpisodeStoryboard3D,
  LightingPresetId,
  SceneStage3D,
  SceneTransitionType,
  StoryboardScene3D,
  SubtitleChunkSpec,
} from './storyboard';
import type {
  Callout3DSpec,
  ScaleComparisonSpec,
  SpecCardComparisonItem,
  TechEntitySpec,
  TechVfxEvent,
} from './tech';
import type { ThemePresetId } from './theme';

export type CameraInput = Omit<CameraKeyframe3D, 'shotType'> & {
  shotType?: CameraKeyframe3D['shotType'];
};

/**
 * Token-efficient v3.2 Camera Keyframe Builder.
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
  techEntities?: TechEntitySpec[];
  techVfx?: TechVfxEvent[];
  callouts3D?: Callout3DSpec[];
  scaleComparison?: ScaleComparisonSpec;
  customData?: Record<string, unknown>;
}

const THEME_DEFAULT_LIGHTING: Record<ThemePresetId, LightingPresetId> = {
  'fajr-dawn': 'dusk-battlefield',
  'daylight-clean': 'desert-daylight',
  'warm-documentary': 'desert-daylight',
  'golden-hour': 'dusk-battlefield',
  'historical-archive': 'flashback-glow',
  'editorial-pastel': 'desert-daylight',
  'moody-crisis': 'night-moonlight',
  'high-altitude-sky': 'desert-daylight',
  'studio-blueprint': 'night-moonlight',
  'hangar-tarmac': 'dusk-battlefield',
  'open-ocean': 'dusk-battlefield',
};

export type CompactEpisodeInput = Omit<
  EpisodeStoryboard3D,
  'seriesTitle' | 'tagline' | 'watermarkLabel' | 'theme' | 'shadowQuality' | 'fps' | 'width' | 'height'
> & {
  seriesTitle?: string;
  tagline?: string;
  watermarkLabel?: string;
  theme?: ThemePresetId;
  shadowQuality?: EpisodeStoryboard3D['shadowQuality'];
  fps?: number;
  width?: number;
  height?: number;
};

/**
 * Default BTD Project Storyboard Builder (v3.3).
 * Automatically applies all locked global brand defaults for every new project without manual setup:
 * - Fajr Sky default theme (`fajr-dawn`)
 * - Compact corner brand tag `"BTD"` (normalized via `normalizeBrandTag()`)
 * - Official split-horizon series title & tagline
 * - Standard 9:16 vertical short-form canvas (`1080x1920`, `30 fps`, `standard` shadow budget)
 */
export function createEpisodeStoryboard(input: CompactEpisodeInput): EpisodeStoryboard3D {
  return {
    ...input,
    seriesTitle: input.seriesTitle ?? BTD_SERIES_TITLE,
    tagline: input.tagline ?? BTD_TAGLINE,
    watermarkLabel: normalizeBrandTag(input.watermarkLabel ?? BTD_BRAND_TAG),
    theme: input.theme ?? DEFAULT_THEME_ID,
    shadowQuality: input.shadowQuality ?? 'standard',
    fps: input.fps ?? 30,
    width: input.width ?? 1080,
    height: input.height ?? 1920,
  };
}

/**
 * Token-efficient v3.2 3D Scene Builder.
 * Derives `characterIds`, `characterAnimations`, `propsUsed`, and sensible documentary defaults
 * automatically from `placements`, `techEntities`, and `stage`, reducing boilerplate by ~40%.
 */
export function createScene(input: CompactSceneInput): StoryboardScene3D {
  const placements = input.placements ?? [];
  const characterIds = Array.from(new Set(placements.map((p) => p.characterId)));
  const characterAnimations = Array.from(new Set(placements.map((p) => p.action)));
  const techLabels = (input.techEntities ?? []).map((t) => t.preset);
  const propsUsed = Array.from(
    new Set([...(input.stage?.props ?? []).map((p) => p.kind), ...techLabels])
  );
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
    techEntities: input.techEntities,
    techVfx: input.techVfx,
    callouts3D: input.callouts3D,
    scaleComparison: input.scaleComparison,
    customData: input.customData,
  };
}

/**
 * Specialized v3.2 Technology History Scene Builder.
 * Defaults to `studio-blueprint` theme, disables character occlusion guard, and sets clean tech framing.
 */
export function createTechScene(
  input: Omit<CompactSceneInput, 'placements'> & { placements?: StoryboardScene3D['placements'] }
): StoryboardScene3D {
  const theme = input.theme ?? 'studio-blueprint';
  return createScene({
    ...input,
    theme,
    camera: {
      occlusionGuard: false,
      framingOffset: [0, -0.08],
      ...input.camera,
    },
    stage: input.stage ?? {
      terrain: {
        kind:
          theme === 'high-altitude-sky' ||
          theme === 'studio-blueprint' ||
          theme === 'hangar-tarmac' ||
          theme === 'open-ocean'
            ? theme
            : 'studio-blueprint',
      },
    },
  });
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
 * Token-efficient v3.2 Hybrid 2D Cutaway Scene Builder (recommended 1–3 seconds).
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

/**
 * Convenience builder for a 1–3s Technical Spec Comparison Card Cutaway (`type: 'spec-card'`).
 */
export function createSpecCardCutaway(input: {
  sceneId: string;
  durationSeconds: number;
  narration: string;
  eraLabel: string;
  title: string;
  subtitle: string;
  specCards: SpecCardComparisonItem[];
  footnote: string;
  theme?: ThemePresetId;
  revealStyle?: CutawayRevealStyle;
  subtitleBadge?: string;
  subtitleChunks: SubtitleChunkSpec[];
  transitionToNext?: SceneTransitionType;
}): StoryboardScene3D {
  return createCutawayScene({
    sceneId: input.sceneId,
    durationSeconds: input.durationSeconds,
    narration: input.narration,
    theme: input.theme ?? 'studio-blueprint',
    revealStyle: input.revealStyle ?? 'blueprint-wipe',
    subtitleBadge: input.subtitleBadge,
    subtitleChunks: input.subtitleChunks,
    transitionToNext: input.transitionToNext ?? 'cross-dissolve',
    cutaway2D: {
      type: 'spec-card',
      eraLabel: input.eraLabel,
      title: input.title,
      subtitle: input.subtitle,
      revealStyle: input.revealStyle ?? 'blueprint-wipe',
      specCards: input.specCards,
      footnote: input.footnote,
    },
  });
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
 * Token-efficient v3.2 End Card Scene Builder (recommended 5–8 seconds).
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

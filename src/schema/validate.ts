import { SKIN_TONE_PALETTE } from '../engine/character/skinTones';
import { THEME_PRESETS } from '../engine/core/themes';
import type { EpisodeStoryboard3D } from './storyboard';

export interface StoryboardValidationIssue {
  level: 'error' | 'warning';
  path: string;
  message: string;
}

export interface StoryboardValidationResult {
  valid: boolean;
  issues: StoryboardValidationIssue[];
}

/**
 * Pure runtime validator for EpisodeStoryboard3D (v3.0).
 * Catches orphan characterIds/mountIds, invalid themes/skinTones, invalid durations,
 * overlapping subtitles, missing waypoints, and Dual-Policy headMode violations before rendering.
 */
export function validateStoryboard(
  episode: EpisodeStoryboard3D
): StoryboardValidationResult {
  const issues: StoryboardValidationIssue[] = [];

  if (!episode.episodeId.trim()) {
    issues.push({ level: 'error', path: 'episodeId', message: 'episodeId must not be empty.' });
  }
  if (episode.fps <= 0 || !Number.isFinite(episode.fps)) {
    issues.push({ level: 'error', path: 'fps', message: 'fps must be a positive finite number.' });
  }
  if (episode.width <= 0 || episode.height <= 0) {
    issues.push({
      level: 'error',
      path: 'dimensions',
      message: 'width and height must be positive integers.',
    });
  }
  if (episode.theme && !(episode.theme in THEME_PRESETS)) {
    issues.push({
      level: 'error',
      path: 'theme',
      message: `Unknown episode theme "${episode.theme}".`,
    });
  }
  if (episode.scenes.length === 0) {
    issues.push({ level: 'error', path: 'scenes', message: 'Storyboard must have at least one scene.' });
  }

  // Validate character definitions, Skin Tones & Dual-Policy compliance
  for (const [key, char] of Object.entries(episode.characters)) {
    if (char.characterId !== key) {
      issues.push({
        level: 'warning',
        path: `characters.${key}`,
        message: `Key "${key}" does not match character.characterId "${char.characterId}".`,
      });
    }
    if (char.skinTone && char.skinTone !== 'custom' && !(char.skinTone in SKIN_TONE_PALETTE)) {
      issues.push({
        level: 'error',
        path: `characters.${key}.skinTone`,
        message: `Unknown skinTone preset "${char.skinTone}".`,
      });
    }
    if (episode.pillar === 'islamic-history' && char.headMode === 'facial') {
      issues.push({
        level: 'error',
        path: `characters.${key}.headMode`,
        message: 'Islamic History episodes require faceless or restricted headMode (never facial).',
      });
    }
    if (char.headMode === 'faceless' && char.facialSpec) {
      issues.push({
        level: 'error',
        path: `characters.${key}.facialSpec`,
        message: 'Characters with headMode="faceless" must not define facialSpec.',
      });
    }
    if (char.headMode === 'facial' && !char.facialSpec) {
      issues.push({
        level: 'warning',
        path: `characters.${key}.facialSpec`,
        message: 'Characters with headMode="facial" should specify facialSpec.',
      });
    }
  }

  // Validate each scene
  const seenSceneIds = new Set<string>();
  episode.scenes.forEach((scene, sIdx) => {
    const prefix = `scenes[${sIdx}](${scene.sceneId})`;

    if (seenSceneIds.has(scene.sceneId)) {
      issues.push({
        level: 'error',
        path: `${prefix}.sceneId`,
        message: `Duplicate sceneId "${scene.sceneId}".`,
      });
    }
    seenSceneIds.add(scene.sceneId);

    if (scene.theme && !(scene.theme in THEME_PRESETS)) {
      issues.push({
        level: 'error',
        path: `${prefix}.theme`,
        message: `Unknown scene theme "${scene.theme}".`,
      });
    }

    if (scene.durationSeconds <= 0 || !Number.isFinite(scene.durationSeconds)) {
      issues.push({
        level: 'error',
        path: `${prefix}.durationSeconds`,
        message: 'durationSeconds must be > 0.',
      });
    }

    // Check camera waypoints & distanceMultiplier
    if (scene.cameraDirection.waypoints && scene.cameraDirection.waypoints.length < 2) {
      issues.push({
        level: 'error',
        path: `${prefix}.cameraDirection.waypoints`,
        message: 'Camera waypoints must contain at least 2 points.',
      });
    }
    if (
      scene.cameraDirection.distanceMultiplier !== undefined &&
      scene.cameraDirection.distanceMultiplier <= 0
    ) {
      issues.push({
        level: 'error',
        path: `${prefix}.cameraDirection.distanceMultiplier`,
        message: 'Camera distanceMultiplier must be > 0.',
      });
    }

    // Check declared mounts uniqueness
    const mountIds = new Set<string>();
    for (const mount of scene.stage?.mounts ?? []) {
      if (mountIds.has(mount.mountId)) {
        issues.push({
          level: 'error',
          path: `${prefix}.stage.mounts`,
          message: `Duplicate mountId "${mount.mountId}".`,
        });
      }
      mountIds.add(mount.mountId);
    }

    // Check character placements
    scene.placements.forEach((pl, pIdx) => {
      if (!episode.characters[pl.characterId]) {
        issues.push({
          level: 'error',
          path: `${prefix}.placements[${pIdx}].characterId`,
          message: `Unknown characterId "${pl.characterId}".`,
        });
      }
      if (pl.mountedOnId && scene.stage?.mounts && !mountIds.has(pl.mountedOnId)) {
        issues.push({
          level: 'error',
          path: `${prefix}.placements[${pIdx}].mountedOnId`,
          message: `mountedOnId "${pl.mountedOnId}" does not match any mount in scene.stage.mounts.`,
        });
      }
    });

    // Check subtitle timing consistency
    let prevEnd = 0;
    scene.subtitleChunks.forEach((chunk, cIdx) => {
      if (chunk.endSec <= chunk.startSec) {
        issues.push({
          level: 'error',
          path: `${prefix}.subtitleChunks[${cIdx}]`,
          message: `Subtitle endSec (${chunk.endSec}) must be greater than startSec (${chunk.startSec}).`,
        });
      }
      if (chunk.startSec < prevEnd - 0.001) {
        issues.push({
          level: 'warning',
          path: `${prefix}.subtitleChunks[${cIdx}]`,
          message: `Subtitle chunk overlaps previous chunk (${chunk.startSec} < ${prevEnd}).`,
        });
      }
      if (chunk.endSec > scene.durationSeconds + 0.05) {
        issues.push({
          level: 'warning',
          path: `${prefix}.subtitleChunks[${cIdx}]`,
          message: `Subtitle chunk ends (${chunk.endSec}s) past scene duration (${scene.durationSeconds}s).`,
        });
      }
      prevEnd = chunk.endSec;
    });
  });

  return {
    valid: !issues.some((i) => i.level === 'error'),
    issues,
  };
}

/**
 * Computes total duration in frames for an EpisodeStoryboard3D.
 */
export function computeEpisodeDurationInFrames(episode: EpisodeStoryboard3D): number {
  return episode.scenes.reduce(
    (sum, scene) => sum + Math.max(1, Math.round(scene.durationSeconds * episode.fps)),
    0
  );
}

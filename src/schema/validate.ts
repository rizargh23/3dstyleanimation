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
 * Pure runtime validator for EpisodeStoryboard3D (v3.2 — Character + Tech History).
 * Catches orphan characterIds/mountIds/techEntityIds, invalid themes/skinTones, invalid durations,
 * invalid flightPaths, overlapping subtitles, missing waypoints, and Dual-Policy headMode violations.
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

    // v3.5 Theme/Era Attire Authenticity Guardrails (non-breaking warnings)
    const eraContext = `${char.periodAndAge} ${char.historicalRole} ${episode.title}`;
    const hasModernYear = /\b(19\d{2}|20\d{2})\b(?!\s*(?:bce|bc|sm)\b)/i.test(char.periodAndAge);
    const hasModernKeyword =
      /\b(alpine|everest|himalaya|mountaineer|climber|polar|arctic|antarctic|chernobyl|nuclear|reactor|aviation|pilot|aerospace|fighter|astronaut|ww2|wwii|world war|cold war|modern|20th century|21st century|abad ke-20|abad ke-21)\b/i.test(
        eraContext
      );
    const isModernCharacter = hasModernYear || hasModernKeyword;

    if (isModernCharacter) {
      const isMiddleEasternRole =
        /\b(arab|arabian|islamic|muslim|middle east|timur tengah|makkah|madinah|mecca|medina|saudi|persian|iran|iraq|syria|egypt|ottoman|sheikh|imam|ulama|mufti|bedouin)\b/i.test(
          `${char.periodAndAge} ${char.historicalRole}`
        );

      if (
        char.headgear === 'scholar-cap' ||
        char.headgear === 'helmet-iron-early' ||
        (char.headgear === 'turban-arabian' && !isMiddleEasternRole)
      ) {
        issues.push({
          level: 'warning',
          path: `characters.${key}.headgear`,
          message: `Historical/ancient headgear "${char.headgear}" may be anachronistic for modern/20th-century character "${char.name}" (${char.periodAndAge}).`,
        });
      }

      const anachronisticProps = new Set(['staff', 'scroll', 'spear', 'sword-curved']);
      if (char.defaultRightProp && anachronisticProps.has(char.defaultRightProp)) {
        issues.push({
          level: 'warning',
          path: `characters.${key}.defaultRightProp`,
          message: `Prop "${char.defaultRightProp}" may be anachronistic for modern/alpine/aerospace character "${char.name}".`,
        });
      }
      if (char.defaultLeftProp && anachronisticProps.has(char.defaultLeftProp)) {
        issues.push({
          level: 'warning',
          path: `characters.${key}.defaultLeftProp`,
          message: `Prop "${char.defaultLeftProp}" may be anachronistic for modern/alpine/aerospace character "${char.name}".`,
        });
      }

      const modernOutfitStyles = new Set([
        'alpine-parka',
        'modern-suit',
        'military-uniform',
        'industrial-coverall',
        'lab-scientist',
        'maritime-naval',
        'casual-civilian',
      ]);
      if (char.cloakColor && (!char.outfitStyle || !modernOutfitStyles.has(char.outfitStyle))) {
        issues.push({
          level: 'warning',
          path: `characters.${key}.cloakColor`,
          message: `Character "${char.name}" sets cloakColor on a modern/20th-century role without a modern outfitStyle (e.g. "alpine-parka", "modern-suit", "military-uniform", "industrial-coverall", "lab-scientist", "maritime-naval", "casual-civilian").`,
        });
      }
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
      const charRef = episode.characters[pl.characterId];
      if (charRef && charRef.headMode === 'faceless' && pl.expressionCues?.length) {
        issues.push({
          level: 'error',
          path: `${prefix}.placements[${pIdx}].expressionCues`,
          message: `Character "${pl.characterId}" uses headMode="faceless" and must not define expressionCues.`,
        });
      }
      for (const [wIdx, win] of (pl.speakingWindows ?? []).entries()) {
        if (win[1] <= win[0]) {
          issues.push({
            level: 'error',
            path: `${prefix}.placements[${pIdx}].speakingWindows[${wIdx}]`,
            message: `speakingWindow end (${win[1]}) must be greater than start (${win[0]}).`,
          });
        }
      }
    });

    // Check v3.2 techEntities, flightPaths, techVfx, and callouts3D
    const techEntityIds = new Set<string>();
    (scene.techEntities ?? []).forEach((ent, eIdx) => {
      if (!ent.entityId.trim()) {
        issues.push({
          level: 'error',
          path: `${prefix}.techEntities[${eIdx}].entityId`,
          message: 'techEntity entityId must not be empty.',
        });
      } else if (techEntityIds.has(ent.entityId)) {
        issues.push({
          level: 'error',
          path: `${prefix}.techEntities[${eIdx}].entityId`,
          message: `Duplicate techEntity entityId "${ent.entityId}".`,
        });
      }
      techEntityIds.add(ent.entityId);

      if (ent.source === 'glb' && !ent.glbUrl) {
        issues.push({
          level: 'error',
          path: `${prefix}.techEntities[${eIdx}].glbUrl`,
          message: `techEntity "${ent.entityId}" uses source="glb" without a glbUrl.`,
        });
      }
      if (ent.flightPath && ent.flightPath.waypoints.length < 2) {
        issues.push({
          level: 'error',
          path: `${prefix}.techEntities[${eIdx}].flightPath.waypoints`,
          message: `flightPath for "${ent.entityId}" must contain at least 2 waypoints.`,
        });
      }
    });

    if (
      scene.cameraDirection.followEntityId &&
      !techEntityIds.has(scene.cameraDirection.followEntityId)
    ) {
      issues.push({
        level: 'warning',
        path: `${prefix}.cameraDirection.followEntityId`,
        message: `followEntityId "${scene.cameraDirection.followEntityId}" not found in scene.techEntities.`,
      });
    }

    (scene.techVfx ?? []).forEach((vfx, vIdx) => {
      if (vfx.targetEntityId && !techEntityIds.has(vfx.targetEntityId)) {
        issues.push({
          level: 'warning',
          path: `${prefix}.techVfx[${vIdx}].targetEntityId`,
          message: `techVfx "${vfx.id}" references unknown targetEntityId "${vfx.targetEntityId}".`,
        });
      }
    });

    (scene.callouts3D ?? []).forEach((callout, cIdx) => {
      if (callout.anchorEntityId && !techEntityIds.has(callout.anchorEntityId)) {
        issues.push({
          level: 'warning',
          path: `${prefix}.callouts3D[${cIdx}].anchorEntityId`,
          message: `callout "${callout.id}" references unknown anchorEntityId "${callout.anchorEntityId}".`,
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
      if (chunk.speakerCharacterId && !episode.characters[chunk.speakerCharacterId]) {
        issues.push({
          level: 'warning',
          path: `${prefix}.subtitleChunks[${cIdx}].speakerCharacterId`,
          message: `speakerCharacterId "${chunk.speakerCharacterId}" does not match any declared character.`,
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

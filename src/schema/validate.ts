import { SKIN_TONE_PALETTE } from '../engine/character/skinTones';
import { computeCameraTransform } from '../engine/core/CameraDirector';
import { auditShotContinuity } from '../engine/core/CinematicShotSequencer';
import { THEME_PRESETS } from '../engine/core/themes';
import type { AnimalGaitType, AnimalSpeciesId } from './animals';
import type { EpisodeStoryboard3D, StoryboardScene3D } from './storyboard';

export interface StoryboardValidationIssue {
  level: 'error' | 'warning';
  path: string;
  message: string;
}

export interface StoryboardValidationResult {
  valid: boolean;
  issues: StoryboardValidationIssue[];
}

const LAND_MAMMALS = new Set<AnimalSpeciesId>([
  'horse',
  'camel',
  'elephant',
  'ox',
  'sheep',
  'dog',
  'wolf',
]);
const BIRDS = new Set<AnimalSpeciesId>(['eagle', 'dove', 'raven']);
const BIRD_ONLY_GAITS = new Set<AnimalGaitType>(['fly', 'glide', 'land']);
const MAMMAL_ONLY_GAITS = new Set<AnimalGaitType>(['gallop', 'trot', 'pace', 'graze']);

function extractCeYear(text: string): number | undefined {
  const regex = /\b(1\d{3}|20\d{2}|[5-9]\d{2})\b(?!\s*(?:bce|bc|sm)\b)/gi;
  const match = regex.exec(text);
  if (!match) return undefined;
  const year = Number.parseInt(match[1], 10);
  return Number.isFinite(year) ? year : undefined;
}

function inferSceneEraYear(
  episode: EpisodeStoryboard3D,
  scene: StoryboardScene3D
): number | undefined {
  if (scene.eraYear !== undefined) return scene.eraYear;
  if (episode.eraYear !== undefined) return episode.eraYear;
  const fromTitle = extractCeYear(episode.title);
  if (fromTitle !== undefined) return fromTitle;
  const fromLoc = extractCeYear(scene.locationAndTime);
  if (fromLoc !== undefined) return fromLoc;
  for (const char of Object.values(episode.characters)) {
    const fromChar = extractCeYear(char.periodAndAge);
    if (fromChar !== undefined) return fromChar;
  }
  return undefined;
}

function projectHeadScreenY(
  headPos: [number, number, number],
  camPos: [number, number, number],
  camLookAt: [number, number, number],
  fovDeg: number,
  width: number,
  height: number
): { screenY: number; inFront: boolean; onScreenX: boolean } {
  const fRawX = camLookAt[0] - camPos[0];
  const fRawY = camLookAt[1] - camPos[1];
  const fRawZ = camLookAt[2] - camPos[2];
  const fLen = Math.hypot(fRawX, fRawY, fRawZ) || 1;
  const fx = fRawX / fLen;
  const fy = fRawY / fLen;
  const fz = fRawZ / fLen;

  // right = normalize(cross(forward, upWorld))
  let rRawX = -fz;
  let rRawY = 0;
  let rRawZ = fx;
  const rLen = Math.hypot(rRawX, rRawY, rRawZ);
  if (rLen < 1e-4) {
    rRawX = 1;
    rRawY = 0;
    rRawZ = 0;
  } else {
    rRawX /= rLen;
    rRawY /= rLen;
    rRawZ /= rLen;
  }

  // up = cross(right, forward)
  const ux = rRawY * fz - rRawZ * fy;
  const uy = rRawZ * fx - rRawX * fz;
  const uz = rRawX * fy - rRawY * fx;

  const vx = headPos[0] - camPos[0];
  const vy = headPos[1] - camPos[1];
  const vz = headPos[2] - camPos[2];

  const zCam = vx * fx + vy * fy + vz * fz;
  if (zCam <= 0.1) {
    return { screenY: 0, inFront: false, onScreenX: false };
  }

  const xCam = vx * rRawX + vy * rRawY + vz * rRawZ;
  const yCam = vx * ux + vy * uy + vz * uz;
  const halfH = Math.tan((fovDeg * Math.PI) / 360) * zCam;
  const aspect = width / Math.max(1, height);
  const ndcX = xCam / (halfH * aspect);
  const ndcY = yCam / halfH;

  return {
    screenY: (1 - ndcY) * 0.5 * height,
    inFront: true,
    onScreenX: Math.abs(ndcX) <= 1.15,
  };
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

      // v4.0 Multi-clip actionTrack validation
      for (const [aIdx, clip] of (pl.actionTrack ?? []).entries()) {
        if (clip.endSec <= clip.startSec) {
          issues.push({
            level: 'error',
            path: `${prefix}.placements[${pIdx}].actionTrack[${aIdx}]`,
            message: `actionTrack clip "${clip.action}" endSec (${clip.endSec}) must be greater than startSec (${clip.startSec}).`,
          });
        } else {
          if (clip.startSec < 0) {
            issues.push({
              level: 'warning',
              path: `${prefix}.placements[${pIdx}].actionTrack[${aIdx}].startSec`,
              message: `actionTrack clip "${clip.action}" starts before 0s (${clip.startSec}s).`,
            });
          }
          if (clip.endSec > scene.durationSeconds + 0.05) {
            issues.push({
              level: 'warning',
              path: `${prefix}.placements[${pIdx}].actionTrack[${aIdx}].endSec`,
              message: `actionTrack clip "${clip.action}" ends (${clip.endSec}s) past scene duration (${scene.durationSeconds}s).`,
            });
          }
        }
      }

      // v4.0 Viseme cues validation (Dual-Policy + valid range)
      if (charRef && charRef.headMode === 'faceless' && pl.visemeCues?.length) {
        issues.push({
          level: 'error',
          path: `${prefix}.placements[${pIdx}].visemeCues`,
          message: `Character "${pl.characterId}" uses headMode="faceless" and must not define visemeCues.`,
        });
      }
      for (const [vIdx, cue] of (pl.visemeCues ?? []).entries()) {
        if (cue.endSec <= cue.atSec) {
          issues.push({
            level: 'error',
            path: `${prefix}.placements[${pIdx}].visemeCues[${vIdx}]`,
            message: `visemeCue "${cue.viseme}" endSec (${cue.endSec}) must be greater than atSec (${cue.atSec}).`,
          });
        }
      }
    });

    // v4.0 Animals validation
    const animalIds = new Set<string>();
    (scene.stage?.animals ?? []).forEach((animal, aIdx) => {
      if (animalIds.has(animal.animalId)) {
        issues.push({
          level: 'error',
          path: `${prefix}.stage.animals[${aIdx}].animalId`,
          message: `Duplicate animalId "${animal.animalId}".`,
        });
      }
      animalIds.add(animal.animalId);
      if (animal.scale !== undefined && animal.scale <= 0) {
        issues.push({
          level: 'error',
          path: `${prefix}.stage.animals[${aIdx}].scale`,
          message: `Animal "${animal.animalId}" scale must be > 0.`,
        });
      }
      if (animal.riderCharacterId && !episode.characters[animal.riderCharacterId]) {
        issues.push({
          level: 'error',
          path: `${prefix}.stage.animals[${aIdx}].riderCharacterId`,
          message: `Animal "${animal.animalId}" references unknown riderCharacterId "${animal.riderCharacterId}".`,
        });
      }
    });

    // v4.0 Herds validation
    const herdIds = new Set<string>();
    (scene.stage?.herds ?? []).forEach((herd, hIdx) => {
      if (herdIds.has(herd.herdId)) {
        issues.push({
          level: 'error',
          path: `${prefix}.stage.herds[${hIdx}].herdId`,
          message: `Duplicate herdId "${herd.herdId}".`,
        });
      }
      herdIds.add(herd.herdId);
      if (herd.count <= 0) {
        issues.push({
          level: 'error',
          path: `${prefix}.stage.herds[${hIdx}].count`,
          message: `Herd "${herd.herdId}" count must be > 0.`,
        });
      }
    });

    // v4.0 Historical vehicles validation
    const vehicleIds = new Set<string>();
    (scene.stage?.historicalVehicles ?? []).forEach((vehicle, vIdx) => {
      if (vehicleIds.has(vehicle.vehicleId)) {
        issues.push({
          level: 'error',
          path: `${prefix}.stage.historicalVehicles[${vIdx}].vehicleId`,
          message: `Duplicate vehicleId "${vehicle.vehicleId}".`,
        });
      }
      vehicleIds.add(vehicle.vehicleId);
      if (vehicle.scale !== undefined && vehicle.scale <= 0) {
        issues.push({
          level: 'error',
          path: `${prefix}.stage.historicalVehicles[${vIdx}].scale`,
          message: `Vehicle "${vehicle.vehicleId}" scale must be > 0.`,
        });
      }
      for (const [passIdx, passId] of (vehicle.passengerCharacterIds ?? []).entries()) {
        if (!episode.characters[passId]) {
          issues.push({
            level: 'error',
            path: `${prefix}.stage.historicalVehicles[${vIdx}].passengerCharacterIds[${passIdx}]`,
            message: `Vehicle "${vehicle.vehicleId}" references unknown passengerCharacterId "${passId}".`,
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

/**
 * v4.0 Production Consistency Validator.
 * Extends `validateStoryboard()` with non-breaking documentary quality audits:
 * - Vehicle & tech-entity era anachronisms
 * - Animal gait / species plausibility (including camel gait check)
 * - Character scale consistency (0.78..1.25)
 * - Camera continuity via `auditShotContinuity()`
 * - 9:16 portrait safe-zone hero head framing check (`y < 200px` or `y > 1420px`)
 */
export function validateProductionConsistency(
  episode: EpisodeStoryboard3D
): StoryboardValidationResult {
  const base = validateStoryboard(episode);
  const issues: StoryboardValidationIssue[] = [...base.issues];

  // 1. Character scale consistency (0.78..1.25)
  for (const [key, char] of Object.entries(episode.characters)) {
    if (char.scale !== undefined && (char.scale < 0.78 || char.scale > 1.25)) {
      issues.push({
        level: 'warning',
        path: `characters.${key}.scale`,
        message: `Character "${char.name}" scale (${char.scale}) falls outside recommended human consistency range (0.78–1.25).`,
      });
    }
  }

  // 2. Per-scene anachronism, animal gait plausibility & 9:16 portrait safe-zone hero check
  const isPortrait = episode.height > episode.width;
  const aspect = episode.width / Math.max(1, episode.height);

  episode.scenes.forEach((scene, sIdx) => {
    const prefix = `scenes[${sIdx}](${scene.sceneId})`;
    const eraYear = inferSceneEraYear(episode, scene);

    // 2a. Vehicle / Era anachronisms
    (scene.stage?.historicalVehicles ?? []).forEach((vehicle, vIdx) => {
      const effectiveYear = vehicle.eraYear ?? eraYear;
      if (effectiveYear !== undefined && vehicle.kind === 'vintage-truck' && effectiveYear < 1900) {
        issues.push({
          level: 'warning',
          path: `${prefix}.stage.historicalVehicles[${vIdx}].kind`,
          message: `Vehicle "vintage-truck" (${vehicle.vehicleId}) may be anachronistic for eraYear ${effectiveYear} (< 1900).`,
        });
      }
      if (effectiveYear !== undefined && vehicle.kind === 'war-chariot' && effectiveYear >= 1900) {
        issues.push({
          level: 'warning',
          path: `${prefix}.stage.historicalVehicles[${vIdx}].kind`,
          message: `Vehicle "war-chariot" (${vehicle.vehicleId}) may be anachronistic for modern eraYear ${effectiveYear} (>= 1900).`,
        });
      }
    });

    if (eraYear !== undefined && eraYear < 1900 && (scene.techEntities?.length ?? 0) > 0) {
      issues.push({
        level: 'warning',
        path: `${prefix}.techEntities`,
        message: `Scene "${scene.sceneId}" defines modern techEntities in a pre-1900 context (eraYear ${eraYear}).`,
      });
    }

    // 2b. Animal gait / species plausibility (animals + herds)
    const checkGait = (species: AnimalSpeciesId, gait: AnimalGaitType, path: string, label: string) => {
      if (LAND_MAMMALS.has(species) && BIRD_ONLY_GAITS.has(gait)) {
        issues.push({
          level: 'warning',
          path,
          message: `Land mammal ${label} ("${species}") cannot use aerial gait "${gait}".`,
        });
      } else if (BIRDS.has(species) && MAMMAL_ONLY_GAITS.has(gait)) {
        issues.push({
          level: 'warning',
          path,
          message: `Bird ${label} ("${species}") should not use terrestrial gait "${gait}".`,
        });
      } else if (species === 'camel' && (gait === 'gallop' || gait === 'trot')) {
        issues.push({
          level: 'warning',
          path,
          message: `Camel ${label} uses gait "${gait}"; prefer "pace", "walk", or "idle" for anatomical plausibility.`,
        });
      }
    };

    (scene.stage?.animals ?? []).forEach((animal, aIdx) => {
      checkGait(
        animal.species,
        animal.gait,
        `${prefix}.stage.animals[${aIdx}].gait`,
        `"${animal.animalId}"`
      );
    });
    (scene.stage?.herds ?? []).forEach((herd, hIdx) => {
      checkGait(
        herd.species,
        herd.gait,
        `${prefix}.stage.herds[${hIdx}].gait`,
        `herd "${herd.herdId}"`
      );
    });

    // 2c. 9:16 Portrait Safe-Zone hero head check (t=0 and t=1)
    if (
      isPortrait &&
      !scene.isEndCard &&
      !scene.cutaway2D &&
      scene.cameraDirection.shotType !== 'ots' &&
      scene.cameraDirection.shotScale !== 'ots'
    ) {
      const charPositions = scene.placements.map((p) => p.startPosition);
      for (const sampleT of [0, 1] as const) {
        const cam = computeCameraTransform(
          scene.cameraDirection,
          sampleT,
          sampleT * scene.durationSeconds,
          aspect,
          { characterPositions: charPositions }
        );
        scene.placements.forEach((pl, pIdx) => {
          const charScale = episode.characters[pl.characterId]?.scale ?? 1.0;
          const pos = sampleT === 0 ? pl.startPosition : (pl.endPosition ?? pl.startPosition);
          const headPos: [number, number, number] = [pos[0], pos[1] + 1.55 * charScale, pos[2]];
          const proj = projectHeadScreenY(
            headPos,
            cam.position,
            cam.lookAt,
            cam.fov,
            episode.width,
            episode.height
          );
          if (!proj.inFront || !proj.onScreenX) return;
          if (proj.screenY < 200) {
            issues.push({
              level: 'warning',
              path: `${prefix}.placements[${pIdx}]`,
              message: `Hero "${pl.characterId}" head projects into top UI band (y=${Math.round(proj.screenY)}px < 200px) at t=${sampleT} on portrait canvas.`,
            });
          } else if (proj.screenY > 1420) {
            issues.push({
              level: 'warning',
              path: `${prefix}.placements[${pIdx}]`,
              message: `Hero "${pl.characterId}" head projects into bottom subtitle band (y=${Math.round(proj.screenY)}px > 1420px) at t=${sampleT} on portrait canvas.`,
            });
          }
        });
      }
    }
  });

  // 3. Camera continuity audit
  for (const issue of auditShotContinuity(episode.scenes)) {
    issues.push({
      level: 'warning',
      path: `continuity.${issue.sceneId}.${issue.code}`,
      message: issue.message,
    });
  }

  return {
    valid: !issues.some((i) => i.level === 'error'),
    issues,
  };
}

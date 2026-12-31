import type {
  CinematicShotSequence,
  CinematicShotSpec,
  LightingPresetId,
  StoryboardScene3D,
} from '../../schema/storyboard';
import type { ThemePresetId } from '../../schema/theme';
import { focalLengthMmToFov } from './CameraDirector';
import { clamp } from './prng';

export interface BuiltCinematicShotSequence extends CinematicShotSequence {
  totalDurationSec: number;
}

export interface SampledShotState {
  shot: CinematicShotSpec;
  localTimeSec: number;
  progress: number;
  shotIndex: number;
}

export type ShotContinuityIssueCode =
  | 'fov-jump'
  | 'theme-whiplash'
  | 'axis-flip-180'
  | 'micro-shot'
  | 'focus-jump';

export interface ShotContinuityIssue {
  code: ShotContinuityIssueCode;
  sceneId: string;
  previousSceneId?: string;
  message: string;
}

const RESET_TRANSITIONS = new Set([
  'dip-to-black',
  'quick-dip',
  'cross-dissolve',
  'cutaway-reveal',
  'cutaway-2d',
  'end-card',
]);

type LuminanceBucket = 'dark' | 'bright' | 'twilight' | 'archive';

function classifyLuminanceBucket(
  theme?: ThemePresetId,
  lightingPreset?: LightingPresetId
): LuminanceBucket {
  if (theme) {
    switch (theme) {
      case 'moody-crisis':
      case 'candlelit-interior-night':
      case 'studio-blueprint':
        return 'dark';
      case 'daylight-clean':
      case 'warm-documentary':
      case 'editorial-pastel':
      case 'high-altitude-sky':
      case 'warm-study-afternoon':
        return 'bright';
      case 'historical-archive':
        return 'archive';
      default:
        return 'twilight';
    }
  }
  switch (lightingPreset) {
    case 'night-moonlight':
    case 'torchlight-campfire':
      return 'dark';
    case 'desert-daylight':
      return 'bright';
    case 'flashback-glow':
      return 'archive';
    default:
      return 'twilight';
  }
}

function getEffectiveStartFov(scene: StoryboardScene3D): number {
  const cam = scene.cameraDirection;
  if (cam.focalLengthMm !== undefined) {
    return focalLengthMmToFov(cam.focalLengthMm);
  }
  return cam.fov ?? 44;
}

function getEffectiveEndFov(scene: StoryboardScene3D): number {
  const cam = scene.cameraDirection;
  if (cam.endFov !== undefined) {
    return cam.endFov;
  }
  return getEffectiveStartFov(scene);
}

/**
 * Sorts and normalizes sequential cinematic shots into a validated deterministic timeline.
 */
export function buildShotSequence(
  shots: CinematicShotSpec[],
  defaultTheme?: ThemePresetId,
  options?: { sequenceId?: string; title?: string }
): BuiltCinematicShotSequence {
  const normalized: CinematicShotSpec[] = shots
    .map((shot) => {
      const startSec = Number.isFinite(shot.startSec) ? Math.max(0, shot.startSec) : 0;
      const rawEnd = Number.isFinite(shot.endSec) ? shot.endSec : startSec + 1;
      const endSec = rawEnd > startSec ? rawEnd : startSec + 0.04;

      const camera = {
        ...shot.camera,
        focalLengthMm:
          shot.camera.focalLengthMm !== undefined ? shot.camera.focalLengthMm : shot.focalLengthMm,
        focusDistance:
          shot.camera.focusDistance !== undefined ? shot.camera.focusDistance : shot.focusDistance,
      };

      return {
        ...shot,
        startSec,
        endSec,
        camera,
        theme: shot.theme ?? defaultTheme,
      };
    })
    .sort((a, b) => {
      if (a.startSec !== b.startSec) return a.startSec - b.startSec;
      if (a.endSec !== b.endSec) return a.endSec - b.endSec;
      return a.shotId.localeCompare(b.shotId);
    });

  const totalDurationSec = normalized.reduce((maxEnd, shot) => Math.max(maxEnd, shot.endSec), 0);

  return {
    sequenceId: options?.sequenceId ?? 'SEQ-01',
    title: options?.title ?? 'Cinematic Shot Sequence',
    shots: normalized,
    totalDurationSec,
  };
}

/**
 * Deterministically samples the active cinematic shot at any playback timestamp (seconds).
 */
export function sampleShotSequence(
  sequence: CinematicShotSequence,
  timeSec: number
): SampledShotState | null {
  const { shots } = sequence;
  if (shots.length === 0) return null;

  if (timeSec < shots[0].startSec) {
    return null;
  }

  for (let i = 0; i < shots.length; i++) {
    const shot = shots[i];
    if (timeSec >= shot.startSec && timeSec < shot.endSec) {
      const duration = Math.max(0.0001, shot.endSec - shot.startSec);
      const localTimeSec = clamp(timeSec - shot.startSec, 0, duration);
      return {
        shot,
        localTimeSec,
        progress: clamp(localTimeSec / duration, 0, 1),
        shotIndex: i,
      };
    }
  }

  // Hold the last shot started on or before timeSec (prevents blank frame at exact end boundary)
  let fallbackIndex = 0;
  for (let i = 1; i < shots.length; i++) {
    if (shots[i].startSec <= timeSec) {
      fallbackIndex = i;
    } else {
      break;
    }
  }
  const fallback = shots[fallbackIndex];
  const duration = Math.max(0.0001, fallback.endSec - fallback.startSec);
  const localTimeSec = clamp(timeSec - fallback.startSec, 0, duration);

  return {
    shot: fallback,
    localTimeSec,
    progress: clamp(localTimeSec / duration, 0, 1),
    shotIndex: fallbackIndex,
  };
}

function isDialogueLikeScene(scene: StoryboardScene3D): boolean {
  if (scene.cameraDirection.shotType === 'ots' || scene.cameraDirection.shotScale === 'ots') {
    return true;
  }
  if (scene.placements.length < 2) return false;
  return (
    scene.placements.some(
      (p) =>
        p.action === 'twoWayTalk' ||
        (p.speakingWindows?.length ?? 0) > 0 ||
        (p.expressionCues?.length ?? 0) > 0
    ) || scene.subtitleChunks.some((chunk) => Boolean(chunk.speakerCharacterId))
  );
}

/**
 * Audits consecutive scenes for documentary cinematography continuity issues:
 * - Sudden FOV/focal-length jumps (> 45° delta without cutaway/dip-to-black/dissolve)
 * - Abrupt bright <-> dark theme/lighting whiplash on hard-cut
 * - 180-degree camera axis line crossing between consecutive dialogue shots
 * - Accidental micro-shots shorter than 0.8 seconds
 */
export function auditShotContinuity(scenes: StoryboardScene3D[]): ShotContinuityIssue[] {
  const issues: ShotContinuityIssue[] = [];

  for (let i = 0; i < scenes.length; i++) {
    const curr = scenes[i];

    // (d) Accidental micro-shot (< 0.8s)
    if (!curr.isEndCard && curr.durationSeconds < 0.8) {
      issues.push({
        code: 'micro-shot',
        sceneId: curr.sceneId,
        message: `Scene "${curr.sceneId}" is very short (${curr.durationSeconds.toFixed(2)}s < 0.80s) and may feel like an accidental micro-shot.`,
      });
    }

    if (i === 0) continue;
    const prev = scenes[i - 1];

    // Cutaways and EndCards intentionally break spatial continuity
    if (prev.cutaway2D || curr.cutaway2D || prev.isEndCard || curr.isEndCard) {
      continue;
    }

    const hasResetTransition = RESET_TRANSITIONS.has(prev.transitionToNext);

    // (a) Sudden focal length / FOV jump (> 45° delta)
    if (!hasResetTransition) {
      const prevFov = getEffectiveEndFov(prev);
      const currFov = getEffectiveStartFov(curr);
      const deltaFov = Math.abs(currFov - prevFov);
      if (deltaFov > 45) {
        issues.push({
          code: 'fov-jump',
          sceneId: curr.sceneId,
          previousSceneId: prev.sceneId,
          message: `Abrupt FOV jump from ${prevFov.toFixed(1)}° ("${prev.sceneId}") to ${currFov.toFixed(1)}° ("${curr.sceneId}", Δ=${deltaFov.toFixed(1)}° > 45°) without a cutaway or dip-to-black.`,
        });
      }

      // (a2) Abrupt focus-distance jump (> 18m delta between explicit optical focus targets)
      const prevFocus = prev.cameraDirection.focusDistance;
      const currFocus = curr.cameraDirection.focusDistance;
      if (
        prevFocus !== undefined &&
        currFocus !== undefined &&
        Math.abs(currFocus - prevFocus) > 18
      ) {
        issues.push({
          code: 'focus-jump',
          sceneId: curr.sceneId,
          previousSceneId: prev.sceneId,
          message: `Abrupt focus-distance jump from ${prevFocus.toFixed(1)}m ("${prev.sceneId}") to ${currFocus.toFixed(1)}m ("${curr.sceneId}").`,
        });
      }
    }

    // (b) Abrupt dark <-> bright theme/lighting whiplash on hard-cut
    if (prev.transitionToNext === 'hard-cut') {
      const prevBucket = classifyLuminanceBucket(prev.theme, prev.lightingPreset);
      const currBucket = classifyLuminanceBucket(curr.theme, curr.lightingPreset);
      const isOpposite =
        (prevBucket === 'dark' && currBucket === 'bright') ||
        (prevBucket === 'bright' && currBucket === 'dark');
      if (isOpposite) {
        issues.push({
          code: 'theme-whiplash',
          sceneId: curr.sceneId,
          previousSceneId: prev.sceneId,
          message: `Abrupt lighting whiplash (${prevBucket} -> ${currBucket}) from "${prev.sceneId}" to "${curr.sceneId}" on a hard-cut. Consider cross-dissolve or dip-to-black.`,
        });
      }
    }

    // (c) 180-degree camera line-of-action crossing between consecutive dialogue shots
    if (!hasResetTransition && isDialogueLikeScene(prev) && isDialogueLikeScene(curr)) {
      const sharedIds = prev.placements
        .map((p) => p.characterId)
        .filter((id) => curr.placements.some((p) => p.characterId === id));
      const uniqueShared = Array.from(new Set(sharedIds));

      if (uniqueShared.length >= 2) {
        const [idA, idB] = uniqueShared;
        const prevA = prev.placements.find((p) => p.characterId === idA)!;
        const prevB = prev.placements.find((p) => p.characterId === idB)!;
        const currA = curr.placements.find((p) => p.characterId === idA)!;
        const currB = curr.placements.find((p) => p.characterId === idB)!;

        const prevDx = prevB.startPosition[0] - prevA.startPosition[0];
        const prevDz = prevB.startPosition[2] - prevA.startPosition[2];
        const currDx = currB.startPosition[0] - currA.startPosition[0];
        const currDz = currB.startPosition[2] - currA.startPosition[2];

        const prevAxisLen = Math.hypot(prevDx, prevDz);
        const currAxisLen = Math.hypot(currDx, currDz);

        if (prevAxisLen > 0.25 && currAxisLen > 0.25) {
          const prevCam = prev.cameraDirection.endPosition;
          const currCam = curr.cameraDirection.startPosition;
          const prevCross =
            (prevDx * (prevCam[2] - prevA.startPosition[2]) -
              prevDz * (prevCam[0] - prevA.startPosition[0])) /
            prevAxisLen;
          const currCross =
            (currDx * (currCam[2] - currA.startPosition[2]) -
              currDz * (currCam[0] - currA.startPosition[0])) /
            currAxisLen;

          if (Math.abs(prevCross) > 0.2 && Math.abs(currCross) > 0.2 && prevCross * currCross < 0) {
            issues.push({
              code: 'axis-flip-180',
              sceneId: curr.sceneId,
              previousSceneId: prev.sceneId,
              message: `Possible 180° camera axis flip between dialogue shots "${prev.sceneId}" and "${curr.sceneId}" across actors "${idA}" and "${idB}".`,
            });
          }
        }
      }
    }
  }

  return issues;
}

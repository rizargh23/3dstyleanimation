export type V6ContinuityViolationCode =
  | 'ev-exposure-whiplash'
  | 'jump-cut-30deg'
  | 'fov-whiplash'
  | 'axis-flip-180';

export interface V6ShotAuditInput {
  id: string;
  /** Optional subject identifier used for 30-degree jump-cut detection. */
  subjectId?: string;
  /** Vertical FOV in degrees. */
  fovDeg: number;
  /** Effective focal length in millimeters. */
  focalLengthMm: number;
  /** Distance from camera to subject in meters. */
  cameraDistanceM: number;
  /** World-space azimuth angle of camera relative to subject (degrees). */
  azimuthDeg: number;
  /** Effective scene exposure in EV100 stops. */
  ev100: number;
  /** Optional right/side unit vector across the 180-degree line of action. */
  axisSideVec?: [number, number, number];
  /** True when cut passes through a hard reset transition (e.g. dip-to-black / cutaway). */
  isResetTransition?: boolean;
}

export interface V6ContinuityViolation {
  code: V6ContinuityViolationCode;
  shotId: string;
  previousShotId: string;
  message: string;
}

function shortestAngleDiffDeg(a: number, b: number): number {
  let d = ((b - a) % 360 + 540) % 360 - 180;
  if (d < -180) d += 360;
  return Math.abs(d);
}

/**
 * Universal V6 cinematic continuity auditor checking exposure (EV100), 30-degree rule,
 * vertical FOV whiplash, and 180-degree line-of-action crossing.
 */
export function auditV6ShotContinuity(
  shots: readonly V6ShotAuditInput[]
): V6ContinuityViolation[] {
  const issues: V6ContinuityViolation[] = [];

  for (let i = 1; i < shots.length; i++) {
    const prev = shots[i - 1];
    const curr = shots[i];
    if (curr.isResetTransition) continue;

    // 1. Exposure / EV100 whiplash (> 3.5 stops without reset transition)
    const evDiff = Math.abs(curr.ev100 - prev.ev100);
    if (evDiff > 3.5) {
      issues.push({
        code: 'ev-exposure-whiplash',
        shotId: curr.id,
        previousShotId: prev.id,
        message: `EV100 jumped ${evDiff.toFixed(1)} stops (${prev.ev100} → ${curr.ev100}); insert a transition or match lighting.`,
      });
    }

    // 2. Vertical FOV whiplash (> 38 deg jump)
    const fovDiff = Math.abs(curr.fovDeg - prev.fovDeg);
    if (fovDiff > 38) {
      issues.push({
        code: 'fov-whiplash',
        shotId: curr.id,
        previousShotId: prev.id,
        message: `Vertical FOV jumped ${fovDiff.toFixed(1)}° (${prev.fovDeg.toFixed(1)}° → ${curr.fovDeg.toFixed(1)}°).`,
      });
    }

    // 3. 30-degree jump-cut rule on same subject
    const sameSubject =
      Boolean(prev.subjectId && curr.subjectId && prev.subjectId === curr.subjectId);
    if (sameSubject) {
      const azDiff = shortestAngleDiffDeg(prev.azimuthDeg, curr.azimuthDeg);
      const distRatio =
        Math.abs(curr.cameraDistanceM - prev.cameraDistanceM) /
        Math.max(0.1, prev.cameraDistanceM);
      const focalRatio =
        Math.abs(curr.focalLengthMm - prev.focalLengthMm) /
        Math.max(4, prev.focalLengthMm);

      if (azDiff < 30 && distRatio < 0.2 && focalRatio < 0.15) {
        issues.push({
          code: 'jump-cut-30deg',
          shotId: curr.id,
          previousShotId: prev.id,
          message: `Jump cut on "${curr.subjectId}": azimuth Δ=${azDiff.toFixed(1)}° (<30°), distance Δ=${(distRatio * 100).toFixed(0)}% (<20%), focal Δ=${(focalRatio * 100).toFixed(0)}% (<15%).`,
        });
      }
    }

    // 4. 180-degree line-of-action crossing
    if (prev.axisSideVec && curr.axisSideVec) {
      const dot =
        prev.axisSideVec[0] * curr.axisSideVec[0] +
        prev.axisSideVec[1] * curr.axisSideVec[1] +
        prev.axisSideVec[2] * curr.axisSideVec[2];
      if (dot < -0.25) {
        issues.push({
          code: 'axis-flip-180',
          shotId: curr.id,
          previousShotId: prev.id,
          message: `180° axis crossed between "${prev.id}" and "${curr.id}" (side dot=${dot.toFixed(2)}).`,
        });
      }
    }
  }

  return issues;
}

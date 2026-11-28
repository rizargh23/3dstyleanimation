import type React from 'react';
import { AbsoluteFill, interpolate } from 'remotion';
import type { CameraTransitionImpulse } from '../../engine/core/CameraDirector';
import type { SceneTransitionType } from '../../schema/storyboard';

export interface ScheduledTransitionBoundary {
  startFrame: number;
  durationInFrames: number;
  transitionToNext: SceneTransitionType;
}

/**
 * Pure deterministic camera impulse calculator for `whip-pan` and `zoom-match` cuts.
 * Keeps total timeline duration 100% unchanged so VO/audio timestamps never drift.
 */
export function computeTransitionCameraImpulse(
  scheduled: ScheduledTransitionBoundary[],
  globalFrame: number,
  fps: number
): CameraTransitionImpulse {
  const halfWindow = Math.max(2, Math.round(0.14 * fps));
  let whipOffsetX = 0;
  let zoomFovDelta = 0;

  for (let i = 0; i < scheduled.length - 1; i++) {
    const item = scheduled[i];
    const boundary = item.startFrame + item.durationInFrames;
    const signedDist = globalFrame - boundary;
    const absDist = Math.abs(signedDist);
    if (absDist > halfWindow) continue;

    const strength = interpolate(absDist, [0, halfWindow], [1, 0], {
      extrapolateRight: 'clamp',
    });

    if (item.transitionToNext === 'whip-pan') {
      // Accelerate right approaching cut, settle from left right after cut
      const sign = signedDist < 0 ? 1 : -1;
      whipOffsetX += sign * strength * strength * 1.15;
    } else if (item.transitionToNext === 'zoom-match') {
      // Subtle optical push-in right across cut boundary
      zoomFovDelta -= strength * strength * 5.2;
    }
  }

  return { whipOffsetX, zoomFovDelta };
}

/**
 * Deterministic FPS-independent Documentary Scene Transition Layer (v3.0).
 * Supports: `hard-cut`, `dip-to-black` (`quick-dip`), `cross-dissolve` (`match-cut`),
 * `whip-pan`, `zoom-match`, and `cutaway-reveal` without altering timeline length.
 */
export const SceneTransition: React.FC<{
  scheduled: ScheduledTransitionBoundary[];
  globalFrame: number;
  fps: number;
}> = ({ scheduled, globalFrame, fps }) => {
  const dipHalfWindow = Math.max(2, Math.round(0.16 * fps));
  const dissolveHalfWindow = Math.max(2, Math.round(0.14 * fps));
  const impulseHalfWindow = Math.max(2, Math.round(0.12 * fps));

  let dipOpacity = 0;
  let dissolveOpacity = 0;
  let whipStrength = 0;
  let zoomStrength = 0;

  for (let i = 0; i < scheduled.length - 1; i++) {
    const item = scheduled[i];
    const boundary = item.startFrame + item.durationInFrames;
    const dist = Math.abs(globalFrame - boundary);
    const kind = item.transitionToNext;

    if ((kind === 'dip-to-black' || kind === 'quick-dip') && dist <= dipHalfWindow) {
      const val = interpolate(dist, [0, dipHalfWindow], [0.92, 0], {
        extrapolateRight: 'clamp',
      });
      dipOpacity = Math.max(dipOpacity, val);
    } else if (
      (kind === 'cross-dissolve' || kind === 'match-cut') &&
      dist <= dissolveHalfWindow
    ) {
      const val = interpolate(dist, [0, dissolveHalfWindow], [0.36, 0], {
        extrapolateRight: 'clamp',
      });
      dissolveOpacity = Math.max(dissolveOpacity, val);
    } else if (kind === 'whip-pan' && dist <= impulseHalfWindow) {
      const val = interpolate(dist, [0, impulseHalfWindow], [0.46, 0], {
        extrapolateRight: 'clamp',
      });
      whipStrength = Math.max(whipStrength, val);
    } else if (kind === 'zoom-match' && dist <= impulseHalfWindow) {
      const val = interpolate(dist, [0, impulseHalfWindow], [0.32, 0], {
        extrapolateRight: 'clamp',
      });
      zoomStrength = Math.max(zoomStrength, val);
    }
  }

  if (
    dipOpacity <= 0.005 &&
    dissolveOpacity <= 0.005 &&
    whipStrength <= 0.005 &&
    zoomStrength <= 0.005
  ) {
    return null;
  }

  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      {dipOpacity > 0.005 ? (
        <AbsoluteFill
          style={{
            backgroundColor: '#0A0B0F',
            opacity: dipOpacity,
          }}
        />
      ) : null}

      {dissolveOpacity > 0.005 ? (
        <AbsoluteFill
          style={{
            backgroundColor: '#12151C',
            opacity: dissolveOpacity,
          }}
        />
      ) : null}

      {whipStrength > 0.005 ? (
        <AbsoluteFill
          style={{
            background:
              'linear-gradient(90deg, rgba(14,18,24,0.85) 0%, rgba(235,232,224,0.18) 38%, rgba(235,232,224,0.22) 62%, rgba(14,18,24,0.85) 100%)',
            opacity: whipStrength,
          }}
        />
      ) : null}

      {zoomStrength > 0.005 ? (
        <AbsoluteFill
          style={{
            background:
              'radial-gradient(circle at 50% 50%, rgba(0,0,0,0) 28%, rgba(12,16,22,0.85) 100%)',
            opacity: zoomStrength,
          }}
        />
      ) : null}
    </AbsoluteFill>
  );
};

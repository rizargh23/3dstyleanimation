import { clamp } from '../../engine/core/prng';

export interface CutawayTimingState {
  exitOpacity: number;
  primaryRouteProgress: number;
  secondaryRouteProgress: number;
  markerDelayFrames: (index: number) => number;
  timelineDelayFrames: (index: number) => number;
}

/**
 * Pure FPS-independent cutaway timing calculator (zero hardcoded magic frames).
 * Safe to unit-test directly without Remotion hooks.
 */
export function computeCutawayTiming(
  frame: number,
  fps: number,
  durationInFrames: number
): CutawayTimingState {
  const safeFps = Math.max(1, fps);
  const safeDuration = Math.max(1, durationInFrames);

  const exitWindowFrames = Math.max(1, Math.round(0.27 * safeFps));
  const exitStart = Math.max(0, safeDuration - exitWindowFrames);
  const exitOpacity =
    frame <= exitStart
      ? 1
      : clamp(1 - (frame - exitStart) / Math.max(1, safeDuration - exitStart), 0, 1);

  const routeStart = Math.round(0.2 * safeFps);
  const routeEnd = Math.max(routeStart + 1, safeDuration - Math.round(0.53 * safeFps));
  const primaryRouteProgress = clamp((frame - routeStart) / (routeEnd - routeStart), 0, 1);

  const secStart = Math.round(0.53 * safeFps);
  const secEnd = Math.max(secStart + 1, safeDuration - Math.round(0.33 * safeFps));
  const secondaryRouteProgress = clamp((frame - secStart) / (secEnd - secStart), 0, 1);

  const markerBase = Math.round(0.2 * safeFps);
  const markerStep = Math.max(1, Math.round(0.17 * safeFps));
  const timelineStep = Math.max(1, Math.round(0.23 * safeFps));

  return {
    exitOpacity,
    primaryRouteProgress,
    secondaryRouteProgress,
    markerDelayFrames: (index: number) => Math.max(0, frame - markerBase - index * markerStep),
    timelineDelayFrames: (index: number) => Math.max(0, frame - markerBase - index * timelineStep),
  };
}

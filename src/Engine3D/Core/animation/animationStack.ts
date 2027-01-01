import type { PerformanceLayer, PerformanceLayerBlendPolicy } from '../contracts/animation';
import type { CadenceSpec } from '../contracts/types';

/**
 * Quantizes a continuous Remotion frame number according to a `CadenceSpec`
 * (`'ones' | 'twos' | 'threes' | { holdFrames }`) for authentic stepped animation timing.
 */
export function quantizeCadenceFrame(frame: number, cadence: CadenceSpec = 'ones'): number {
  let step = 1;
  if (cadence === 'twos') step = 2;
  else if (cadence === 'threes') step = 3;
  else if (typeof cadence === 'object' && cadence !== null) {
    step = Math.max(1, Math.floor(cadence.holdFrames));
  }
  if (step <= 1) return frame;
  return Math.floor(frame / step) * step;
}

export interface ChannelPoseMap {
  /** Scalar pose channels (joint Euler angles, positions, morphs, etc.). */
  [channelName: string]: number;
}

export interface ArtisticOverrideResult {
  pose: ChannelPoseMap;
  /** Volume-preserving squash & stretch multipliers (`sx * sy * sz === 1`). */
  squashScale: [number, number, number];
  /** Anticipation pullback offset [-1..0]. */
  anticipation: number;
  /** Arc lift boost applied along vertical trajectory. */
  arcBoost: number;
}

/**
 * Applies Disney-inspired expressive artistic overrides blended cleanly against
 * physical motion via `policy.physicsWeight` and `policy.artisticOverrideWeight`.
 * Preserves squash-and-stretch volume strictly (`sx * sy * sz === 1`).
 */
export function applyArtisticOverrides(
  basePose: ChannelPoseMap,
  policy: PerformanceLayerBlendPolicy,
  phase01: number,
  squashAmount = 0
): ArtisticOverrideResult {
  const physW = Math.max(0, Math.min(1, policy.physicsWeight));
  const artW = Math.max(0, Math.min(1, policy.artisticOverrideWeight));
  const totalW = physW + artW;
  const artRatio = totalW > 1e-6 ? artW / totalW : 0;

  const followMul = 1 + ((policy.followThroughMultiplier ?? 1) - 1) * artRatio;
  const clampedSquash = Math.max(-0.35, Math.min(0.45, squashAmount * artRatio));
  const sy = 1 + clampedSquash;
  const sxz = 1 / Math.sqrt(sy); // Guarantees sx * sy * sz === 1

  // Subtle anticipation pullback near start of action phrase [0..0.18]
  const anticipation = phase01 < 0.18 ? -Math.sin((phase01 / 0.18) * Math.PI) * 0.18 * artRatio : 0;
  const arcBoost = Math.sin(Math.max(0, Math.min(1, phase01)) * Math.PI) * (policy.arcBoost ?? 0) * artRatio;

  const out: ChannelPoseMap = {};
  for (const [key, val] of Object.entries(basePose)) {
    out[key] = val * followMul;
  }

  return {
    pose: out,
    squashScale: [sxz, sy, sxz],
    anticipation,
    arcBoost,
  };
}

export type LayerPoseEvaluator = (quantizedTimeSec: number, quantizedFrame: number) => ChannelPoseMap;

export interface EvaluatedAnimationStack {
  pose: ChannelPoseMap;
  appliedLayers: string[];
}

/**
 * Resolves a priority-sorted stack of `override`, `additive`, and `masked` `PerformanceLayer`s
 * deterministically at `(frame, fps)`. Each layer obeys its own `CadenceSpec` and blend policy.
 */
export function evaluateAnimationStack(
  layers: readonly PerformanceLayer[],
  frame: number,
  fps: number,
  evaluators: Readonly<Record<string, LayerPoseEvaluator>>
): EvaluatedAnimationStack {
  const sorted = [...layers].sort((a, b) => a.priority - b.priority);
  const pose: ChannelPoseMap = {};
  const appliedLayers: string[] = [];

  for (const layer of sorted) {
    const evalFn = evaluators[layer.id];
    const w = Math.max(0, Math.min(1, layer.weight));
    if (!evalFn || w <= 0) continue;

    const qFrame = quantizeCadenceFrame(frame, layer.cadence);
    const qTime = qFrame / Math.max(1, fps);
    const rawPose = evalFn(qTime, qFrame);
    const maskSet = layer.mask?.includeBones ? new Set(layer.mask.includeBones) : null;
    const styled = applyArtisticOverrides(rawPose, layer.blendPolicy, (qTime % 1 + 1) % 1).pose;

    for (const [channel, targetVal] of Object.entries(styled)) {
      if (layer.blendMode === 'masked' && maskSet && !maskSet.has(channel)) {
        continue;
      }
      const prev = pose[channel] ?? 0;
      if (layer.blendMode === 'additive') {
        pose[channel] = prev + targetVal * w;
      } else {
        pose[channel] = prev * (1 - w) + targetVal * w;
      }
    }

    appliedLayers.push(layer.id);
  }

  return { pose, appliedLayers };
}

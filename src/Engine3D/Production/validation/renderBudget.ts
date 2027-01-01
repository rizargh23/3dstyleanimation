import type {
  RenderBudgetLimit,
  RenderTelemetrySnapshot,
} from '../../Core/contracts/renderPipeline';
import type { QualityTierId, RenderMode } from '../../Core/contracts/types';

/**
 * Canonical Engine3D V6 Budget Matrix (`DL-11`, `DL-12`).
 * Steady-state frame targets exclude initial Chromium bundle boot time (`bootMs`).
 */
export const V6_QUALITY_BUDGETS: Readonly<
  Record<Exclude<QualityTierId, 'adaptive'>, RenderBudgetLimit>
> = Object.freeze({
  low: Object.freeze({
    tier: 'low',
    maxVramMb: 192,
    maxTextureRes: 256,
    maxDrawCalls: 120,
    maxTriangles: 250_000,
    targetFrameMs: 250,
    shadowMapSize: 512,
  }),
  medium: Object.freeze({
    tier: 'medium',
    maxVramMb: 320,
    maxTextureRes: 512,
    maxDrawCalls: 220,
    maxTriangles: 600_000,
    targetFrameMs: 600,
    shadowMapSize: 1024,
  }),
  high: Object.freeze({
    tier: 'high',
    maxVramMb: 512,
    maxTextureRes: 1024,
    maxDrawCalls: 350,
    maxTriangles: 1_200_000,
    targetFrameMs: 2500,
    shadowMapSize: 2048,
  }),
  ultra: Object.freeze({
    tier: 'ultra',
    maxVramMb: 896,
    maxTextureRes: 2048,
    maxDrawCalls: 500,
    maxTriangles: 2_000_000,
    targetFrameMs: 4500,
    shadowMapSize: 2048,
  }),
});

export function resolveAdaptiveTier(complexityScore: number): Exclude<QualityTierId, 'adaptive'> {
  if (complexityScore < 18) return 'ultra';
  if (complexityScore < 45) return 'high';
  if (complexityScore < 95) return 'medium';
  return 'low';
}

export interface BudgetEvaluationResult {
  passed: boolean;
  tier: Exclude<QualityTierId, 'adaptive'>;
  renderMode: RenderMode;
  limit: RenderBudgetLimit;
  violations: string[];
}

export function evaluateRenderBudget(
  snapshot: RenderTelemetrySnapshot,
  tier: QualityTierId,
  renderMode: RenderMode = 'final',
  complexityScore = 30
): BudgetEvaluationResult {
  const resolvedTier = tier === 'adaptive' ? resolveAdaptiveTier(complexityScore) : tier;
  const limit = V6_QUALITY_BUDGETS[resolvedTier];
  const violations: string[] = [];

  if (snapshot.estimatedVramMb > limit.maxVramMb) {
    violations.push(
      `VRAM ${snapshot.estimatedVramMb.toFixed(1)} MB exceeds ${resolvedTier} cap (${limit.maxVramMb} MB)`
    );
  }
  if (snapshot.drawCalls > limit.maxDrawCalls) {
    violations.push(
      `Draw calls ${snapshot.drawCalls} exceeds ${resolvedTier} cap (${limit.maxDrawCalls})`
    );
  }
  if (snapshot.triangles > limit.maxTriangles) {
    violations.push(
      `Triangles ${snapshot.triangles} exceeds ${resolvedTier} cap (${limit.maxTriangles})`
    );
  }
  const effectiveFrameTarget =
    renderMode === 'preview' ? Math.round(limit.targetFrameMs * 0.65) : limit.targetFrameMs;
  if (snapshot.frameRenderMs !== undefined && snapshot.frameRenderMs > effectiveFrameTarget) {
    violations.push(
      `Steady-state frameRenderMs ${snapshot.frameRenderMs} ms exceeds ${resolvedTier}/${renderMode} target (${effectiveFrameTarget} ms)`
    );
  }

  return {
    passed: violations.length === 0,
    tier: resolvedTier,
    renderMode,
    limit,
    violations,
  };
}

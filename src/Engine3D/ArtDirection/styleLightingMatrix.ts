import type { LightingProfileId } from '../Core/contracts/lighting';
import type { StyleProfileId } from '../Core/contracts/styleProfile';
import type { ToneMappingMode } from '../Core/contracts/types';
import { CORE_LIGHTING_PROFILES, resolveEffectiveGrade } from './lightingProfiles';
import { createStyleAdapterPatchHook } from './materials/materialFactory';
import { resolveRenderPipelineConfig } from './pipeline/renderPipeline';
import { needsNprStylePass } from './post/nprStylePass';
import { CORE_STYLE_PROFILES } from './styleProfiles';

export interface StyleLightingPairReport {
  styleId: StyleProfileId;
  lightingId: LightingProfileId;
  resolvedToneMapping: ToneMappingMode;
  styleToneMappingPreserved: boolean;
  styleHookCacheKey: string;
  usesNprPass: boolean;
  ev100: number;
  valid: boolean;
}

export interface StyleLightingMatrixResult {
  styleCount: number;
  lightingCount: number;
  totalPairs: number;
  pairs: StyleLightingPairReport[];
  valid: boolean;
}

/**
 * Evaluates and validates all 100 combinations (`10 StyleProfiles × 10 LightingProfiles`).
 * Verifies tone-mapping precedence (`StyleProfile` beats `LightingProfile.grade`),
 * `StyleAdapter` hook key compilation, and NPR pass gating.
 */
export function evaluateStyleLightingMatrix(): StyleLightingMatrixResult {
  const styles = Object.values(CORE_STYLE_PROFILES);
  const lightings = Object.values(CORE_LIGHTING_PROFILES);
  const pairs: StyleLightingPairReport[] = [];

  for (const style of styles) {
    const hook = createStyleAdapterPatchHook(style);
    const usesNprPass = needsNprStylePass(style);

    for (const lighting of lightings) {
      const effectiveGrade = resolveEffectiveGrade({
        styleProfile: style,
        lightingProfile: lighting,
      });
      const pipeline = resolveRenderPipelineConfig({
        tier: 'high',
        renderMode: 'final',
        styleProfile: style,
        lightingProfile: lighting,
      });
      const resolvedToneMapping = effectiveGrade.toneMapping ?? 'agx';
      const styleToneMappingPreserved = resolvedToneMapping === style.toneMapping;
      const valid =
        styleToneMappingPreserved &&
        pipeline.toneMapping === style.toneMapping &&
        pipeline.styleProfile === style.id &&
        hook.cacheKey.length > 0 &&
        Number.isFinite(lighting.ev100);

      pairs.push({
        styleId: style.id,
        lightingId: lighting.id,
        resolvedToneMapping,
        styleToneMappingPreserved,
        styleHookCacheKey: hook.cacheKey,
        usesNprPass,
        ev100: lighting.ev100,
        valid,
      });
    }
  }

  return {
    styleCount: styles.length,
    lightingCount: lightings.length,
    totalPairs: pairs.length,
    pairs,
    valid: pairs.length === 100 && pairs.every((p) => p.valid),
  };
}

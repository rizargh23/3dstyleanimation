import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { needsNprStylePass } from '../Engine3D/ArtDirection/post/nprStylePass';
import { evaluateStyleLightingMatrix } from '../Engine3D/ArtDirection/styleLightingMatrix';
import {
  CORE_STYLE_PROFILES,
  defineStyleProfile,
  resolveStyleProfile,
} from '../Engine3D/ArtDirection/styleProfiles';
import { auditSourceDeterminism } from '../Engine3D/Production/validation/determinismAudit';

function collectFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

describe('Engine3D V6 Stage 9 — 10×10 Style × Lighting Matrix & NPR Post-Pass', () => {
  it('validates all 100 Style × Lighting combinations and preserves Style toneMapping precedence', () => {
    const matrix = evaluateStyleLightingMatrix();
    expect(matrix.styleCount).toBe(10);
    expect(matrix.lightingCount).toBe(10);
    expect(matrix.totalPairs).toBe(100);
    expect(matrix.valid).toBe(true);

    const featurePairs = matrix.pairs.filter((p) => p.styleId === 'feature-animation');
    expect(featurePairs).toHaveLength(10);
    for (const p of featurePairs) {
      expect(p.resolvedToneMapping).toBe('aces-filmic');
    }

    const comicPairs = matrix.pairs.filter((p) => p.styleId === 'graphic-comic');
    expect(comicPairs).toHaveLength(10);
    for (const p of comicPairs) {
      expect(p.resolvedToneMapping).toBe('neutral');
      expect(p.usesNprPass).toBe(true);
    }

    const minimalistPairs = matrix.pairs.filter((p) => p.styleId === 'minimalist');
    for (const p of minimalistPairs) {
      expect(p.resolvedToneMapping).toBe('neutral');
      expect(p.usesNprPass).toBe(false);
    }
  });

  it('supports immutable custom style inheritance without mutating CORE_STYLE_PROFILES', () => {
    const custom = defineStyleProfile({
      id: 'noir-ink',
      extends: 'graphic-comic',
      outline: { widthPx: 2.2 },
    });
    expect(custom.id).toBe('noir-ink');
    expect(custom.outline.widthPx).toBe(2.2);
    expect(custom.npr.halftone).toBe(CORE_STYLE_PROFILES['graphic-comic'].npr.halftone);
    expect(CORE_STYLE_PROFILES['graphic-comic'].outline.widthPx).toBe(1.8);
  });

  it('gates NPR post-pass cleanly so PBR/ECR profiles incur zero extra pass overhead', () => {
    expect(needsNprStylePass(resolveStyleProfile('expressive-cinematic-realism'))).toBe(false);
    expect(needsNprStylePass(resolveStyleProfile('photorealistic'))).toBe(false);
    expect(needsNprStylePass(resolveStyleProfile('cinematic-realism'))).toBe(false);
    expect(needsNprStylePass(resolveStyleProfile('feature-animation'))).toBe(false);
    expect(needsNprStylePass(resolveStyleProfile('minimalist'))).toBe(false);

    expect(needsNprStylePass(resolveStyleProfile('stylized-realism'))).toBe(true);
    expect(needsNprStylePass(resolveStyleProfile('anime-cinematic'))).toBe(true);
    expect(needsNprStylePass(resolveStyleProfile('painterly'))).toBe(true);
    expect(needsNprStylePass(resolveStyleProfile('graphic-comic'))).toBe(true);
  });

  it('keeps src/Engine3D/ 100% deterministic', () => {
    const files = collectFiles(path.resolve(process.cwd(), 'src/Engine3D'));
    const violations = files.flatMap((file) =>
      auditSourceDeterminism(fs.readFileSync(file, 'utf8'), path.relative(process.cwd(), file))
    );
    expect(violations).toEqual([]);
  });
});

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { compareImages, decodePng, encodePng } from '../../scripts/lib/pngMetrics.mjs';
import { planRenderChunks } from '../../scripts/render-chunked.mjs';
import { loadOfflineKtx2OrFallback } from '../Engine3D/ArtDirection/materials/ktx2Pipeline';
import {
  createPresetMaterialProfile,
  createV6Material,
} from '../Engine3D/ArtDirection/materials/materialFactory';
import { resolveStyleProfile } from '../Engine3D/ArtDirection/styleProfiles';
import { generateIrisScleraTexture } from '../Engine3D/Characters/facial/eyeShader';
import { auditSourceDeterminism } from '../Engine3D/Production/validation/determinismAudit';
import { evaluateRenderBudget } from '../Engine3D/Production/validation/renderBudget';
import { disposeAllV6Caches } from '../Engine3D/Production/validation/resourceDisposal';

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

describe('Engine3D V6 Stage 10 — KTX2, Chunked Render, PNG/SSIM Regression & Disposal', () => {
  it('round-trips RGBA PNGs cleanly and computes exact YIQ diff & SSIM metrics', () => {
    const width = 16;
    const height = 16;
    const data = new Uint8Array(width * height * 4);
    for (let i = 0; i < width * height; i++) {
      data[i * 4] = (i * 13) % 256;
      data[i * 4 + 1] = (i * 29) % 256;
      data[i * 4 + 2] = (i * 47) % 256;
      data[i * 4 + 3] = 255;
    }

    const encoded = encodePng({ width, height, data });
    const decoded = decodePng(encoded);
    expect(decoded.width).toBe(width);
    expect(decoded.height).toBe(height);
    expect(Array.from(decoded.data)).toEqual(Array.from(data));

    const same = compareImages({ baseline: decoded, actual: decoded });
    expect(same.diffRatio).toBe(0);
    expect(same.ssim).toBeCloseTo(1.0, 6);

    const perturbed = new Uint8Array(data);
    for (let p = 0; p < 64; p++) {
      perturbed[p * 4] = 255 - perturbed[p * 4];
      perturbed[p * 4 + 1] = 255 - perturbed[p * 4 + 1];
    }
    const diff = compareImages({
      baseline: decoded,
      actual: { width, height, data: perturbed },
    });
    expect(diff.diffRatio).toBeGreaterThan(0.1);
    expect(diff.ssim).toBeLessThan(0.95);
  });

  it('plans exact non-overlapping chunk ranges with zero dropped or duplicate frames', () => {
    const plan = planRenderChunks(2000, 450, 'out/chunks');
    expect(plan.chunks).toHaveLength(5);
    expect(plan.chunks[0].startFrame).toBe(0);
    expect(plan.chunks[0].endFrame).toBe(449);
    expect(plan.chunks[4].startFrame).toBe(1800);
    expect(plan.chunks[4].endFrame).toBe(1999);
    const totalCovered = plan.chunks.reduce((acc, c) => acc + c.frameCount, 0);
    expect(totalCovered).toBe(2000);
  });

  it('enforces offline-only KTX2 URIs and falls back cleanly to procedural maps', async () => {
    await expect(
      loadOfflineKtx2OrFallback(null, {
        uri: 'https://cdn.example.com/tex.ktx2',
        channel: 'albedo',
        fallbackCategory: 'stone',
      })
    ).rejects.toThrow();

    const fb = await loadOfflineKtx2OrFallback(null, {
      uri: '/textures/stone.ktx2',
      channel: 'normal',
      fallbackCategory: 'stone',
      fallbackSize: 128,
    });
    expect(fb.source).toBe('procedural-fallback');
    expect(fb.texture).toBeDefined();
  });

  it('disposes all shared V6 GPU caches cleanly (+0 leak across repeated cycles) and checks render budgets', async () => {
    await disposeAllV6Caches();

    const style = resolveStyleProfile('expressive-cinematic-realism');
    createV6Material(createPresetMaterialProfile('cloth', '#345'), style, { textureSize: 128 });
    generateIrisScleraTexture('#4E3B2C', 128);

    const first = await disposeAllV6Caches();
    expect(first.total).toBeGreaterThan(0);

    // Repeat cycle must leave 0 leaked entries
    const second = await disposeAllV6Caches();
    expect(second.total).toBe(0);

    const budgetPass = evaluateRenderBudget(
      {
        drawCalls: 140,
        triangles: 420000,
        geometries: 48,
        textures: 24,
        programs: 12,
        renderTargets: 4,
        estimatedVramMb: 280,
      },
      'high'
    );
    expect(budgetPass.passed).toBe(true);
  });

  it('keeps src/Engine3D/ 100% deterministic', () => {
    const files = collectFiles(path.resolve(process.cwd(), 'src/Engine3D'));
    const violations = files.flatMap((file) =>
      auditSourceDeterminism(fs.readFileSync(file, 'utf8'), path.relative(process.cwd(), file))
    );
    expect(violations).toEqual([]);
  });
});

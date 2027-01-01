import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  computeVertexCurvatureAttribute,
  createPresetMaterialProfile,
  createV6Material,
  DEFAULT_CATEGORY_CALIBRATIONS,
  disposePennerLutCache,
  disposeV6MaterialCache,
  disposeV6TextureCache,
  generatePennerSkinLut,
  generateProceduralSurfaceTextures,
} from '../Engine3D/ArtDirection/materials';
import { CORE_STYLE_PROFILES } from '../Engine3D/ArtDirection/styleProfiles';
import type { MaterialCategory } from '../Engine3D/Core/contracts/materialProfile';
import { auditSourceDeterminism } from '../Engine3D/Production/validation/determinismAudit';

const ALL_17_CATEGORIES: MaterialCategory[] = [
  'skin',
  'hair',
  'cloth',
  'leather',
  'wood',
  'stone',
  'metal',
  'glass',
  'water',
  'soil',
  'sand',
  'foliage',
  'ceramic',
  'paint',
  'fur',
  'feathers',
  'scales',
];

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

describe('Engine3D V6 Stage 3 — Unified Material System & LookDev', () => {
  it('generates deterministic warm-scatter Penner skin SSS LUT (R > G > B in terminator)', () => {
    disposePennerLutCache();
    const lutA = generatePennerSkinLut(64);
    const dataA = lutA.image.data as Uint8Array;
    expect(dataA.length).toBe(64 * 64 * 4);

    // Sample high-curvature mid-terminator pixel (N·L ≈ -0.15 => x = 27, y = 52)
    const idx = (52 * 64 + 27) * 4;
    expect(dataA[idx]).toBeGreaterThan(dataA[idx + 1]);
    expect(dataA[idx + 1]).toBeGreaterThanOrEqual(dataA[idx + 2]);

    disposePennerLutCache();
    const lutB = generatePennerSkinLut(64);
    const dataB = lutB.image.data as Uint8Array;
    expect(Array.from(dataB)).toEqual(Array.from(dataA));
    disposePennerLutCache();
  });

  it('computes finite [0..1] vertex curvature attribute without screen derivatives', () => {
    const sphere = new THREE.SphereGeometry(0.5, 24, 16);
    computeVertexCurvatureAttribute(sphere, 0.3);
    const curvSphere = sphere.attributes.aCurvature as THREE.BufferAttribute;
    expect(curvSphere).toBeDefined();
    for (let i = 0; i < curvSphere.count; i++) {
      const v = curvSphere.getX(i);
      expect(Number.isFinite(v)).toBe(true);
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
    }

    const knot = new THREE.TorusKnotGeometry(0.4, 0.12, 48, 8);
    computeVertexCurvatureAttribute(knot, 0.25);
    const curvKnot = knot.attributes.aCurvature as THREE.BufferAttribute;
    expect(curvKnot.count).toBe(knot.attributes.position.count);

    sphere.dispose();
    knot.dispose();
  });

  it('calibrates all 17 MaterialCategory defaults with zero plastic clearcoat on skin/cloth', () => {
    expect(Object.keys(DEFAULT_CATEGORY_CALIBRATIONS)).toHaveLength(17);
    for (const cat of ALL_17_CATEGORIES) {
      expect(DEFAULT_CATEGORY_CALIBRATIONS[cat]).toBeDefined();
      expect(DEFAULT_CATEGORY_CALIBRATIONS[cat].category).toBe(cat);
    }
    expect(DEFAULT_CATEGORY_CALIBRATIONS.skin.clearcoat?.intensity).toBe(0);
    expect(DEFAULT_CATEGORY_CALIBRATIONS.cloth.clearcoat?.intensity).toBe(0);
    expect(DEFAULT_CATEGORY_CALIBRATIONS.cloth.sheen?.intensity).toBeGreaterThan(0);
    expect(DEFAULT_CATEGORY_CALIBRATIONS.fur.sheen?.intensity).toBeGreaterThan(0);
  });

  it('packs deterministic ORM+Height textures across hero categories', () => {
    disposeV6TextureCache();
    const cats: MaterialCategory[] = ['skin', 'cloth', 'leather', 'wood', 'stone', 'metal', 'hair'];
    for (const cat of cats) {
      const bundle = generateProceduralSurfaceTextures(cat, 0.6, cat === 'metal' ? 1 : 0, 777, 128);
      expect(bundle.albedo.image.width).toBe(128);
      expect(bundle.normalMap.image.width).toBe(128);
      expect(bundle.ormHeightMap.image.width).toBe(128);
      const orm = bundle.ormHeightMap.image.data as Uint8Array;
      expect(orm.length).toBe(128 * 128 * 4);
    }
    const disposedCount = disposeV6TextureCache();
    expect(disposedCount).toBe(cats.length * 3);
  });

  it('composes deterministic StyleAdapter cache keys across all 10 StyleProfiles and disposes cleanly', () => {
    disposeV6MaterialCache();
    const skinProfile = createPresetMaterialProfile('skin', '#D49B7A', {
      weathering: { wearAmount: 0.1, dirtAmount: 0.1, wetness: 0, heightContrast: 0.5 },
    });

    const keys = new Set<string>();
    for (const style of Object.values(CORE_STYLE_PROFILES)) {
      const mat = createV6Material(skinProfile, style, {
        textureSize: 128,
        hasVertexCurvature: true,
        regionalSkinTint: true,
      });
      const k = mat.customProgramCacheKey();
      expect(k).toContain('skin_');
      expect(k).toContain(`style_${style.id}`);
      keys.add(k);
    }
    expect(keys.size).toBe(10);

    expect(disposeV6MaterialCache()).toBe(10);
    disposeV6TextureCache();
    disposePennerLutCache();
  });

  it('maintains zero determinism violations across all src/Engine3D/ files', () => {
    const files = collectFiles(path.resolve(process.cwd(), 'src/Engine3D'));
    const violations = files.flatMap((file) =>
      auditSourceDeterminism(fs.readFileSync(file, 'utf8'), path.relative(process.cwd(), file))
    );
    expect(violations).toEqual([]);
  });
});

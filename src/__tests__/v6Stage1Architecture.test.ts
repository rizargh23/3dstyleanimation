import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import {
  CORE_LIGHTING_PROFILES,
  resolveEffectiveGrade,
  resolveLightingProfile,
} from '../Engine3D/ArtDirection/lightingProfiles';
import {
  CORE_STYLE_PROFILES,
  defineStyleProfile,
  resolveStyleProfile,
} from '../Engine3D/ArtDirection/styleProfiles';
import {
  createNeutralProjectConfig,
  resolveProjectConfig,
} from '../Engine3D/Core/config/projectConfig';
import {
  normalizeHeadFaceMode,
  resolveHoldFrames,
} from '../Engine3D/Core/contracts/types';
import { createShaderPatchPipeline } from '../Engine3D/Core/shader/shaderPatchPipeline';
import {
  auditSourceDeterminism,
  evaluateRenderBudget,
  GpuResourceTracker,
  validateProjectStoryboard,
} from '../Engine3D/Production/validation';
import * as EngineLib from '../lib';
import { BTD_PROJECT_CONFIG, btdEditorialValidators } from '../Projects/BeforeTheDawn';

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

describe('Engine3D V6 Stage 1 — Universal Architecture & Contracts', () => {
  it('keeps src/Engine3D/ completely free of BTD coupling and Projects/ imports', () => {
    const root = path.resolve(process.cwd(), 'src/Engine3D');
    const files = collectFiles(root);
    expect(files.length).toBeGreaterThan(10);
    const forbidden = /\b(BTD|BeforeTheDawn|fajr-dawn|Poppins|islamic-history)\b|Projects\//;
    const leaks: string[] = [];
    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      if (forbidden.test(content)) {
        leaks.push(path.relative(process.cwd(), file));
      }
    }
    expect(leaks).toEqual([]);
  });

  it('normalizes legacy HeadFaceMode aliases and cadence specs deterministically', () => {
    expect(normalizeHeadFaceMode('faceless')).toBe('plain');
    expect(normalizeHeadFaceMode('restricted')).toBe('masked');
    expect(normalizeHeadFaceMode('facial')).toBe('hybrid-3d');
    expect(normalizeHeadFaceMode('full-3d')).toBe('hybrid-3d');
    expect(normalizeHeadFaceMode('decal-legacy')).toBe('decal-2d');
    expect(normalizeHeadFaceMode('plain')).toBe('plain');

    expect(resolveHoldFrames('ones')).toBe(1);
    expect(resolveHoldFrames('twos')).toBe(2);
    expect(resolveHoldFrames('threes')).toBe(3);
    expect(resolveHoldFrames({ holdFrames: 4 })).toBe(4);
  });

  it('chains ShaderPatchPipeline hooks deterministically and guards CSM setup/dispose', () => {
    const pipeline = createShaderPatchPipeline();
    const mat = new THREE.MeshStandardMaterial();
    const calls: string[] = [];

    pipeline.register(mat, {
      id: 'dqs',
      order: 20,
      cacheKey: 'dqs_v6',
      apply: () => calls.push('dqs'),
    });
    pipeline.register(mat, {
      id: 'wind',
      order: 5,
      cacheKey: 'wind_v6',
      apply: () => calls.push('wind'),
    });

    const mockCsm = {
      cascades: 3,
      setupMaterial: (m: THREE.Material) => {
        m.onBeforeCompile = () => {
          calls.push('csm');
        };
      },
      dispose: () => {
        // Simulates CSM.js L364 deleting material.onBeforeCompile
        Reflect.deleteProperty(mat, 'onBeforeCompile');
      },
    };

    pipeline.wrapCSM(mockCsm);
    mockCsm.setupMaterial(mat);

    expect(mat.customProgramCacheKey()).toBe('v6:wind_v6|csm_3|dqs_v6');
    mat.onBeforeCompile(
      {} as THREE.WebGLProgramParametersWithUniforms,
      {} as THREE.WebGLRenderer
    );
    expect(calls).toEqual(['wind', 'csm', 'dqs']);

    calls.length = 0;
    mockCsm.dispose();
    expect(pipeline.has(mat, 'csm')).toBe(false);
    expect(pipeline.has(mat, 'wind')).toBe(true);
    expect(pipeline.has(mat, 'dqs')).toBe(true);
    expect(mat.customProgramCacheKey()).toBe('v6:wind_v6|dqs_v6');
    mat.onBeforeCompile(
      {} as THREE.WebGLProgramParametersWithUniforms,
      {} as THREE.WebGLRenderer
    );
    expect(calls).toEqual(['wind', 'dqs']);
    mat.dispose();
  });

  it('produces deeply frozen neutral ProjectConfig isolated from BTD_PROJECT_CONFIG', () => {
    const neutral = createNeutralProjectConfig();
    expect(neutral.brand.brandTag).toBe('');
    expect(neutral.defaultArtDirection).toBe('expressive-cinematic-realism');
    expect(neutral.defaultThemeId).toBe('natural-daylight');
    expect(neutral.defaultRenderPresetId).toBe('landscape-1080p');
    expect(neutral.brand.fonts.googleFontsUrl).toBeUndefined();
    expect(Object.isFrozen(neutral)).toBe(true);
    expect(Object.isFrozen(neutral.brand)).toBe(true);

    const custom = resolveProjectConfig({ id: 'sci-fi-film', brand: { brandTag: 'NOVA' } });
    expect(custom.brand.brandTag).toBe('NOVA');
    expect(neutral.brand.brandTag).toBe('');

    expect(BTD_PROJECT_CONFIG.id).toBe('before-the-dawn');
    expect(BTD_PROJECT_CONFIG.brand.brandTag).toBe('BTD');
    expect(BTD_PROJECT_CONFIG.defaultThemeId).toBe('fajr-dawn');
    expect(BTD_PROJECT_CONFIG.defaultRenderPresetId).toBe('portrait-1080x1920');
    expect(BTD_PROJECT_CONFIG.validators.length).toBeGreaterThanOrEqual(2);
  });

  it('runs pluggable editorial validators only when requested', () => {
    const baseEpisode = {
      episodeId: 'scifi-01',
      title: 'Orbital Drift',
      pillar: 'islamic-history',
      theme: 'custom-neon',
      characters: {
        pilot: {
          characterId: 'pilot',
          name: 'Pilot A',
          headMode: 'facial',
          facialSpec: { eyeColor: '#111' },
          periodAndAge: '2088 CE',
          historicalRole: 'astronaut',
        },
      },
      scenes: [{ sceneId: 's1', durationSeconds: 4, placements: [{ characterId: 'pilot' }] }],
    };

    const neutralRes = validateProjectStoryboard(baseEpisode);
    expect(neutralRes.valid).toBe(true);
    expect(neutralRes.errors).toEqual([]);

    const btdRes = validateProjectStoryboard(baseEpisode, {
      validators: btdEditorialValidators,
    });
    expect(btdRes.valid).toBe(false);
    expect(btdRes.errors.some((e) => e.code === 'BTD_ISLAMIC_FACIAL_FORBIDDEN')).toBe(true);
  });

  it('defines 10 StyleProfiles, 10 LightingProfiles, and preserves Style toneMapping precedence', () => {
    expect(Object.keys(CORE_STYLE_PROFILES)).toHaveLength(10);
    expect(Object.keys(CORE_LIGHTING_PROFILES)).toHaveLength(10);

    const ecr = resolveStyleProfile('ecr');
    expect(ecr.id).toBe('expressive-cinematic-realism');
    expect(ecr.outline.mode).toBe('none');

    const customStyle = defineStyleProfile({
      id: 'noir-ink',
      extends: 'graphic-comic',
      outline: { widthPx: 2.2 },
    });
    expect(customStyle.id).toBe('noir-ink');
    expect(customStyle.diffuseBands).toBe(2);
    expect(customStyle.outline.widthPx).toBe(2.2);

    const featureAnim = resolveStyleProfile('feature-animation');
    const daylight = resolveLightingProfile('natural-daylight');
    const grade = resolveEffectiveGrade({
      styleProfile: featureAnim,
      lightingProfile: daylight,
    });
    // feature-animation ('aces-filmic') must NOT be clobbered by natural-daylight ('agx')
    expect(grade.toneMapping).toBe('aces-filmic');

    const overridden = resolveEffectiveGrade({
      styleProfile: featureAnim,
      lightingProfile: daylight,
      shotOverride: { toneMapping: 'neutral', contrast: 1.2 },
    });
    expect(overridden.toneMapping).toBe('neutral');
    expect(overridden.contrast).toBe(1.2);
  });

  it('preserves full v5 compat barrel exports including validateProductionConsistency', () => {
    expect(typeof EngineLib.validateStoryboard).toBe('function');
    expect(typeof EngineLib.validateProductionConsistency).toBe('function');
    expect(typeof EngineLib.createEpisodeStoryboard).toBe('function');
    expect(typeof EngineLib.StoryboardRunner).toBe('function');
    expect(EngineLib.BTD_COLORS.deepFajrIndigo).toBe('#131B2E');
    expect(EngineLib.Engine3D).toBeDefined();
  });

  it('audits determinism, GPU resource disposal (+0 leak), and render budgets', () => {
    const cleanCode = `// clean comment: ${'use'}${'Frame'}() or Math.${'random'}()\nconst x = 42;`;
    expect(auditSourceDeterminism(cleanCode, 'clean.ts')).toEqual([]);

    const dirtyCode = `${'use'}${'Frame'}(() => { const n = Math.${'random'}(); });`;
    const violations = auditSourceDeterminism(dirtyCode, 'dirty.ts');
    expect(violations).toHaveLength(2);

    const tracker = new GpuResourceTracker();
    const dispose = vi.fn();
    tracker.track('geometry', { dispose });
    tracker.track('material', { dispose });
    tracker.track('renderTarget', { dispose });
    expect(tracker.snapshot().total).toBe(3);
    expect(tracker.disposeAll()).toBe(3);
    expect(tracker.snapshot().total).toBe(0);
    expect(dispose).toHaveBeenCalledTimes(3);

    const pass = evaluateRenderBudget(
      {
        drawCalls: 180,
        triangles: 400_000,
        geometries: 40,
        textures: 24,
        programs: 12,
        renderTargets: 3,
        estimatedVramMb: 280,
        frameRenderMs: 1200,
      },
      'high',
      'final'
    );
    expect(pass.passed).toBe(true);

    const fail = evaluateRenderBudget(
      {
        drawCalls: 600,
        triangles: 2_500_000,
        geometries: 100,
        textures: 80,
        programs: 20,
        renderTargets: 5,
        estimatedVramMb: 640,
        frameRenderMs: 3200,
      },
      'high',
      'preview'
    );
    expect(fail.passed).toBe(false);
    expect(fail.violations.length).toBe(4);
  });
});

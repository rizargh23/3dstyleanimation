import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { resolveDirectionalLightRig } from '../Engine3D/ArtDirection/lighting/shadowSystem';
import {
  kelvinToLinearRgb,
  resolveLightingProfile,
} from '../Engine3D/ArtDirection/lightingProfiles';
import { DeterministicGTAOPass } from '../Engine3D/ArtDirection/pipeline/deterministicGtaoPass';
import {
  resolveRenderPipelineConfig,
  toneMappingModeToThree,
} from '../Engine3D/ArtDirection/pipeline/renderPipeline';
import {
  createLinearGradePass,
  LINEAR_GRADE_SHADER,
} from '../Engine3D/ArtDirection/post/linearGradePass';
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

describe('Engine3D V6 Stage 2 — Linear HDR RenderPipeline, IBL, AO & Grading', () => {
  it('generates byte-for-byte deterministic GTAO noise textures (zero Math.random)', () => {
    const texA = DeterministicGTAOPass.prototype.generateNoise(16);
    const texB = DeterministicGTAOPass.prototype.generateNoise(16);
    const bytesA = texA.image.data as Uint8Array;
    const bytesB = texB.image.data as Uint8Array;
    expect(bytesA.length).toBe(16 * 16 * 4);
    expect(Array.from(bytesA)).toEqual(Array.from(bytesB));
    texA.dispose();
    texB.dispose();
  });

  it('resolves RenderPipelineConfig deterministically across tiers and preview/final modes', () => {
    const low = resolveRenderPipelineConfig({ tier: 'low', renderMode: 'preview' });
    expect(low.antiAliasing).toBe('fxaa');
    expect(low.ao.enabled).toBe(false);
    expect(low.bloom.enabled).toBe(false);
    expect(low.outputScale).toBe(0.5);

    const med = resolveRenderPipelineConfig({ tier: 'medium', renderMode: 'final' });
    expect(med.hdrBuffer).toBe(true);
    expect(med.antiAliasing).toBe('smaa');
    expect(med.bloom.threshold).toBeGreaterThanOrEqual(1.0);

    const high = resolveRenderPipelineConfig({ tier: 'high', renderMode: 'final' });
    expect(high.antiAliasing).toBe('msaa4');
    expect(high.ao.enabled).toBe(true);
    expect(high.ao.technique).toBe('deterministic-gtao');
    expect(high.ao.scale).toBe(0.5);

    const ultraPreview = resolveRenderPipelineConfig({ tier: 'ultra', renderMode: 'preview' });
    expect(ultraPreview.ao.scale).toBe(0.5);
    expect(ultraPreview.dof.maxBokehPx).toBeLessThanOrEqual(8);
    expect(ultraPreview.motionBlur.enabled).toBe(false);

    const ultraFinal = resolveRenderPipelineConfig({ tier: 'ultra', renderMode: 'final' });
    expect(ultraFinal.ao.scale).toBe(1.0);
    expect(ultraFinal.antiAliasing).toBe('msaa4+smaa');

    const adaptiveHigh = resolveRenderPipelineConfig({
      tier: 'adaptive',
      complexityScore: 30,
      renderMode: 'final',
    });
    expect(adaptiveHigh.tier).toBe('high');

    expect(toneMappingModeToThree('agx')).toBe(THREE.AgXToneMapping);
    expect(toneMappingModeToThree('neutral')).toBe(THREE.NeutralToneMapping);
    expect(toneMappingModeToThree('aces-filmic')).toBe(THREE.ACESFilmicToneMapping);
  });

  it('computes accurate Kelvin-to-linear RGB and exact keyToFillStops directional ratios', () => {
    const warm = kelvinToLinearRgb(3200);
    expect(warm[0]).toBeGreaterThan(warm[2]);

    const neutral = kelvinToLinearRgb(6500);
    expect(Math.abs(neutral[0] - neutral[2])).toBeLessThan(0.05);

    const cool = kelvinToLinearRgb(9000);
    expect(cool[2]).toBeGreaterThan(cool[0]);

    const golden = resolveLightingProfile('golden-hour');
    const rig = resolveDirectionalLightRig(golden);
    const expectedFill = rig.key.intensity / 2 ** golden.keyToFillStops;
    expect(rig.fill.intensity).toBeCloseTo(expectedFill, 6);
    expect(rig.rim.intensity).toBeCloseTo(rig.key.intensity * golden.rimLight.intensityRatio, 6);
  });

  it('builds LinearGradePass with spatial-XY deterministic grain and exact uniforms', () => {
    expect(LINEAR_GRADE_SHADER.fragmentShader).toContain('spatialHash(floor(gl_FragCoord.xy))');
    expect(LINEAR_GRADE_SHADER.fragmentShader).toContain('exp2(uExposureStops)');

    const profile = resolveLightingProfile('warm-sunset');
    const pass = createLinearGradePass(profile.grade);
    expect(pass.uniforms.uExposureStops.value).toBeCloseTo(profile.grade.exposureStops, 6);
    expect(pass.uniforms.uContrast.value).toBeCloseTo(profile.grade.contrast, 6);
    expect(pass.uniforms.uSaturation.value).toBeCloseTo(profile.grade.saturation, 6);
    expect(pass.uniforms.uKelvinShift.value).toBeGreaterThan(0);
    pass.dispose();
  });

  it('passes static determinism audit across every file in src/Engine3D/', () => {
    const files = collectFiles(path.resolve(process.cwd(), 'src/Engine3D'));
    const allViolations = files.flatMap((file) =>
      auditSourceDeterminism(fs.readFileSync(file, 'utf8'), path.relative(process.cwd(), file))
    );
    expect(allViolations).toEqual([]);
  });
});

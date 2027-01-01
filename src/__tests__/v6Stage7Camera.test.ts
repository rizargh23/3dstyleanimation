import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolveRenderPipelineConfig } from '../Engine3D/ArtDirection/pipeline/renderPipeline';
import {
  auditV6ShotContinuity,
  computeSensorFovDeg,
  computeThinLensCoCPx,
  computeThinLensSignedCoCPx,
  CORE_SHOT_PRESETS,
  evaluateHandheldNoise,
  evaluateHermiteRackFocus,
  resolveEffectiveDofConfig,
  resolveFramingAnchorNdc,
  resolveShotPreset,
  SENSOR_FORMATS,
  solveAspectAwareFraming,
} from '../Engine3D/Core/camera';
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

describe('Engine3D V6 Stage 7 — Camera Grammar, Physical CoC DoF & Continuity', () => {
  it('computes exact vertical FOV across all 4 cinema sensor formats', () => {
    expect(Object.keys(SENSOR_FORMATS)).toHaveLength(4);
    expect(computeSensorFovDeg(50, 'full-frame')).toBeCloseTo(26.99, 2);
    expect(computeSensorFovDeg(50, 'super35')).toBeLessThan(computeSensorFovDeg(50, 'full-frame'));
    expect(computeSensorFovDeg(50, 'aps-c')).toBeLessThan(computeSensorFovDeg(50, 'super35'));
    expect(SENSOR_FORMATS['anamorphic-2x'].anamorphicSqueeze).toBe(2.0);
  });

  it('computes physical thin-lens CoC (0 at focus, monotonic away, f-stop & clamp) and Hermite rack focus', () => {
    const dof = {
      enabled: true,
      focalLengthMm: 50,
      fStop: 2.0,
      sensorWidthMm: 36,
      focusDistance: 5.0,
      halfRes: true,
      maxBokehPx: 14,
    };

    expect(computeThinLensSignedCoCPx(5.0, dof, 1920)).toBeCloseTo(0, 6);
    expect(computeThinLensSignedCoCPx(2.0, dof, 1920)).toBeLessThan(0);
    expect(computeThinLensSignedCoCPx(12.0, dof, 1920)).toBeGreaterThan(0);

    const nearCoc = computeThinLensCoCPx(6.5, dof, 1920);
    const farCoc = computeThinLensCoCPx(12.0, dof, 1920);
    expect(farCoc).toBeGreaterThan(nearCoc);

    // Stopping down reduces bokeh radius
    const stoppedDown = { ...dof, fStop: 8.0 };
    expect(computeThinLensCoCPx(12.0, stoppedDown, 1920)).toBeLessThan(farCoc);

    // Clamped strictly by maxBokehPx
    expect(computeThinLensCoCPx(500, dof, 1920)).toBeLessThanOrEqual(dof.maxBokehPx);
    expect(computeThinLensCoCPx(500, { ...dof, enabled: false }, 1920)).toBe(0);

    // Smooth Hermite rack focus pull endpoints & midpoint
    expect(evaluateHermiteRackFocus(2.0, 8.0, 0.5, 1.0, 2.0)).toBe(2.0);
    expect(evaluateHermiteRackFocus(2.0, 8.0, 2.0, 1.0, 2.0)).toBeCloseTo(5.0, 5);
    expect(evaluateHermiteRackFocus(2.0, 8.0, 3.5, 1.0, 2.0)).toBe(8.0);
  });

  it('provides 10 valid shot presets and merges dofOverride cleanly into RenderPipelineConfig', () => {
    const keys = Object.keys(CORE_SHOT_PRESETS);
    expect(keys).toHaveLength(10);

    const close = resolveShotPreset('closeup-intimacy');
    expect(close.lens.focalLengthMm).toBe(85);
    expect(close.dofOverride?.enabled).toBe(true);

    const baseCfg = resolveRenderPipelineConfig({ tier: 'high' });
    const mergedDof = resolveEffectiveDofConfig(baseCfg.dof, close, { maxBokehPx: 10 });
    expect(mergedDof.enabled).toBe(true);
    expect(mergedDof.fStop).toBe(2.0);
    expect(mergedDof.maxBokehPx).toBe(10);

    const overrideCfg = resolveRenderPipelineConfig({
      tier: 'high',
      overrides: { dof: mergedDof },
    });
    expect(overrideCfg.dof.enabled).toBe(true);
    expect(overrideCfg.dof.focalLengthMm).toBe(85);
  });

  it('generates deterministic 3-band 1/f handheld drift scaled inversely by focal length', () => {
    const zero = evaluateHandheldNoise(1.5, { seed: 's1', intensity: 0, dutchRollDeg: 0 });
    expect(zero.positionOffset).toEqual([0, 0, 0]);
    expect(zero.pitchRad).toBe(0);
    expect(zero.yawRad).toBe(0);
    expect(zero.rollRad).toBe(0);

    const a = evaluateHandheldNoise(2.35, { seed: 's1', intensity: 0.6, focalLengthMm: 24 });
    const _b = evaluateHandheldNoise(0.15, { seed: 's1', intensity: 0.6, focalLengthMm: 24 });
    const c = evaluateHandheldNoise(2.35, { seed: 's1', intensity: 0.6, focalLengthMm: 24 });
    expect(c).toEqual(a);
    expect(_b).not.toEqual(a);

    const tele = evaluateHandheldNoise(2.35, { seed: 's1', intensity: 0.6, focalLengthMm: 85 });
    expect(Math.abs(tele.pitchRad)).toBeLessThan(Math.abs(a.pitchRad));
  });

  it('solves aspect-aware framing distinctly for 9:16 portrait vs 16:9 widescreen', () => {
    const portraitAnchor = resolveFramingAnchorNdc('rule-of-thirds', 9 / 16, 'left');
    const wideAnchor = resolveFramingAnchorNdc('rule-of-thirds', 16 / 9, 'left');
    expect(Math.abs(portraitAnchor.ndcX)).toBeLessThan(Math.abs(wideAnchor.ndcX));

    const pFrame = solveAspectAwareFraming({
      subjectPos: [0, 0, 0],
      subjectHeightM: 1.75,
      aspect: 9 / 16,
      fovDeg: 35,
      framingRule: 'rule-of-thirds',
    });
    const wFrame = solveAspectAwareFraming({
      subjectPos: [0, 0, 0],
      subjectHeightM: 1.75,
      aspect: 16 / 9,
      fovDeg: 35,
      framingRule: 'rule-of-thirds',
    });
    // Portrait pulls slightly farther to protect bottom caption safe zone
    expect(pFrame.cameraDistanceM).toBeGreaterThan(wFrame.cameraDistanceM);
    expect(pFrame.withinSafeCore).toBe(true);
    expect(wFrame.withinSafeCore).toBe(true);
  });

  it('audits EV exposure whiplash, 30-degree jump cuts, FOV whiplash, and 180-degree axis flips', () => {
    const issues = auditV6ShotContinuity([
      {
        id: 's1',
        subjectId: 'hero',
        fovDeg: 28,
        focalLengthMm: 50,
        cameraDistanceM: 4.0,
        azimuthDeg: 0,
        ev100: 12,
        axisSideVec: [0, 0, 1],
      },
      {
        id: 's2',
        subjectId: 'hero',
        fovDeg: 70, // > 38 deg whiplash
        focalLengthMm: 52, // < 15%
        cameraDistanceM: 4.2, // < 20%
        azimuthDeg: 10, // < 30 deg jump cut
        ev100: 4.0, // > 3.5 stop whiplash
        axisSideVec: [0, 0, -1], // 180-deg flip
      },
    ]);
    const codes = new Set(issues.map((x) => x.code));
    expect(codes.has('ev-exposure-whiplash')).toBe(true);
    expect(codes.has('fov-whiplash')).toBe(true);
    expect(codes.has('jump-cut-30deg')).toBe(true);
    expect(codes.has('axis-flip-180')).toBe(true);
  });

  it('keeps src/Engine3D/ 100% deterministic', () => {
    const files = collectFiles(path.resolve(process.cwd(), 'src/Engine3D'));
    const violations = files.flatMap((file) =>
      auditSourceDeterminism(fs.readFileSync(file, 'utf8'), path.relative(process.cwd(), file))
    );
    expect(violations).toEqual([]);
  });
});

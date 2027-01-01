import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  assertOfflineAssetUri,
  type BiplanarTerrainSpec,
  buildBatchedScatterMesh,
  buildModularArchKitGeometries,
  evaluateAckermannVehicle,
  evaluateAvianWingKinematics,
  evaluateQuadrupedKinematics,
  generateBiomeScatter,
  resolveFurShellCount,
  sampleBiplanarTerrainHeight,
  sampleBiplanarTerrainNormal,
  UNIVERSAL_ASSET_TEMPLATES,
} from '../Engine3D/Assets/v6';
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

const TEST_TERRAIN: BiplanarTerrainSpec = {
  sizeM: 40,
  segments: 32,
  seed: 101,
  heightScaleM: 2.0,
  corridorCenterX: () => 0,
  corridorHalfWidthM: 2.5,
  cliffRimZ: -4.0,
  cliffBoostM: 12.0,
};

describe('Engine3D V6 Stage 8 — Creatures, Biplanar Terrain, BatchedMesh & Ackermann Vehicles', () => {
  it('enforces offline-only GLB URIs (0 CDN calls) and registers neutral asset templates', () => {
    expect(() => assertOfflineAssetUri('https://example.com/model.glb')).toThrow();
    expect(() => assertOfflineAssetUri('http://cdn.example.com/a.glb')).toThrow();
    expect(() => assertOfflineAssetUri('//cdn.example.com/a.glb')).toThrow();
    expect(assertOfflineAssetUri('/assets/hero.glb')).toBe('/assets/hero.glb');
    expect(Object.keys(UNIVERSAL_ASSET_TEMPLATES).length).toBeGreaterThanOrEqual(6);
  });

  it('solves quadruped gaits with Verlet tail, avian wing spread/fold, and tier-clamped fur shells', () => {
    const walk = evaluateQuadrupedKinematics({ gait: 'walk', speedMps: 1.4, timeSec: 0.4 });
    const trot = evaluateQuadrupedKinematics({ gait: 'trot', speedMps: 2.5, timeSec: 0.4 });
    const gallop = evaluateQuadrupedKinematics({ gait: 'gallop', speedMps: 5.5, timeSec: 0.4 });

    expect(walk.limbPhaseOffsets).not.toEqual(trot.limbPhaseOffsets);
    expect(trot.limbPhaseOffsets).not.toEqual(gallop.limbPhaseOffsets);
    expect(trot.tailNodes.length).toBe(6);

    const soar = evaluateAvianWingKinematics({ mode: 'soar', timeSec: 1.0 });
    const perch = evaluateAvianWingKinematics({ mode: 'perch', timeSec: 1.0 });
    expect(soar.featherSpread01).toBeGreaterThan(perch.featherSpread01);

    expect(resolveFurShellCount(16, 'low', 'final')).toBe(0);
    expect(resolveFurShellCount(16, 'medium', 'final')).toBeLessThanOrEqual(4);
    expect(resolveFurShellCount(16, 'high', 'final')).toBeLessThanOrEqual(8);
    expect(resolveFurShellCount(16, 'ultra', 'preview')).toBeLessThanOrEqual(8);
    expect(resolveFurShellCount(16, 'ultra', 'final')).toBe(16);
  });

  it('samples deterministic biplanar terrain heights and detects steep cliff slopes', () => {
    const hA = sampleBiplanarTerrainHeight(2.5, -10.5, TEST_TERRAIN);
    const hB = sampleBiplanarTerrainHeight(2.5, -10.5, TEST_TERRAIN);
    expect(hB).toBe(hA);

    // Rear canyon rim should rise steeply above valley floor
    const valleyH = sampleBiplanarTerrainHeight(0, 2.0, TEST_TERRAIN);
    const cliffTopH = sampleBiplanarTerrainHeight(5.0, -17.0, TEST_TERRAIN);
    expect(cliffTopH).toBeGreaterThan(valleyH + 5.0);

    // Find a steep cliff slope along the rim transition
    let minNormalY = 1;
    for (let z = -4; z >= -18; z -= 0.5) {
      const n = sampleBiplanarTerrainNormal(5.0, z, TEST_TERRAIN);
      minNormalY = Math.min(minNormalY, n.y);
    }
    expect(minNormalY).toBeLessThan(0.7);
  });

  it('respects scatter exclusion corridors and batches instances into a single BatchedMesh with positive determinants', () => {
    const instances = generateBiomeScatter({
      seed: 'test-scatter',
      count: 30,
      halfExtentM: 14,
      minSpacingM: 1.2,
      maxSlope: 0.65,
      prototypeCount: 2,
      terrain: TEST_TERRAIN,
      exclusionCorridor: { centerX: () => 0, halfWidthM: 2.5 },
    });

    expect(instances.length).toBeGreaterThanOrEqual(15);
    for (const inst of instances) {
      expect(Math.abs(inst.position[0])).toBeGreaterThanOrEqual(2.5);
    }

    const p0 = new THREE.ConeGeometry(0.6, 1.8, 6);
    const p1 = new THREE.DodecahedronGeometry(0.5, 0);
    const mat = new THREE.MeshStandardMaterial({ color: '#456' });
    const { batchedMesh, drawCallReductionPct, normalizedPrototypes } = buildBatchedScatterMesh(
      [p0, p1],
      instances,
      mat
    );

    expect(batchedMesh.isBatchedMesh).toBe(true);
    expect(batchedMesh.instanceCount).toBe(instances.length);
    expect(drawCallReductionPct).toBeGreaterThanOrEqual(40);

    const m = new THREE.Matrix4();
    for (let i = 0; i < batchedMesh.instanceCount; i++) {
      batchedMesh.getMatrixAt(i, m);
      expect(m.determinant()).toBeGreaterThan(0);
    }

    const kit = buildModularArchKitGeometries(3.2, 3.1);
    expect(kit.pillar.attributes.position.count).toBeGreaterThan(0);
    kit.dispose();
    p0.dispose();
    p1.dispose();
    mat.dispose();
    batchedMesh.dispose();
    for (const g of normalizedPrototypes) g.dispose();
  });

  it('integrates curved Ackermann vehicles accurately out to 120s with inner steer > outer steer', () => {
    const state = evaluateAckermannVehicle(
      {
        wheelbaseM: 2.4,
        trackWidthM: 1.5,
        wheelRadiusM: 0.4,
        speedAt: () => 2.0,
        steerAngleAt: () => 0.25, // Constant left turn
      },
      120,
      (x, z) => 0.05 * Math.sin(x * 0.1) + 0.05 * Math.cos(z * 0.1)
    );

    expect(Number.isFinite(state.x)).toBe(true);
    expect(Number.isFinite(state.z)).toBe(true);
    expect(state.distanceTraveledM).toBeCloseTo(240, 2);
    expect(state.wheelSpinRad).toBeCloseTo(240 / 0.4, 2);
    expect(Math.abs(state.steerLeftRad)).toBeGreaterThan(Math.abs(state.steerRightRad));
  });

  it('keeps src/Engine3D/ 100% deterministic', () => {
    const files = collectFiles(path.resolve(process.cwd(), 'src/Engine3D'));
    const violations = files.flatMap((file) =>
      auditSourceDeterminism(fs.readFileSync(file, 'utf8'), path.relative(process.cwd(), file))
    );
    expect(violations).toEqual([]);
  });
});

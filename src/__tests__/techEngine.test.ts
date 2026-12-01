import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { computeCameraTransform } from '../engine/core/CameraDirector';
import { DEFAULT_LIGHTING_MOOD } from '../engine/core/materials';
import { THEME_PRESETS } from '../engine/core/themes';
import { injectAutoToonMaterials } from '../engine/hard-surface/AutoToonInjector';
import { computeExplodedOffset } from '../engine/hard-surface/ExplodedView';
import { evalScalarTrack } from '../engine/hard-surface/HardSurfacePrimitives';
import { evaluateFlightPath } from '../engine/tech/FlightPathController';
import { computeScaleComparisonLayout } from '../engine/tech/ScaleComparisonRig';
import { AIRCRAFT_SPECS } from '../engine/vehicles/aviation/AircraftBase';
import { projectWorldToScreen } from '../overlays/tech/Callout3D';
import { computeEpisodeDurationInFrames, validateStoryboard } from '../schema/validate';
import {
  PROTOTYPE_AVIATION_TECH_916,
  PROTOTYPE_GADGET_MECH_916,
} from '../storyboards/tech-prototypes';

describe('v3.2 Hard-Surface, Vehicle & Technology History Engine', () => {
  it('defines all 4 new Tech History lighting & environment themes cleanly', () => {
    for (const id of [
      'high-altitude-sky',
      'studio-blueprint',
      'hangar-tarmac',
      'open-ocean',
    ] as const) {
      const theme = THEME_PRESETS[id];
      expect(theme.id).toBe(id);
      expect(theme.fogDensity).toBeGreaterThan(0);
      expect(theme.keyIntensity).toBeGreaterThan(0.5);
    }
  });

  it('defines all 7 reference aircraft blueprints with accurate real-world wingspan ordering', () => {
    expect(Object.keys(AIRCRAFT_SPECS)).toHaveLength(7);
    expect(AIRCRAFT_SPECS.a380.wingspanMeters).toBeGreaterThan(AIRCRAFT_SPECS.b777.wingspanMeters);
    expect(AIRCRAFT_SPECS.b777.wingspanMeters).toBeGreaterThan(AIRCRAFT_SPECS.b2.wingspanMeters);
    expect(AIRCRAFT_SPECS.b2.wingspanMeters).toBeCloseTo(52.4, 1);
    expect(AIRCRAFT_SPECS.b2.wingspanMeters).toBeGreaterThan(AIRCRAFT_SPECS.su57.wingspanMeters);
    expect(AIRCRAFT_SPECS.f22.wingspanMeters).toBeGreaterThan(AIRCRAFT_SPECS.f35.wingspanMeters);
  });

  it('evaluates FlightPathController deterministically with auto-banking and formation offsets', () => {
    const turningPath = {
      waypoints: [
        [-4, 1, 6] as [number, number, number],
        [0, 1.5, 0] as [number, number, number],
        [5, 2, -6] as [number, number, number],
      ],
      bankMultiplier: 1.0,
    };

    const s1 = evaluateFlightPath(turningPath, 0.5, 1.2);
    const s2 = evaluateFlightPath(turningPath, 0.5, 1.2);
    expect(s1).toEqual(s2);
    expect(Math.abs(s1.bankAngle)).toBeGreaterThan(0.05);

    const wingman = evaluateFlightPath(
      { ...turningPath, formationOffset: [-3, 0, 2] },
      0.5,
      1.2
    );
    const separation = Math.hypot(
      wingman.position[0] - s1.position[0],
      wingman.position[2] - s1.position[2]
    );
    expect(separation).toBeGreaterThan(2.5);
  });

  it('computes smooth deterministic ExplodedView offsets and ScalarTrack interpolation', () => {
    expect(computeExplodedOffset([0, 1, 0], [0, 0, 2], 0)).toEqual([0, 1, 0]);
    const mid = computeExplodedOffset([0, 1, 0], [0, 0, 2], 0.5);
    expect(mid[2]).toBeGreaterThan(0.5);
    expect(evalScalarTrack([0, 1], 0)).toBe(0);
    expect(evalScalarTrack([0, 1], 1)).toBe(1);
    expect(evalScalarTrack(0.42, 0.7)).toBe(0.42);
  });

  it('injects Auto-Toon materials, silhouette outlines, crease lines, and exposes namedNodes on GLB groups', () => {
    const group = new THREE.Group();
    const turret = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ color: '#4A688A' })
    );
    turret.name = 'Turret';
    group.add(turret);

    const res = injectAutoToonMaterials(group, { mood: DEFAULT_LIGHTING_MOOD });
    expect(res.meshCount).toBe(1);
    expect(res.namedNodes.get('Turret')).toBe(turret);
    expect(turret.material).toBeInstanceOf(THREE.MeshToonMaterial);
    // Should attach both inverted-hull outline shell and EdgesGeometry crease lines
    expect(turret.children.length).toBe(2);
  });

  it('computes proportional ScaleComparisonRig world scales from real-world meters', () => {
    const layout = computeScaleComparisonLayout({
      items: [
        { entityId: 'a380', preset: 'a380', label: 'A380', realMeters: 79.75 },
        { entityId: 'b2', preset: 'b2', label: 'B-2', realMeters: 52.4 },
        { entityId: 'f22', preset: 'f22', label: 'F-22', realMeters: 13.56 },
      ],
    });
    expect(layout[0].worldSpan / layout[1].worldSpan).toBeCloseTo(79.75 / 52.4, 2);
    expect(layout[1].worldSpan / layout[2].worldSpan).toBeCloseTo(52.4 / 13.56, 2);
  });

  it('supports v3.2 Tech camera modes and deterministic Callout3D world-to-screen projection', () => {
    const chase = computeCameraTransform(
      {
        shotType: 'wingman-cam',
        startPosition: [0, 2, 5],
        endPosition: [0, 2, 5],
        startLookAt: [0, 0, 0],
        endLookAt: [0, 0, 0],
      },
      0.5,
      1.0,
      9 / 16,
      { followTarget: { position: [10, 3, -5], forward: [0, 0, -1], right: [1, 0, 0] } }
    );
    expect(chase.lookAt[0]).toBeCloseTo(10, 0);

    const ortho = computeCameraTransform(
      {
        shotType: 'blueprint-ortho-transition',
        orthoProfile: 'top-down',
        startPosition: [4, 3, 5],
        endPosition: [0, 12, 0],
        startLookAt: [0, 0, 0],
        endLookAt: [0, 0, 0],
        fov: 44,
      },
      1.0,
      1.0,
      9 / 16
    );
    expect(ortho.fov).toBeLessThan(18);
    expect(ortho.position[1]).toBeGreaterThan(15);

    // Center world point [0,0,0] looking from [0,0,5] should project directly to canvas center
    const proj = projectWorldToScreen(
      [0, 0, 0],
      { position: [0, 0, 5], lookAt: [0, 0, 0], fov: 45 },
      1080,
      1920
    );
    expect(proj.visible).toBe(true);
    expect(proj.x).toBeCloseTo(540, 1);
    expect(proj.y).toBeCloseTo(960, 1);
  });

  it('validates Prototype A (Aviation) and Prototype B (Gadget/Naval) storyboards with zero errors', () => {
    const resA = validateStoryboard(PROTOTYPE_AVIATION_TECH_916);
    expect(resA.valid).toBe(true);
    expect(resA.issues.filter((i) => i.level === 'error')).toHaveLength(0);
    expect(computeEpisodeDurationInFrames(PROTOTYPE_AVIATION_TECH_916)).toBe(480); // 16s * 30fps

    const resB = validateStoryboard(PROTOTYPE_GADGET_MECH_916);
    expect(resB.valid).toBe(true);
    expect(resB.issues.filter((i) => i.level === 'error')).toHaveLength(0);
    expect(computeEpisodeDurationInFrames(PROTOTYPE_GADGET_MECH_916)).toBe(450); // 15s * 30fps
  });
});

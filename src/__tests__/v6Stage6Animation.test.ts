import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  applyArtisticOverrides,
  computeQuinticInertialOffset,
  evaluateAnimationStack,
  evaluateWinterGait,
  FINGER_GRIP_PRESETS,
  inertializeQuaternion,
  inertializeVector3,
  matchLocomotionPhase8,
  quantizeCadenceFrame,
  solveFootLock,
  solveGripSocketIK,
  solveVerletChain,
  solveXpbdCloth,
  XPBD_MAX_GRID_DIM,
} from '../Engine3D/Core/animation';
import type { GripSocketSpec, PerformanceLayer } from '../Engine3D/Core/contracts/animation';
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

describe('Engine3D V6 Stage 6 — AnimationStack, Biomechanics, Physics & Grip IK', () => {
  it('reproduces Winter (2009) walk vs run gait signatures and scales cadence with speed', () => {
    const slowWalk = evaluateWinterGait({ speedMps: 0.9 }, 0.3);
    const briskWalk = evaluateWinterGait({ speedMps: 1.5 }, 0.3);
    const run = evaluateWinterGait({ speedMps: 3.0 }, 0.2);

    expect(slowWalk.mode).toBe('walk');
    expect(slowWalk.stanceRatio).toBeCloseTo(0.6, 2);
    expect(briskWalk.strideFreqHz).toBeGreaterThan(slowWalk.strideFreqHz);

    // Check double support exists in walking cycle
    let sawDoubleSupport = false;
    for (let i = 0; i < 40; i++) {
      const s = evaluateWinterGait({ speedMps: 1.3 }, i * 0.03);
      if (s.isDoubleSupport) sawDoubleSupport = true;
    }
    expect(sawDoubleSupport).toBe(true);

    // Running has < 45% stance and clear airborne flight phase
    expect(run.mode).toBe('run');
    expect(run.stanceRatio).toBeLessThan(0.45);
    let sawFlight = false;
    for (let i = 0; i < 40; i++) {
      const s = evaluateWinterGait({ speedMps: 3.0 }, i * 0.02);
      if (s.isFlightPhase) sawFlight = true;
    }
    expect(sawFlight).toBe(true);
  });

  it('locks planted stance feet within < 2 mm drift and grounds to terrain height', () => {
    const groundFn = (x: number, z: number) => 0.12 + x * 0.02 + z * 0.01;
    let lockedSamples = 0;
    let prevLeftAnchor: { x: number; z: number } | null = null;
    let maxDriftM = 0;

    for (let i = 0; i < 60; i++) {
      const t = i * 0.02;
      const gait = evaluateWinterGait({ speedMps: 1.2 }, t);
      const locked = solveFootLock(gait, groundFn, { headingRad: 0.2 });

      if (locked.left.isLocked && gait.leftFoot.cycleIndex === 0) {
        lockedSamples++;
        if (prevLeftAnchor) {
          const drift = Math.hypot(locked.left.x - prevLeftAnchor.x, locked.left.z - prevLeftAnchor.z);
          maxDriftM = Math.max(maxDriftM, drift);
        }
        prevLeftAnchor = { x: locked.left.x, z: locked.left.z };
        expect(locked.left.y).toBeCloseTo(groundFn(locked.left.x, locked.left.z), 5);
        expect(locked.left.anchorDriftM).toBeLessThan(0.002);
      }
    }

    expect(lockedSamples).toBeGreaterThan(5);
    expect(maxDriftM).toBeLessThan(0.002);
  });

  it('computes C2 Bollo quintic inertialization and 8-phase matching accurately', () => {
    expect(computeQuinticInertialOffset(1.0, 0.2, 0.0, 0, 0.4)).toBeCloseTo(1.0, 6);
    expect(computeQuinticInertialOffset(1.0, 0.2, 0.0, 0.4, 0.4)).toBe(0);
    expect(computeQuinticInertialOffset(1.0, 0.2, 0.0, 0.8, 0.4)).toBe(0);

    // Smooth monotonic-style bounded decay (no wild overshoot)
    const mid = computeQuinticInertialOffset(1.0, 0.0, 0.0, 0.2, 0.4);
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(1);

    const vOut = inertializeVector3(
      new THREE.Vector3(2, 0, 0),
      new THREE.Vector3(-1, 0, 0),
      new THREE.Vector3(),
      new THREE.Vector3(),
      0.2,
      0.4
    );
    expect(vOut.x).toBeGreaterThan(1);
    expect(vOut.x).toBeLessThan(2);

    const qTarget = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 1.0, 0));
    const qPrev = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.2, 0));
    const qMid = inertializeQuaternion(qTarget, qPrev, 0, 0.15, 0.4);
    expect(qMid.length()).toBeCloseTo(1.0, 5);

    const m0 = matchLocomotionPhase8(0.02, 0);
    expect(m0.phaseName).toBe('heelStrikeL');
    const mWrap = matchLocomotionPhase8(0.98, 0.5);
    expect(mWrap.matchedPhase01).toBeCloseTo(0.5, 4);
  });

  it('solves deterministic Verlet spring-bone chains preserving bone length and collider clearance', () => {
    const collider = { kind: 'sphere' as const, center: new THREE.Vector3(0, -0.35, 0), radius: 0.18 };
    const rootAt = (t: number) => new THREE.Vector3(Math.sin(t * 2) * 0.05, 0, 0);
    const windAt = (t: number) => new THREE.Vector3(0.5 * Math.sin(t * 3), 0, 1.2);
    const spec = { segmentCount: 6, segmentLengthM: 0.12, stiffness: 0.2, windowSec: 0.9 };

    const a = solveVerletChain(spec, 3.5, rootAt, windAt, [collider]);
    const _mid = solveVerletChain(spec, 0.2, rootAt, windAt, [collider]);
    const b = solveVerletChain(spec, 3.5, rootAt, windAt, [collider]);

    // Out-of-order exact determinism
    expect(b.positions).toEqual(a.positions);
    expect(_mid.positions[6].x).not.toBeNaN();

    // Bone-length preservation (±1 mm except distal nodes actively pushed by sphere collider)
    for (let i = 1; i < a.positions.length; i++) {
      const distToCol = a.positions[i].distanceTo(collider.center);
      expect(distToCol).toBeGreaterThanOrEqual(collider.radius - 1e-4);
      if (distToCol > collider.radius + 0.005) {
        expect(Math.abs(a.segmentLengths[i - 1] - spec.segmentLengthM)).toBeLessThan(0.002);
      }
    }
  });

  it('caps XPBD cloth <= 12×12, enforces pins, resolves colliders, and is seek-order deterministic', () => {
    const collider = { kind: 'sphere' as const, center: new THREE.Vector3(0, -0.45, 0.1), radius: 0.2 };
    const anchorAt = (_t: number, u: number) => new THREE.Vector3((u - 0.5) * 0.8, 0, 0);
    const windAt = (t: number) => new THREE.Vector3(0, 0, 2.0 + Math.sin(t * 2.5) * 0.5);

    const r1 = solveXpbdCloth({ cols: 24, rows: 20, widthM: 0.8, heightM: 0.8, windowSec: 0.8 }, 2.4, anchorAt, windAt, [collider]);
    const r2 = solveXpbdCloth({ cols: 24, rows: 20, widthM: 0.8, heightM: 0.8, windowSec: 0.8 }, 2.4, anchorAt, windAt, [collider]);

    expect(r1.cols).toBe(XPBD_MAX_GRID_DIM);
    expect(r1.rows).toBe(XPBD_MAX_GRID_DIM);
    expect(Array.from(r1.positions)).toEqual(Array.from(r2.positions));

    // Zero NaNs, pinned row intact, and zero vertex penetration into sphere collider
    for (let i = 0; i < r1.cols * r1.rows; i++) {
      const x = r1.positions[i * 3];
      const y = r1.positions[i * 3 + 1];
      const z = r1.positions[i * 3 + 2];
      expect(Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z)).toBe(true);
      if (i < r1.cols) {
        const expected = anchorAt(2.4, i / (r1.cols - 1));
        expect(x).toBeCloseTo(expected.x, 5);
        expect(y).toBeCloseTo(expected.y, 5);
      } else {
        const d = Math.hypot(x - collider.center.x, y - collider.center.y, z - collider.center.z);
        expect(d).toBeGreaterThanOrEqual(collider.radius);
      }
    }
  });

  it('solves GripSocketSpec 2-bone arm IK within < 5 mm and differentiates all 6 grip poses', () => {
    const socket: GripSocketSpec = {
      id: 'handle',
      hand: 'right',
      localPosition: [0.05, 0.1, 0],
      localRotationEuler: [0, 0.2, 0],
      gripPose: 'power',
    };
    const objMatrix = new THREE.Matrix4().makeTranslation(0.25, 0.1, 0.35);
    const ik = solveGripSocketIK(socket, objMatrix, new THREE.Vector3(0.15, 0.4, 0), 0.31, 0.28);
    expect(ik.reachable).toBe(true);
    expect(ik.gapMeters).toBeLessThan(0.005);

    const poses = Object.keys(FINGER_GRIP_PRESETS) as Array<GripSocketSpec['gripPose']>;
    expect(poses).toHaveLength(6);
    expect(FINGER_GRIP_PRESETS.power.indexCurlRad).toBeGreaterThan(FINGER_GRIP_PRESETS.open.indexCurlRad);
    expect(FINGER_GRIP_PRESETS.point.middleCurlRad).toBeGreaterThan(FINGER_GRIP_PRESETS.point.indexCurlRad);
  });

  it('evaluates stepped cadence, volume-preserving squash-and-stretch, and layered AnimationStack', () => {
    expect(quantizeCadenceFrame(5, 'ones')).toBe(5);
    expect(quantizeCadenceFrame(5, 'twos')).toBe(4);
    expect(quantizeCadenceFrame(5, 'threes')).toBe(3);
    expect(quantizeCadenceFrame(7, { holdFrames: 4 })).toBe(4);

    const art = applyArtisticOverrides(
      { hipPitch: 0.4 },
      { physicsWeight: 0.2, artisticOverrideWeight: 0.8, followThroughMultiplier: 1.5, arcBoost: 0.2 },
      0.5,
      0.25
    );
    const [sx, sy, sz] = art.squashScale;
    expect(sx * sy * sz).toBeCloseTo(1.0, 5);
    expect(art.pose.hipPitch).toBeGreaterThan(0.4);
    expect(art.arcBoost).toBeGreaterThan(0);

    const layers: PerformanceLayer[] = [
      {
        id: 'base',
        priority: 0,
        weight: 1,
        blendMode: 'override',
        cadence: 'ones',
        blendPolicy: { physicsWeight: 1, artisticOverrideWeight: 0 },
      },
      {
        id: 'upperAdd',
        priority: 1,
        weight: 0.5,
        blendMode: 'additive',
        cadence: 'twos',
        blendPolicy: { physicsWeight: 1, artisticOverrideWeight: 0 },
      },
      {
        id: 'maskHand',
        priority: 2,
        weight: 1,
        blendMode: 'masked',
        mask: { includeBones: ['handR'] },
        cadence: 'ones',
        blendPolicy: { physicsWeight: 1, artisticOverrideWeight: 0 },
      },
    ];
    const evalRes = evaluateAnimationStack(layers, 5, 30, {
      base: () => ({ spine: 0.2, handR: 0.1 }),
      upperAdd: (_t, f) => ({ spine: f === 4 ? 0.4 : 0.99 }),
      maskHand: () => ({ spine: 9.9, handR: 0.8 }),
    });
    expect(evalRes.appliedLayers).toEqual(['base', 'upperAdd', 'maskHand']);
    expect(evalRes.pose.spine).toBeCloseTo(0.4, 5); // 0.2 + 0.5 * 0.4 (masked ignored spine!)
    expect(evalRes.pose.handR).toBeCloseTo(0.8, 5);
  });

  it('keeps src/Engine3D/ 100% deterministic', () => {
    const files = collectFiles(path.resolve(process.cwd(), 'src/Engine3D'));
    const violations = files.flatMap((file) =>
      auditSourceDeterminism(fs.readFileSync(file, 'utf8'), path.relative(process.cwd(), file))
    );
    expect(violations).toEqual([]);
  });
});

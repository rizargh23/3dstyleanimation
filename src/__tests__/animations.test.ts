import { describe, expect, it } from 'vitest';
import {
  blendPoses,
  computeCharacterPose,
  computeFootSyncedTime,
  computeLookAtAngles,
  layerPoses,
} from '../engine/core/animations';
import type { CharacterActionType } from '../schema/rig';

const ALL_ACTIONS: CharacterActionType[] = [
  'idle',
  'walk',
  'run',
  'turn',
  'lookAt',
  'gesture',
  'point',
  'react',
  'inspectProp',
  'assistCarry',
  'twoWayTalk',
  'rideMount',
  'formationMarch',
];

describe('deterministic character animations engine', () => {
  it('computes finite, deterministic poses for all 13 action primitives', () => {
    for (const action of ALL_ACTIONS) {
      const poseA = computeCharacterPose(action, 1.75, 0.3);
      const poseB = computeCharacterPose(action, 1.75, 0.3);
      expect(poseA).toEqual(poseB);

      expect(Number.isFinite(poseA.rootOffsetY)).toBe(true);
      expect(Number.isFinite(poseA.torsoPitch)).toBe(true);
      expect(Number.isFinite(poseA.headYaw)).toBe(true);
      expect(Number.isFinite(poseA.leftHip)).toBe(true);
      expect(Number.isFinite(poseA.rightKnee)).toBe(true);
      expect(Number.isFinite(poseA.cloakLowerSway)).toBe(true);
    }
  });

  it('applies hip abduction for rideMount to prevent saddle clipping', () => {
    const ride = computeCharacterPose('rideMount', 0.5);
    expect(ride.leftHipZ).toBeLessThan(-0.2);
    expect(ride.rightHipZ).toBeGreaterThan(0.2);
  });

  it('blends poses cleanly at boundary weights 0 and 1', () => {
    const idle = computeCharacterPose('idle', 1.0);
    const point = computeCharacterPose('point', 1.0);
    expect(blendPoses(idle, point, 0)).toEqual(idle);
    expect(blendPoses(idle, point, 1)).toEqual(point);

    const mid = blendPoses(idle, point, 0.5);
    expect(mid.rightShoulder[0]).toBeCloseTo((idle.rightShoulder[0] + point.rightShoulder[0]) / 2, 5);
  });

  it('layers upper-body action on top of lower-body locomotion', () => {
    const walk = computeCharacterPose('walk', 0.8);
    const point = computeCharacterPose('point', 0.8);
    const layered = layerPoses(walk, point);

    // Lower body stays locked to walk
    expect(layered.leftHip).toBe(walk.leftHip);
    expect(layered.rightKnee).toBe(walk.rightKnee);
    // Upper arms & head follow point
    expect(layered.rightShoulder).toEqual(point.rightShoulder);
    expect(layered.headYaw).toBe(point.headYaw);
  });

  it('computes distance-locked foot sync time and falls back when stationary', () => {
    expect(computeFootSyncedTime('walk', undefined, 2.5)).toBe(2.5);
    expect(computeFootSyncedTime('walk', 0, 2.5)).toBe(2.5);
    expect(computeFootSyncedTime('idle', 5.0, 2.5)).toBe(2.5);

    const t1 = computeFootSyncedTime('walk', 1.35, 99);
    const t2 = computeFootSyncedTime('walk', 2.7, 99);
    expect(t2).toBeCloseTo(t1 * 2, 5);
  });

  it('clamps computeLookAtAngles to natural neck/torso limits', () => {
    const front = computeLookAtAngles([0, 0, 0], 0, [0, 1.55, 5]);
    expect(front.headYaw).toBeCloseTo(0, 4);
    expect(front.headPitch).toBeCloseTo(0, 4);

    // Target directly behind character should still clamp cleanly within [-1.05, 1.05]
    const behind = computeLookAtAngles([0, 0, 0], 0, [0.1, 1.55, -5]);
    expect(Math.abs(behind.headYaw + behind.torsoYaw)).toBeLessThanOrEqual(1.06);
    expect(Math.abs(behind.headPitch)).toBeLessThanOrEqual(0.46);
  });
});

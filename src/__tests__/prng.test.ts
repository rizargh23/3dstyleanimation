import { describe, expect, it } from 'vitest';
import {
  applyEasing,
  clamp,
  createRng,
  type EasingKind,
  fbm2D,
  lerp,
  noise1D,
  noise2D,
  range,
  smoothstep,
  smoothstepRange,
} from '../engine/core/prng';

describe('prng & deterministic math utilities', () => {
  it('produces identical sequences for the same seed', () => {
    const rngA = createRng(4201);
    const rngB = createRng(4201);
    const seqA = Array.from({ length: 20 }, () => rngA());
    const seqB = Array.from({ length: 20 }, () => rngB());
    expect(seqA).toEqual(seqB);
    for (const v of seqA) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('produces distinct sequences for different seeds', () => {
    const rngA = createRng(100);
    const rngB = createRng(200);
    expect(rngA()).not.toBe(rngB());
  });

  it('respects range, clamp, lerp, and smoothstep bounds', () => {
    const rng = createRng(77);
    for (let i = 0; i < 50; i++) {
      const v = range(rng, -5, 12);
      expect(v).toBeGreaterThanOrEqual(-5);
      expect(v).toBeLessThanOrEqual(12);
    }
    expect(clamp(-2, 0, 1)).toBe(0);
    expect(clamp(5, 0, 1)).toBe(1);
    expect(lerp(10, 20, 0.25)).toBe(12.5);
    expect(smoothstep(0)).toBe(0);
    expect(smoothstep(0.5)).toBe(0.5);
    expect(smoothstep(1)).toBe(1);
    expect(smoothstepRange(5, 10, 5)).toBe(0);
    expect(smoothstepRange(5, 10, 10)).toBe(1);
  });

  it('keeps all easing kinds bounded on [0, 1] and monotonic at endpoints', () => {
    const kinds: EasingKind[] = ['linear', 'ease-in-out', 'ease-out', 'ease-out-expo', 'ease-in'];
    for (const kind of kinds) {
      expect(applyEasing(0, kind)).toBeCloseTo(0, 6);
      expect(applyEasing(1, kind)).toBeCloseTo(1, 6);
      expect(applyEasing(-0.5, kind)).toBeCloseTo(0, 6);
      expect(applyEasing(1.5, kind)).toBeCloseTo(1, 6);
      const mid = applyEasing(0.5, kind);
      expect(mid).toBeGreaterThanOrEqual(0);
      expect(mid).toBeLessThanOrEqual(1);
    }
  });

  it('returns deterministic bounded 1D/2D noise and fBm', () => {
    expect(noise1D(3.14, 9101)).toBe(noise1D(3.14, 9101));
    expect(noise2D(1.5, -2.25, 4201)).toBe(noise2D(1.5, -2.25, 4201));
    expect(fbm2D(0.5, 0.75, 3, 7309)).toBe(fbm2D(0.5, 0.75, 3, 7309));

    for (let i = -10; i <= 10; i++) {
      const n1 = noise1D(i * 0.37, 1337);
      const n2 = noise2D(i * 0.41, -i * 0.23, 4201);
      const fb = fbm2D(i * 0.2, i * 0.3, 3, 4201);
      expect(n1).toBeGreaterThanOrEqual(-1);
      expect(n1).toBeLessThanOrEqual(1);
      expect(n2).toBeGreaterThanOrEqual(-1);
      expect(n2).toBeLessThanOrEqual(1);
      expect(fb).toBeGreaterThanOrEqual(-1);
      expect(fb).toBeLessThanOrEqual(1);
    }
  });
});

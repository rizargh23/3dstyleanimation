import { describe, expect, it } from 'vitest';
import { computeCutawayTiming } from '../overlays/cutaway/cutawayTiming';
import { computeSafeArea } from '../overlays/layout/SafeArea';

describe('FPS-independent cutawayTiming & multi-aspect SafeArea', () => {
  it('scales cutaway route progress identically across 30fps and 60fps for the same timestamp', () => {
    const t30 = computeCutawayTiming(30, 30, 75); // 1.0s into a 2.5s cutaway at 30fps
    const t60 = computeCutawayTiming(60, 60, 150); // 1.0s into a 2.5s cutaway at 60fps

    expect(t30.primaryRouteProgress).toBeCloseTo(t60.primaryRouteProgress, 2);
    expect(t30.secondaryRouteProgress).toBeCloseTo(t60.secondaryRouteProgress, 2);
    expect(t30.exitOpacity).toBe(1);
    expect(t60.exitOpacity).toBe(1);
  });

  it('fades exitOpacity cleanly toward 0 at the end of a cutaway', () => {
    const start = computeCutawayTiming(0, 30, 75);
    const end = computeCutawayTiming(75, 30, 75);
    expect(start.exitOpacity).toBe(1);
    expect(end.exitOpacity).toBe(0);
    expect(start.primaryRouteProgress).toBe(0);
    expect(end.primaryRouteProgress).toBe(1);
  });

  it('computes safe-area presets accurately for 9:16 portrait, 16:9 landscape, and 1:1 square', () => {
    const portrait = computeSafeArea(1080, 1920);
    expect(portrait.orientation).toBe('portrait');
    expect(portrait.subtitleBottom).toBe(500);
    expect(portrait.subtitleFontSize).toBe(54);
    expect(portrait.subtitleRight).toBe(132);
    expect(portrait.hudTop).toBe(240);
    expect(portrait.hudSide).toBe(48);

    const landscape = computeSafeArea(1920, 1080);
    expect(landscape.orientation).toBe('landscape');
    expect(landscape.subtitleLeft).toBe(landscape.subtitleRight);
    expect(landscape.subtitleBottom).toBeLessThan(portrait.subtitleBottom);

    const square = computeSafeArea(1080, 1080);
    expect(square.orientation).toBe('square');

    // 4K vertical scales linearly by 2x
    const vertical4k = computeSafeArea(2160, 3840);
    expect(vertical4k.scale).toBe(2);
    expect(vertical4k.subtitleBottom).toBe(1000);
  });
});

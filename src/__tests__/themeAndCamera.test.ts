import { describe, expect, it } from 'vitest';
import { resolveFacialState } from '../engine/character/FacialDecal';
import { resolveSkinTone, SKIN_TONE_PALETTE } from '../engine/character/skinTones';
import { computeCameraTransform } from '../engine/core/CameraDirector';
import { resolveThemeSpec, THEME_PRESETS } from '../engine/core/themes';
import { computeTransitionCameraImpulse } from '../overlays/transitions/SceneTransition';
import type { SkinToneId } from '../schema/rig';
import type { CameraKeyframe3D } from '../schema/storyboard';
import type { ThemePresetId } from '../schema/theme';

const ALL_THEME_IDS: ThemePresetId[] = [
  'fajr-dawn',
  'daylight-clean',
  'warm-documentary',
  'golden-hour',
  'historical-archive',
  'editorial-pastel',
  'moody-crisis',
];

const ALL_SKIN_TONES: Array<Exclude<SkinToneId, 'custom'>> = [
  'porcelain',
  'fair-cool',
  'fair-warm',
  'light-olive',
  'medium-tan',
  'golden-brown',
  'warm-brown',
  'deep-brown',
  'rich-ebony',
];

describe('v3.0 theme presets, skin tones, facial state, and camera director', () => {
  it('defines all 6 calibrated themes avoiding raw #000000 / #FFFFFF clipping', () => {
    for (const id of ALL_THEME_IDS) {
      const theme = THEME_PRESETS[id];
      expect(theme.id).toBe(id);
      expect(theme.fogDensity).toBeGreaterThan(0);
      expect(theme.keyColor.toUpperCase()).not.toBe('#FFFFFF');
      expect(theme.bgColor.toUpperCase()).not.toBe('#000000');
      expect(theme.finishing.vignetteOpacity).toBeGreaterThan(0);
      expect(theme.finishing.vignetteOpacity).toBeLessThanOrEqual(0.5);
    }

    // Legacy LightingPresetId fallback preserves backward compatibility; bare default uses fajr-dawn
    expect(resolveThemeSpec().id).toBe('fajr-dawn');
    expect(resolveThemeSpec(undefined, 'desert-daylight').id).toBe('warm-documentary');
    expect(resolveThemeSpec(undefined, 'night-moonlight').id).toBe('moody-crisis');
    expect(resolveThemeSpec('editorial-pastel', 'night-moonlight').id).toBe('editorial-pastel');
  });

  it('calibrates all 9 curated skin tones with highlight clamping on fair skin and warm shadows on deep skin', () => {
    for (const toneId of ALL_SKIN_TONES) {
      const spec = SKIN_TONE_PALETTE[toneId];
      expect(spec.id).toBe(toneId);
      expect(spec.baseHex).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(spec.shadowTint).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(spec.highlightClamp).toBeLessThanOrEqual(0.96);
    }

    // Fair tones clamp highlight more aggressively to avoid washed-out white faces
    expect(SKIN_TONE_PALETTE.porcelain.highlightClamp).toBeLessThan(
      SKIN_TONE_PALETTE['deep-brown'].highlightClamp
    );

    // Custom hex override resolves cleanly
    const custom = resolveSkinTone('custom', '#A87452');
    expect(custom.baseHex).toBe('#A87452');
  });

  it('resolves deterministic facial state (eyelids, 2-segment brows, saccades, and talking mouth)', () => {
    const spec = {
      eyebrowColor: '#221814',
      eyeColor: '#1E1A17',
      expression: 'concerned' as const,
      blinkEnabled: true,
      eyeSaccadeEnabled: true,
      speaking: true,
    };

    const s1 = resolveFacialState(spec, 1.25, 0.2);
    const s2 = resolveFacialState(spec, 1.25, 0.2);
    expect(s1).toEqual(s2);
    expect(s1.innerBrowLift).toBeGreaterThan(s1.outerBrowLift); // Concerned inner brow lift
    expect(Math.abs(s1.gazeX)).toBeLessThanOrEqual(0.35);
    expect(s1.mouthOpen).toBeGreaterThanOrEqual(0);
    expect(s1.mouthOpen).toBeLessThanOrEqual(1);
    expect(s1.mouthWidth).toBeGreaterThan(8);
  });

  it('pulls camera back automatically on 9:16 portrait when autoAspectCompensate is enabled', () => {
    const baseKeyframe: CameraKeyframe3D = {
      shotType: 'medium',
      startPosition: [0, 1.7, 4.0],
      endPosition: [0, 1.7, 4.0],
      startLookAt: [0, 1.3, 0],
      endLookAt: [0, 1.3, 0],
      autoAspectCompensate: true,
    };

    const landscape = computeCameraTransform(baseKeyframe, 0.5, 1.0, 16 / 9);
    const portrait = computeCameraTransform(baseKeyframe, 0.5, 1.0, 9 / 16);

    expect(portrait.position[2]).toBeGreaterThan(landscape.position[2] * 1.25);
  });

  it('scales camera distance cleanly by shotScale and guards against character occlusion', () => {
    const keyframe: CameraKeyframe3D = {
      shotType: 'medium',
      startPosition: [0, 1.5, 3.0],
      endPosition: [0, 1.5, 3.0],
      startLookAt: [0, 1.3, 0],
      endLookAt: [0, 1.3, 0],
    };

    const establishing = computeCameraTransform(
      { ...keyframe, shotScale: 'establishing' },
      0,
      0,
      16 / 9
    );
    const closeup = computeCameraTransform({ ...keyframe, shotScale: 'closeup' }, 0, 0, 16 / 9);
    expect(establishing.position[2]).toBeGreaterThan(closeup.position[2] * 1.8);

    // Occlusion guard pushes camera out of a character capsule placed right on the camera position
    const guarded = computeCameraTransform(
      { ...keyframe, occlusionGuard: true },
      0,
      0,
      16 / 9,
      { characterPositions: [[0, 0, 2.8]] }
    );
    const distFromChar = Math.hypot(guarded.position[0] - 0, guarded.position[2] - 2.8);
    expect(distFromChar).toBeGreaterThanOrEqual(0.8);
  });

  it('computes non-zero deterministic camera impulse at whip-pan and zoom-match boundaries', () => {
    const boundaries = [
      { startFrame: 0, durationInFrames: 90, transitionToNext: 'whip-pan' as const },
      { startFrame: 90, durationInFrames: 90, transitionToNext: 'zoom-match' as const },
      { startFrame: 180, durationInFrames: 60, transitionToNext: 'hard-cut' as const },
    ];

    const atWhip = computeTransitionCameraImpulse(boundaries, 89, 30);
    expect(Math.abs(atWhip.whipOffsetX ?? 0)).toBeGreaterThan(0.2);

    const atZoom = computeTransitionCameraImpulse(boundaries, 180, 30);
    expect(atZoom.zoomFovDelta ?? 0).toBeLessThan(-2);

    const midScene = computeTransitionCameraImpulse(boundaries, 45, 30);
    expect(midScene.whipOffsetX).toBe(0);
    expect(midScene.zoomFovDelta).toBe(0);
  });
});

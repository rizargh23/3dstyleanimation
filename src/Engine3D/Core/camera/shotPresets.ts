import type { ShotPreset } from '../contracts/lighting';
import type { RenderPipelineConfig } from '../contracts/renderPipeline';
import { SENSOR_FORMATS } from './lensOptics';

/**
 * 10 canonical cinema shot presets coupling focal length, sensor format, aperture,
 * framing rule, safe headroom, and camera movement to emotional storytelling intent.
 */
export const CORE_SHOT_PRESETS: Readonly<Record<string, ShotPreset>> = Object.freeze({
  'establishing-awe': {
    id: 'establishing-awe',
    emotionIntent: 'awe',
    shotScale: 'establishing',
    lens: { focalLengthMm: 24, sensorFormat: 'full-frame', fStop: 8, focusMode: 'manual', focusDistanceM: 18 },
    framingRule: 'rule-of-thirds',
    minHeadroomPct: { portrait916: 18, landscape169: 14 },
    cameraMove: 'crane',
    handheldIntensity: 0,
    transitionBlendSec: 0.6,
  },
  'wide-isolation': {
    id: 'wide-isolation',
    emotionIntent: 'isolation',
    shotScale: 'wide',
    lens: { focalLengthMm: 28, sensorFormat: 'full-frame', fStop: 5.6, focusMode: 'manual', focusDistanceM: 12 },
    framingRule: 'golden-ratio',
    minHeadroomPct: { portrait916: 16, landscape169: 12 },
    cameraMove: 'pull-back',
    handheldIntensity: 0,
    transitionBlendSec: 0.5,
  },
  'medium-wide-observation': {
    id: 'medium-wide-observation',
    emotionIntent: 'observation',
    shotScale: 'medium-wide',
    lens: { focalLengthMm: 35, sensorFormat: 'full-frame', fStop: 4, focusMode: 'target', focusDistanceM: 6.5 },
    framingRule: 'rule-of-thirds',
    minHeadroomPct: { portrait916: 14, landscape169: 10 },
    cameraMove: 'locked',
    handheldIntensity: 0.05,
  },
  'medium-narrative': {
    id: 'medium-narrative',
    emotionIntent: 'observation',
    shotScale: 'medium',
    lens: { focalLengthMm: 50, sensorFormat: 'full-frame', fStop: 3.5, focusMode: 'target', focusDistanceM: 4.5 },
    framingRule: 'rule-of-thirds',
    minHeadroomPct: { portrait916: 12, landscape169: 9 },
    cameraMove: 'push-in',
    handheldIntensity: 0.08,
  },
  'ots-dialogue': {
    id: 'ots-dialogue',
    emotionIntent: 'intimacy',
    shotScale: 'ots',
    lens: { focalLengthMm: 50, sensorFormat: 'full-frame', fStop: 2.8, focusMode: 'rack', focusDistanceM: 3.2 },
    framingRule: 'ots-stack',
    minHeadroomPct: { portrait916: 11, landscape169: 8 },
    cameraMove: 'locked',
    handheldIntensity: 0.06,
    dofOverride: { enabled: true, focalLengthMm: 50, fStop: 2.8 },
  },
  'closeup-intimacy': {
    id: 'closeup-intimacy',
    emotionIntent: 'intimacy',
    shotScale: 'closeup',
    lens: { focalLengthMm: 85, sensorFormat: 'full-frame', fStop: 2.0, focusMode: 'target', focusDistanceM: 2.1 },
    framingRule: 'center-vertical',
    minHeadroomPct: { portrait916: 10, landscape169: 7 },
    cameraMove: 'push-in',
    handheldIntensity: 0.04,
    dofOverride: { enabled: true, focalLengthMm: 85, fStop: 2.0 },
  },
  'extreme-closeup-tension': {
    id: 'extreme-closeup-tension',
    emotionIntent: 'tension',
    shotScale: 'extreme-closeup',
    lens: { focalLengthMm: 105, sensorFormat: 'full-frame', fStop: 2.4, focusMode: 'target', focusDistanceM: 1.4 },
    framingRule: 'symmetrical',
    minHeadroomPct: { portrait916: 8, landscape169: 6 },
    cameraMove: 'locked',
    handheldIntensity: 0.08,
    dofOverride: { enabled: true, focalLengthMm: 105, fStop: 2.4 },
  },
  'low-angle-heroic': {
    id: 'low-angle-heroic',
    emotionIntent: 'heroic',
    shotScale: 'medium-wide',
    lens: { focalLengthMm: 32, sensorFormat: 'full-frame', fStop: 4, focusMode: 'target', focusDistanceM: 5.0 },
    framingRule: 'center-vertical',
    minHeadroomPct: { portrait916: 14, landscape169: 11 },
    cameraMove: 'arc',
    handheldIntensity: 0,
  },
  'handheld-urgency': {
    id: 'handheld-urgency',
    emotionIntent: 'urgency',
    shotScale: 'medium',
    lens: { focalLengthMm: 35, sensorFormat: 'full-frame', fStop: 2.8, focusMode: 'target', focusDistanceM: 3.8 },
    framingRule: 'rule-of-thirds',
    minHeadroomPct: { portrait916: 12, landscape169: 9 },
    cameraMove: 'handheld',
    handheldIntensity: 0.65,
    dutchRollDeg: 2.5,
  },
  'anamorphic-epic': {
    id: 'anamorphic-epic',
    emotionIntent: 'awe',
    shotScale: 'wide',
    lens: { focalLengthMm: 40, sensorFormat: 'anamorphic-2x', fStop: 2.8, focusMode: 'manual', focusDistanceM: 10.0 },
    framingRule: 'golden-ratio',
    minHeadroomPct: { portrait916: 16, landscape169: 12 },
    cameraMove: 'arc',
    handheldIntensity: 0.02,
    dofOverride: { enabled: true, focalLengthMm: 40, fStop: 2.8 },
  },
});

export function resolveShotPreset(id = 'medium-narrative'): ShotPreset {
  return CORE_SHOT_PRESETS[id] ?? CORE_SHOT_PRESETS['medium-narrative'];
}

/**
 * Resolves effective DoF pipeline settings with precedence:
 * `override ?? preset.dofOverride ?? baseDof` (always keeping sensor width synced to `preset.lens`).
 */
export function resolveEffectiveDofConfig(
  baseDof: RenderPipelineConfig['dof'],
  preset?: ShotPreset,
  override?: Partial<RenderPipelineConfig['dof']>
): RenderPipelineConfig['dof'] {
  const sensorW = preset
    ? SENSOR_FORMATS[preset.lens.sensorFormat].widthMm
    : baseDof.sensorWidthMm;
  const fromPreset: Partial<RenderPipelineConfig['dof']> = preset
    ? {
        focalLengthMm: preset.lens.focalLengthMm,
        fStop: preset.lens.fStop,
        sensorWidthMm: sensorW,
        focusDistance: preset.lens.focusDistanceM ?? baseDof.focusDistance,
        ...preset.dofOverride,
      }
    : {};
  return {
    ...baseDof,
    ...fromPreset,
    ...override,
  };
}

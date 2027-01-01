import type { ShotPreset } from '../contracts/lighting';
import type { RenderPipelineConfig } from '../contracts/renderPipeline';

export interface SensorFormatSpec {
  widthMm: number;
  heightMm: number;
  anamorphicSqueeze: number;
}

/**
 * Physical cinema sensor gate dimensions for exact vertical FOV & thin-lens CoC calculation.
 */
export const SENSOR_FORMATS: Readonly<Record<ShotPreset['lens']['sensorFormat'], SensorFormatSpec>> =
  Object.freeze({
    'full-frame': { widthMm: 36.0, heightMm: 24.0, anamorphicSqueeze: 1.0 },
    super35: { widthMm: 24.89, heightMm: 18.66, anamorphicSqueeze: 1.0 },
    'aps-c': { widthMm: 23.6, heightMm: 15.6, anamorphicSqueeze: 1.0 },
    'anamorphic-2x': { widthMm: 36.0, heightMm: 24.0, anamorphicSqueeze: 2.0 },
  });

/**
 * Exact optical vertical FOV in degrees for a cinema focal length and sensor gate.
 * Named distinctly from legacy `focalLengthMmToFov` to avoid barrel export collisions.
 * `50 mm` on `'full-frame'` yields `26.9915°` (exact `26.99° ± 0.05°`).
 */
export function computeSensorFovDeg(
  focalLengthMm: number,
  sensorFormat: ShotPreset['lens']['sensorFormat'] = 'full-frame'
): number {
  const sensor = SENSOR_FORMATS[sensorFormat] ?? SENSOR_FORMATS['full-frame'];
  const safeFocal = Math.max(4, focalLengthMm);
  const fovDeg = 2 * Math.atan(sensor.heightMm / (2 * safeFocal)) * (180 / Math.PI);
  return Math.max(4, Math.min(135, fovDeg));
}

/**
 * Exact signed thin-lens Circle of Confusion (CoC) radius in pixels.
 * - Negative values indicate foreground blur (`depthM < focusDistance`).
 * - Exact `0` at `depthM === focusDistance`.
 * - Positive values indicate background blur (`depthM > focusDistance`).
 */
export function computeThinLensSignedCoCPx(
  depthM: number,
  dof: RenderPipelineConfig['dof'],
  viewportWidthPx: number
): number {
  if (!dof.enabled || dof.maxBokehPx <= 0 || viewportWidthPx <= 0) {
    return 0;
  }

  const f = Math.max(0.004, dof.focalLengthMm * 0.001);
  const nStop = Math.max(0.7, dof.fStop);
  const s1 = Math.max(f + 0.02, dof.focusDistance);
  const z = Math.max(0.05, depthM);
  const sensorW = Math.max(0.008, dof.sensorWidthMm * 0.001);

  const cocSensorM = ((f * f) / (nStop * (s1 - f))) * ((z - s1) / z);
  const rawPx = 0.5 * viewportWidthPx * (cocSensorM / sensorW);

  return Math.max(-dof.maxBokehPx, Math.min(dof.maxBokehPx, rawPx));
}

/**
 * Unsigned thin-lens CoC bokeh radius in pixels (`|signedCoCPx|`).
 */
export function computeThinLensCoCPx(
  depthM: number,
  dof: RenderPipelineConfig['dof'],
  viewportWidthPx: number
): number {
  return Math.abs(computeThinLensSignedCoCPx(depthM, dof, viewportWidthPx));
}

/**
 * Smooth C1 cubic Hermite rack-focus pull between `startFocusM` and `endFocusM`.
 * Velocity is exactly zero at both endpoints (`3u² - 2u³`).
 */
export function evaluateHermiteRackFocus(
  startFocusM: number,
  endFocusM: number,
  timeSec: number,
  pullStartSec: number,
  pullDurationSec: number
): number {
  if (pullDurationSec <= 1e-6) {
    return timeSec < pullStartSec ? startFocusM : endFocusM;
  }
  const u = Math.max(0, Math.min(1, (timeSec - pullStartSec) / pullDurationSec));
  const h = u * u * (3 - 2 * u);
  return startFocusM + (endFocusM - startFocusM) * h;
}

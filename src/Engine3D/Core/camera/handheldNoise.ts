import { hashString, noise1D } from '../../../engine/core/prng';

export interface HandheldNoiseOptions {
  seed?: string | number;
  intensity?: number;
  focalLengthMm?: number;
  dutchRollDeg?: number;
}

export interface HandheldNoiseSample {
  positionOffset: [number, number, number];
  pitchRad: number;
  yawRad: number;
  rollRad: number;
}

/**
 * Deterministic 3-band `1/f` pink-noise handheld camera operator drift:
 * - Band 1 (`0.24 Hz`, weight `1.00`): slow operator breathing
 * - Band 2 (`0.88 Hz`, weight `0.38`): torso/hip sway
 * - Band 3 (`3.20 Hz`, weight `0.11`): fine wrist micro-tremor
 *
 * Angular & translational shake scales by `min(1.6, 35 / focalLengthMm)` so long lenses
 * respond calmly like stabilized cinema fluid heads. Returns exact zeros when `intensity === 0`.
 */
export function evaluateHandheldNoise(
  timeSec: number,
  options: HandheldNoiseOptions = {}
): HandheldNoiseSample {
  const intensity = Math.max(0, options.intensity ?? 0);
  const dutchRollRad = ((options.dutchRollDeg ?? 0) * Math.PI) / 180;

  if (intensity <= 0) {
    return {
      positionOffset: [0, 0, 0],
      pitchRad: 0,
      yawRad: 0,
      rollRad: dutchRollRad,
    };
  }

  const baseSeed =
    typeof options.seed === 'number'
      ? options.seed
      : hashString(`handheld:${options.seed ?? 'cam'}`);
  const focalMm = Math.max(14, options.focalLengthMm ?? 35);
  const lensScale = Math.min(1.6, 35 / focalMm);
  const amp = intensity * lensScale;

  const sampleAxis = (axisOffset: number): number => {
    const s1 = baseSeed + axisOffset * 97;
    const s2 = baseSeed + axisOffset * 193 + 17;
    const s3 = baseSeed + axisOffset * 389 + 41;
    const breath = noise1D(timeSec * 0.24, s1) * 2 - 1;
    const sway = noise1D(timeSec * 0.88, s2) * 2 - 1;
    const tremor = noise1D(timeSec * 3.2, s3) * 2 - 1;
    return (breath * 1.0 + sway * 0.38 + tremor * 0.11) / 1.49;
  };

  const dx = sampleAxis(1) * 0.045 * amp;
  const dy = sampleAxis(2) * 0.036 * amp;
  const dz = sampleAxis(3) * 0.018 * amp;

  const pitchRad = sampleAxis(4) * 0.018 * amp;
  const yawRad = sampleAxis(5) * 0.022 * amp;
  const rollRad = dutchRollRad + sampleAxis(6) * 0.015 * amp;

  return {
    positionOffset: [dx, dy, dz],
    pitchRad,
    yawRad,
    rollRad,
  };
}

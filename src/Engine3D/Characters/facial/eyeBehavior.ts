import { createRng, hashString } from '../../../engine/core/prng';

export type BlinkContextMode = 'primary-gaze' | 'reading' | 'conversation' | 'alert' | 'exhausted';

interface BlinkBand {
  minIntervalSec: number;
  maxIntervalSec: number;
  closeDurSec: number;
  openDurSec: number;
  doubleBlinkProb: number;
}

/**
 * Physiological blink parameters grounded in Doughty (Optometry & Vision Science, 2001):
 * - reading: 1.4–14.4 / min
 * - primary-gaze: 8–21 / min
 * - conversation: 10.5–32.5 / min
 * Asymmetric close (~85–110 ms) vs slower elastic open (~200–255 ms).
 */
const BLINK_MODES: Readonly<Record<BlinkContextMode, BlinkBand>> = Object.freeze({
  reading: { minIntervalSec: 4.5, maxIntervalSec: 11.0, closeDurSec: 0.095, openDurSec: 0.21, doubleBlinkProb: 0.06 },
  'primary-gaze': { minIntervalSec: 3.0, maxIntervalSec: 6.2, closeDurSec: 0.09, openDurSec: 0.22, doubleBlinkProb: 0.12 },
  conversation: { minIntervalSec: 1.9, maxIntervalSec: 4.6, closeDurSec: 0.088, openDurSec: 0.21, doubleBlinkProb: 0.18 },
  alert: { minIntervalSec: 4.8, maxIntervalSec: 8.5, closeDurSec: 0.08, openDurSec: 0.19, doubleBlinkProb: 0.05 },
  exhausted: { minIntervalSec: 2.2, maxIntervalSec: 4.2, closeDurSec: 0.14, openDurSec: 0.34, doubleBlinkProb: 0.22 },
});

interface BlinkEvent {
  startSec: number;
  closeDurSec: number;
  openDurSec: number;
}

export function buildDeterministicBlinkSchedule(
  seed: string,
  durationSec: number,
  mode: BlinkContextMode = 'primary-gaze'
): BlinkEvent[] {
  const band = BLINK_MODES[mode];
  const rng = createRng(hashString(`blink:${seed}:${mode}`));
  const events: BlinkEvent[] = [];
  let t = 0.4 + rng() * (band.minIntervalSec * 0.6);

  while (t < durationSec) {
    events.push({ startSec: t, closeDurSec: band.closeDurSec, openDurSec: band.openDurSec });
    if (rng() < band.doubleBlinkProb && t + 0.38 < durationSec) {
      events.push({
        startSec: t + band.closeDurSec + band.openDurSec + 0.06,
        closeDurSec: band.closeDurSec,
        openDurSec: band.openDurSec,
      });
      t += 0.45;
    }
    const u = rng();
    const interval = band.minIntervalSec + u * (band.maxIntervalSec - band.minIntervalSec);
    t += interval;
  }
  return events;
}

/**
 * Pure stateless query returning asymmetric blink closure in `[0..1]` at `timeSec`.
 */
export function evaluateDeterministicBlink(
  seed: string,
  timeSec: number,
  mode: BlinkContextMode = 'primary-gaze'
): number {
  const horizon = Math.max(30, timeSec + 5);
  const schedule = buildDeterministicBlinkSchedule(seed, horizon, mode);
  for (const ev of schedule) {
    const end = ev.startSec + ev.closeDurSec + ev.openDurSec;
    if (timeSec < ev.startSec) break;
    if (timeSec <= end) {
      const dt = timeSec - ev.startSec;
      if (dt < ev.closeDurSec) {
        const u = dt / ev.closeDurSec;
        return u * u * (3 - 2 * u);
      }
      const u = (dt - ev.closeDurSec) / ev.openDurSec;
      return 1 - u * u * (3 - 2 * u);
    }
  }
  return 0;
}

/**
 * Bahill, Clark & Stark (1975) main-sequence saccade duration (seconds) for amplitude in degrees.
 */
export function computeMainSequenceSaccadeSec(amplitudeDeg: number): number {
  const ms = 20 + 2.2 * Math.max(0, Math.abs(amplitudeDeg));
  return ms / 1000;
}

export interface GazeState {
  eyeYawRad: number;
  eyePitchRad: number;
  isSaccading: boolean;
}

/**
 * Deterministic discrete fixation + ballistic main-sequence saccade generator (`R-FAC-09`).
 * Replaces continuous sine-wave eye drift; includes subtle VOR stabilization against head turn.
 */
export function evaluateDeterministicGaze(
  seed: string,
  timeSec: number,
  baseYawRad = 0,
  basePitchRad = 0,
  headYawVelRad = 0
): GazeState {
  const rng = createRng(hashString(`gaze:${seed}`));
  // Build deterministic fixations up to timeSec + 2s
  const horizon = Math.max(12, timeSec + 2);
  let t = 0;
  let prevYaw = baseYawRad;
  let prevPitch = basePitchRad;

  while (t < horizon) {
    const holdDur = 0.75 + rng() * 1.45;
    const micro = rng() < 0.35;
    const ampYaw = micro ? (rng() - 0.5) * 0.028 : (rng() - 0.5) * 0.14;
    const ampPitch = micro ? (rng() - 0.5) * 0.02 : (rng() - 0.5) * 0.09;
    const nextYaw = baseYawRad + ampYaw;
    const nextPitch = basePitchRad + ampPitch;

    const ampDeg = Math.hypot(nextYaw - prevYaw, nextPitch - prevPitch) * (180 / Math.PI);
    const saccDur = computeMainSequenceSaccadeSec(ampDeg);
    const saccEnd = t + saccDur;

    if (timeSec <= saccEnd) {
      const u = Math.max(0, Math.min(1, (timeSec - t) / Math.max(0.01, saccDur)));
      const e = u * u * (3 - 2 * u);
      const vor = -headYawVelRad * 0.06;
      return {
        eyeYawRad: prevYaw + (nextYaw - prevYaw) * e + vor,
        eyePitchRad: prevPitch + (nextPitch - prevPitch) * e,
        isSaccading: true,
      };
    }

    if (timeSec <= t + holdDur) {
      const vor = -headYawVelRad * 0.06;
      return {
        eyeYawRad: nextYaw + vor,
        eyePitchRad: nextPitch,
        isSaccading: false,
      };
    }

    t += holdDur;
    prevYaw = nextYaw;
    prevPitch = nextPitch;
  }

  return { eyeYawRad: baseYawRad, eyePitchRad: basePitchRad, isSaccading: false };
}

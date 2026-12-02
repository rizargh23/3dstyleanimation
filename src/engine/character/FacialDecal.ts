import * as THREE from 'three';
import type { FacialExpression, FacialSpec, MouthShape } from '../../schema/rig';
import { clamp, lerp } from '../core/prng';
import { HEAD_FACE_PRESET, RIG_CADENCE, RIG_DIMENSIONS } from './rigConfig';
import type { SkinToneSpec } from './skinTones';

export interface ResolvedFaceState {
  upperEyelid: number; // 0 (open) .. 1 (closed)
  lowerEyelid: number; // 0 .. 1 (squint / smile / focused)
  innerBrowLift: number; // -1 .. 1
  outerBrowLift: number; // -1 .. 1
  gazeX: number; // -1 .. 1 (left/right pupil saccade)
  gazeY: number; // -1 .. 1 (down/up pupil saccade)
  mouthWidth: number;
  mouthHeight: number;
  mouthCurve: number; // -1 (frown) .. 0 (flat) .. 1 (smile)
  mouthOpen: number; // 0 (closed line) .. 1 (open vocal shape)
}

interface MouthMetrics {
  width: number;
  height: number;
  curve: number;
  open: number;
}

const MOUTH_SHAPES: Record<MouthShape, MouthMetrics> = {
  neutral: { width: 26, height: 2.5, curve: 0, open: 0 },
  tense: { width: 30, height: 2.5, curve: -0.18, open: 0 },
  parted: { width: 20, height: 9.0, curve: -0.1, open: 0.55 },
  worried: { width: 28, height: 2.5, curve: -0.68, open: 0 },
  'soft-smile': { width: 30, height: 2.5, curve: 0.72, open: 0 },
  'talk-a': { width: 25, height: 16.5, curve: 0.05, open: 1.0 },
  'talk-o': { width: 17, height: 16.0, curve: 0, open: 0.95 },
  'talk-e': { width: 30, height: 10.5, curve: 0.25, open: 0.72 },
};

function defaultMouthForExpression(expr: FacialExpression): MouthShape {
  switch (expr) {
    case 'calm':
    case 'relieved':
    case 'warm-smile':
      return 'soft-smile';
    case 'concerned':
    case 'somber':
      return 'worried';
    case 'stern':
    case 'determined':
      return 'tense';
    case 'surprised':
      return 'parted';
    default:
      return 'neutral';
  }
}

/**
 * Pure deterministic facial state resolver supporting:
 * - Smooth natural blink envelope (upperEyelid 0 -> 1 -> 0 over 0.16s)
 * - Separate upper & lower eyelids (squint on warm-smile/focused, weary on somber)
 * - 2-segment eyebrows (inner & outer brow lift)
 * - Eye saccades leading head turns (`eyeLeadYaw` / `eyeLeadPitch`)
 * - Smooth 3–4 frame interpolated talking mouth shapes (`talk-a`, `talk-o`, `talk-e`)
 */
export function resolveFacialState(
  spec: FacialSpec,
  timeSec: number,
  phaseOffset: number,
  eyeLeadYaw = 0,
  eyeLeadPitch = 0
): ResolvedFaceState {
  const expr: FacialExpression = spec.expression ?? 'serious';

  let upperEyelid = 0.08;
  let lowerEyelid = 0.0;
  let innerBrowLift = 0.0;
  let outerBrowLift = 0.0;

  switch (expr) {
    case 'calm':
      upperEyelid = 0.12;
      innerBrowLift = 0.15;
      outerBrowLift = 0.1;
      break;
    case 'warm-smile':
      upperEyelid = 0.14;
      lowerEyelid = 0.42; // happy cheek squint
      innerBrowLift = 0.22;
      outerBrowLift = 0.18;
      break;
    case 'relieved':
      upperEyelid = 0.28;
      lowerEyelid = 0.24;
      innerBrowLift = 0.25;
      outerBrowLift = -0.05;
      break;
    case 'serious':
      upperEyelid = 0.18;
      innerBrowLift = -0.15;
      outerBrowLift = -0.05;
      break;
    case 'focused':
      upperEyelid = 0.28;
      lowerEyelid = 0.22;
      innerBrowLift = -0.42;
      outerBrowLift = -0.1;
      break;
    case 'stern':
      upperEyelid = 0.34;
      lowerEyelid = 0.16;
      innerBrowLift = -0.78;
      outerBrowLift = 0.2;
      break;
    case 'determined':
      upperEyelid = 0.26;
      lowerEyelid = 0.24;
      innerBrowLift = -0.64;
      outerBrowLift = 0.14;
      break;
    case 'concerned':
      upperEyelid = 0.12;
      innerBrowLift = 0.55;
      outerBrowLift = -0.45;
      break;
    case 'somber':
      upperEyelid = 0.42;
      innerBrowLift = 0.32;
      outerBrowLift = -0.5;
      break;
    case 'surprised':
      upperEyelid = 0.0;
      lowerEyelid = 0.0;
      innerBrowLift = 0.85;
      outerBrowLift = 0.78;
      break;
  }

  if (spec.upperEyelid !== undefined) upperEyelid = clamp(spec.upperEyelid, 0, 1);
  if (spec.lowerEyelid !== undefined) lowerEyelid = clamp(spec.lowerEyelid, 0, 1);
  if (spec.innerBrowLift !== undefined) innerBrowLift = clamp(spec.innerBrowLift, -1, 1);
  if (spec.outerBrowLift !== undefined) outerBrowLift = clamp(spec.outerBrowLift, -1, 1);

  // Smooth bell-shaped deterministic blink (0 -> 1 -> 0 over ~5 frames at 30fps)
  if (spec.blinkEnabled ?? true) {
    const cycle = (timeSec + phaseOffset * 0.73) % RIG_CADENCE.blinkCycleSec;
    const blinkStart = RIG_CADENCE.blinkCycleSec - RIG_CADENCE.blinkDurationSec;
    if (cycle >= blinkStart) {
      const u = (cycle - blinkStart) / RIG_CADENCE.blinkDurationSec;
      const blinkAmt = Math.sin(u * Math.PI);
      upperEyelid = Math.max(upperEyelid, blinkAmt);
    }
  }

  // Eye saccades: pupil leads head turn + subtle conversational micro-glances
  let gazeX = 0;
  let gazeY = 0;
  if (spec.eyeSaccadeEnabled ?? true) {
    const microSaccade = Math.sin((timeSec + phaseOffset) * 1.45) * 0.16;
    gazeX = clamp(eyeLeadYaw * 1.4 + microSaccade, -0.85, 0.85);
    gazeY = clamp(-eyeLeadPitch * 1.1, -0.55, 0.55);
  }

  // Smooth mouth morphing (3–4 frame blended vocal shapes when speaking)
  const baseMouthKey = spec.mouthShape ?? defaultMouthForExpression(expr);
  let m = MOUTH_SHAPES[baseMouthKey];

  if (spec.speaking) {
    const talkCycle = (timeSec + phaseOffset) * 5.2;
    const seq: MouthShape[] = ['parted', 'talk-a', 'talk-e', 'talk-o', 'parted', 'talk-e'];
    const idxFloat = ((talkCycle % seq.length) + seq.length) % seq.length;
    const i0 = Math.floor(idxFloat);
    const i1 = (i0 + 1) % seq.length;
    const frac = idxFloat - i0;
    const smoothFrac = frac * frac * (3 - 2 * frac);
    const m0 = MOUTH_SHAPES[seq[i0]];
    const m1 = MOUTH_SHAPES[seq[i1]];
    m = {
      width: lerp(m0.width, m1.width, smoothFrac),
      height: lerp(m0.height, m1.height, smoothFrac),
      curve: lerp(m0.curve, m1.curve, smoothFrac),
      open: lerp(m0.open, m1.open, smoothFrac),
    };
  }

  return {
    upperEyelid,
    lowerEyelid,
    innerBrowLift,
    outerBrowLift,
    gazeX,
    gazeY,
    mouthWidth: m.width,
    mouthHeight: m.height,
    mouthCurve: m.curve,
    mouthOpen: m.open,
  };
}

/**
 * Per-character reusable 512x512 CanvasTexture pool (bounded by active characters — zero VRAM bloat!).
 */
interface ReusableFaceCanvas {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  texture: THREE.CanvasTexture;
  lastKey: string;
}

const characterFacePool = new Map<string, ReusableFaceCanvas>();
let cachedFacialPlaneGeo: THREE.PlaneGeometry | null = null;

export function getSharedFacialPlaneGeometry(): THREE.PlaneGeometry {
  if (!cachedFacialPlaneGeo) {
    cachedFacialPlaneGeo = new THREE.PlaneGeometry(
      RIG_DIMENSIONS.facialDecalPlaneSize[0],
      RIG_DIMENSIONS.facialDecalPlaneSize[1]
    );
  }
  return cachedFacialPlaneGeo;
}

export function disposeFacialDecalPool(): void {
  for (const entry of characterFacePool.values()) {
    entry.texture.dispose();
  }
  characterFacePool.clear();
  if (cachedFacialPlaneGeo) {
    cachedFacialPlaneGeo.dispose();
    cachedFacialPlaneGeo = null;
  }
}

/**
 * Renders the high-DPI 512x512 facial decal onto the character's dedicated reusable CanvasTexture.
 * Only redraws when quantized expression/blink/mouth/gaze state changes.
 * STRICTLY never invoked when headMode === 'faceless'.
 */
export function getCharacterFacialTexture(
  poolKey: string,
  spec: FacialSpec,
  skin: SkinToneSpec,
  state: ResolvedFaceState
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;

  const q = (v: number) => Math.round(v * 20);
  const stateKey = [
    skin.baseHex,
    spec.eyeColor,
    spec.eyebrowColor,
    spec.mustache ?? 'none',
    spec.beardColor ?? '',
    spec.glasses ?? 'none',
    spec.ageLines ? '1' : '0',
    q(state.upperEyelid),
    q(state.lowerEyelid),
    q(state.innerBrowLift),
    q(state.outerBrowLift),
    q(state.gazeX),
    q(state.gazeY),
    q(state.mouthWidth),
    q(state.mouthHeight),
    q(state.mouthCurve),
    q(state.mouthOpen),
  ].join('|');

  let entry = characterFacePool.get(poolKey);
  if (!entry) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    entry = { canvas, ctx, texture, lastKey: '' };
    characterFacePool.set(poolKey, entry);
  }

  if (entry.lastKey === stateKey) {
    return entry.texture;
  }

  const { ctx } = entry;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, 512, 512);
  ctx.scale(2, 2);

  const layout = HEAD_FACE_PRESET.facialLayout;
  const eyeColor = spec.eyeColor || '#1C1714';
  const browColor = spec.eyebrowColor || '#241B16';
  const leftEyeX = layout.leftEyeX;
  const rightEyeX = layout.rightEyeX;
  const eyeY = layout.eyeY;

  // Subtle under-brow socket depth calibrated to skin tone
  ctx.fillStyle = skin.eyeSocketShade;
  ctx.beginPath();
  ctx.ellipse(leftEyeX, eyeY + 1, layout.socketRx, layout.socketRy, 0, 0, Math.PI * 2);
  ctx.ellipse(rightEyeX, eyeY + 1, layout.socketRx, layout.socketRy, 0, 0, Math.PI * 2);
  ctx.fill();

  // --- 1. EYES WITH SEPARATE UPPER/LOWER EYELIDS & SACCADE PUPILS ---
  const drawEye = (cx: number, isLeft: boolean) => {
    const rx = layout.eyeRx;
    const ry = layout.eyeRy;

    if (state.upperEyelid > 0.86) {
      // Closed blink arc
      ctx.strokeStyle = eyeColor;
      ctx.lineWidth = 6.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - rx - 2, eyeY + 3);
      ctx.quadraticCurveTo(cx, eyeY + 11, cx + rx + 2, eyeY + 3);
      ctx.stroke();
      return;
    }

    ctx.save();
    // Clip visible eye opening between upperEyelid & lowerEyelid
    const topClipY = eyeY - ry + state.upperEyelid * (ry * 1.65);
    const botClipY = eyeY + ry - state.lowerEyelid * (ry * 0.92);
    ctx.beginPath();
    ctx.rect(cx - rx - 5, topClipY, (rx + 5) * 2, Math.max(2.5, botClipY - topClipY));
    ctx.clip();

    // Crisp sclera (essential for readability on medium-to-dark skin tones)
    ctx.fillStyle = skin.scleraColor;
    ctx.beginPath();
    ctx.ellipse(cx, eyeY, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Iris + pupil shifted by gaze saccade (clamped cleanly inside sclera)
    const px = cx + state.gazeX * layout.gazeTravelX;
    const py = eyeY + state.gazeY * layout.gazeTravelY;
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.ellipse(px, py, layout.irisRx, layout.irisRy, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp documentary catchlight
    ctx.fillStyle = 'rgba(255, 253, 246, 0.92)';
    ctx.beginPath();
    ctx.arc(
      px + layout.catchlightOffsetX,
      py + layout.catchlightOffsetY,
      layout.catchlightRadius,
      0,
      Math.PI * 2
    );
    ctx.fill();
    ctx.restore();

    // Upper eyelid crease line (tilts subtly with inner/outer brow tension)
    const tilt = (state.innerBrowLift - state.outerBrowLift) * 2.8 * (isLeft ? 1 : -1);
    ctx.strokeStyle = eyeColor;
    ctx.lineWidth = 5.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - rx - 2.5, topClipY + 1.5 - tilt * 0.5);
    ctx.quadraticCurveTo(cx, topClipY - 2.5, cx + rx + 2.5, topClipY + 1.5 + tilt * 0.5);
    ctx.stroke();

    // Lower eyelid squint line (warm smile / intense focus)
    if (state.lowerEyelid > 0.16) {
      ctx.strokeStyle = skin.noseLineColor;
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(cx - rx, botClipY);
      ctx.quadraticCurveTo(cx, botClipY - state.lowerEyelid * 5, cx + rx, botClipY);
      ctx.stroke();
    }
  };

  drawEye(leftEyeX, true);
  drawEye(rightEyeX, false);

  // --- 2. TWO-SEGMENT EYEBROWS (Inner + Outer Brow Articulation) ---
  ctx.strokeStyle = browColor;
  ctx.lineWidth =
    state.innerBrowLift < -0.4 ? layout.browFurrowLineWidth : layout.browLineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const baseBrowY = layout.browBaseY;
  const innerY = baseBrowY - state.innerBrowLift * layout.browInnerLiftAmp;
  const outerY = baseBrowY - state.outerBrowLift * layout.browOuterLiftAmp;
  const midY = (innerY + outerY) * 0.5 - 5.5 - Math.max(0, state.innerBrowLift) * 2.5;

  // Left 2-segment brow (outer -> arch mid -> inner)
  ctx.beginPath();
  ctx.moveTo(layout.browLeftOuterX, outerY);
  ctx.lineTo(layout.browLeftMidX, midY);
  ctx.lineTo(layout.browLeftInnerX, innerY);
  // Right 2-segment brow (inner -> arch mid -> outer)
  ctx.moveTo(layout.browRightInnerX, innerY);
  ctx.lineTo(layout.browRightMidX, midY);
  ctx.lineTo(layout.browRightOuterX, outerY);
  ctx.stroke();

  // --- 3. CALIBRATED NOSE BRIDGE ---
  ctx.strokeStyle = skin.noseLineColor;
  ctx.lineWidth = layout.noseLineWidth;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(128, layout.noseTopY);
  ctx.lineTo(layout.noseTipX, layout.noseTipY);
  ctx.lineTo(layout.noseBaseX, layout.noseBaseY);
  ctx.stroke();

  // --- 4. AGE / FURROW LINES ---
  if (spec.ageLines || state.innerBrowLift < -0.45 || state.innerBrowLift > 0.45) {
    ctx.strokeStyle = skin.ageLineColor;
    ctx.lineWidth = 3.2;
    if (spec.ageLines) {
      ctx.beginPath();
      ctx.moveTo(72, layout.foreheadLineTopY);
      ctx.lineTo(184, layout.foreheadLineTopY);
      ctx.moveTo(86, layout.foreheadLineBotY);
      ctx.lineTo(170, layout.foreheadLineBotY);
      ctx.stroke();
    }
    if (state.innerBrowLift < -0.42) {
      ctx.beginPath();
      ctx.moveTo(121, layout.glabellaTopY);
      ctx.lineTo(121, layout.glabellaBotY);
      ctx.moveTo(135, layout.glabellaTopY);
      ctx.lineTo(135, layout.glabellaBotY);
      ctx.stroke();
    }
  }

  // --- 5. SMOOTH-MORPHED MOUTH ---
  const mouthY = layout.mouthY;
  ctx.strokeStyle = skin.lipStrokeColor;
  ctx.fillStyle = skin.lipFillColor;
  ctx.lineWidth = layout.mouthLineWidth;
  ctx.lineCap = 'round';

  if (state.mouthOpen > 0.18) {
    const rw = state.mouthWidth;
    const rh = Math.max(4, state.mouthHeight * state.mouthOpen);
    ctx.beginPath();
    ctx.ellipse(128, mouthY, rw, rh, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    const halfW = state.mouthWidth;
    const ctrlY = mouthY + state.mouthCurve * layout.mouthCurveAmp;
    const endY = mouthY - state.mouthCurve * layout.mouthEndAmp;
    ctx.beginPath();
    ctx.moveTo(128 - halfW, endY);
    ctx.quadraticCurveTo(128, ctrlY, 128 + halfW, endY);
    ctx.stroke();
  }

  // --- 6. MUSTACHE ---
  if (spec.mustache && spec.mustache !== 'none') {
    ctx.fillStyle = spec.beardColor || browColor;
    ctx.beginPath();
    if (spec.mustache === 'full') {
      ctx.moveTo(74, 186);
      ctx.quadraticCurveTo(128, 158, 182, 186);
      ctx.quadraticCurveTo(128, 198, 74, 186);
    } else if (spec.mustache === 'handlebar') {
      ctx.moveTo(64, 183);
      ctx.quadraticCurveTo(96, 166, 128, 174);
      ctx.quadraticCurveTo(160, 166, 192, 183);
      ctx.quadraticCurveTo(162, 194, 128, 186);
      ctx.quadraticCurveTo(94, 194, 64, 183);
    } else {
      ctx.roundRect(100, 172, 56, 13, 5);
    }
    ctx.fill();
  }

  // --- 7. GLASSES ---
  if (spec.glasses && spec.glasses !== 'none') {
    ctx.strokeStyle = '#2B241E';
    ctx.lineWidth = layout.glassesStrokeWidth;
    if (spec.glasses === 'round-wire') {
      const r = layout.glassesRoundRadius;
      ctx.fillStyle = 'rgba(235, 245, 255, 0.14)';
      ctx.beginPath();
      ctx.arc(leftEyeX, eyeY, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rightEyeX, eyeY, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(leftEyeX + r, eyeY - 2);
      ctx.lineTo(rightEyeX - r, eyeY - 2);
      ctx.stroke();
    } else if (spec.glasses === 'rectangular') {
      const hw = layout.glassesRectHalfW;
      const hh = layout.glassesRectHalfH;
      ctx.fillStyle = 'rgba(235, 245, 255, 0.14)';
      ctx.beginPath();
      ctx.roundRect(leftEyeX - hw, eyeY - hh, hw * 2, hh * 2, 8);
      ctx.roundRect(rightEyeX - hw, eyeY - hh, hw * 2, hh * 2, 8);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(leftEyeX + hw, eyeY - 2);
      ctx.lineTo(rightEyeX - hw, eyeY - 2);
      ctx.stroke();
    }
  }

  entry.texture.needsUpdate = true;
  entry.lastKey = stateKey;
  return entry.texture;
}

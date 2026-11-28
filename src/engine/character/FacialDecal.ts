import * as THREE from 'three';
import type { FacialExpression, FacialSpec } from '../../schema/rig';
import { RIG_DIMENSIONS } from './rigConfig';

/**
 * Cached 512x512 High-DPI 2D Facial Decal Textures keyed by fast template string.
 * Supports 8 documentary facial expressions, deterministic blinking, and speaking cadence.
 * STRICTLY never invoked when headMode === 'faceless'.
 */
const facialTextureCache = new Map<string, THREE.CanvasTexture>();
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

export function getFacialDecalTexture(
  spec: FacialSpec,
  isBlinking: boolean,
  mouthState: 0 | 1 | 2
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;

  const expr: FacialExpression = spec.expression ?? 'serious';
  const eyeColor = spec.eyeColor || '#1C1714';
  const browColor = spec.eyebrowColor || '#241B16';
  const mustache = spec.mustache ?? 'none';
  const beardColor = spec.beardColor ?? '';
  const glasses = spec.glasses ?? 'none';
  const ageLines = spec.ageLines ? '1' : '0';

  const key = `v2|${expr}|${eyeColor}|${browColor}|${mustache}|${beardColor}|${glasses}|${ageLines}|${isBlinking ? '1' : '0'}|${mouthState}`;

  const existing = facialTextureCache.get(key);
  if (existing) return existing;

  // High-DPI 512x512 canvas (2x coordinate scale for razor-sharp close-ups on 1080x1920)
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, 512, 512);
  ctx.scale(2, 2);

  // Subtle under-brow documentary shading (gives depth to planar front face)
  ctx.fillStyle = 'rgba(42, 24, 15, 0.10)';
  ctx.beginPath();
  ctx.ellipse(90, 118, 22, 14, 0, 0, Math.PI * 2);
  ctx.ellipse(166, 118, 22, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // --- 1. EYES (with deterministic blink + expression shape) ---
  const leftEyeX = 90;
  const rightEyeX = 166;
  const eyeY = expr === 'surprised' ? 114 : 118;

  if (isBlinking) {
    ctx.strokeStyle = eyeColor;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(leftEyeX - 14, eyeY + 2);
    ctx.quadraticCurveTo(leftEyeX, eyeY + 8, leftEyeX + 14, eyeY + 2);
    ctx.moveTo(rightEyeX - 14, eyeY + 2);
    ctx.quadraticCurveTo(rightEyeX, eyeY + 8, rightEyeX + 14, eyeY + 2);
    ctx.stroke();
  } else {
    const rx = expr === 'surprised' ? 12 : 10;
    const ry =
      expr === 'surprised'
        ? 15
        : expr === 'somber'
          ? 8
          : expr === 'focused' || expr === 'determined'
            ? 9.5
            : 11.5;

    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.ellipse(leftEyeX, eyeY, rx, ry, 0, 0, Math.PI * 2);
    ctx.ellipse(rightEyeX, eyeY, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crisp catchlight
    ctx.fillStyle = 'rgba(255, 252, 242, 0.88)';
    ctx.beginPath();
    ctx.arc(leftEyeX + 3.5, eyeY - 4, 3, 0, Math.PI * 2);
    ctx.arc(rightEyeX + 3.5, eyeY - 4, 3, 0, Math.PI * 2);
    ctx.fill();

    if (expr === 'somber' || expr === 'focused' || expr === 'stern') {
      ctx.strokeStyle = '#241914';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(leftEyeX - 14, eyeY - ry + 1);
      ctx.lineTo(leftEyeX + 14, eyeY - ry + (expr === 'stern' ? 4 : 1));
      ctx.moveTo(rightEyeX - 14, eyeY - ry + (expr === 'stern' ? 4 : 1));
      ctx.lineTo(rightEyeX + 14, eyeY - ry + 1);
      ctx.stroke();
    }
  }

  // --- 2. EYEBROWS (8 distinct serious documentary expressions) ---
  ctx.strokeStyle = browColor;
  ctx.lineWidth = expr === 'stern' || expr === 'determined' ? 9 : 7.5;
  ctx.lineCap = 'round';

  let outerY = 92;
  let innerY = 92;
  switch (expr) {
    case 'calm':
      outerY = 91;
      innerY = 89;
      break;
    case 'serious':
      outerY = 93;
      innerY = 95;
      break;
    case 'focused':
      outerY = 94;
      innerY = 100;
      break;
    case 'stern':
      outerY = 88;
      innerY = 103;
      break;
    case 'determined':
      outerY = 90;
      innerY = 102;
      break;
    case 'concerned':
      outerY = 98;
      innerY = 86;
      break;
    case 'somber':
      outerY = 99;
      innerY = 89;
      break;
    case 'surprised':
      outerY = 80;
      innerY = 76;
      break;
  }

  ctx.beginPath();
  ctx.moveTo(68, outerY);
  ctx.quadraticCurveTo(90, (outerY + innerY) * 0.5 - 3, 110, innerY);
  ctx.moveTo(188, outerY);
  ctx.quadraticCurveTo(166, (outerY + innerY) * 0.5 - 3, 146, innerY);
  ctx.stroke();

  // --- 3. SUBTLE NOSE BRIDGE ---
  ctx.strokeStyle = 'rgba(42, 26, 18, 0.36)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(128, 120);
  ctx.lineTo(123, 147);
  ctx.lineTo(133, 149);
  ctx.stroke();

  // --- 4. AGE / FURROW LINES ---
  if (spec.ageLines || expr === 'concerned' || expr === 'stern') {
    ctx.strokeStyle = 'rgba(45, 28, 20, 0.28)';
    ctx.lineWidth = 3;
    if (spec.ageLines) {
      ctx.beginPath();
      ctx.moveTo(86, 68);
      ctx.lineTo(170, 68);
      ctx.moveTo(96, 76);
      ctx.lineTo(160, 76);
      ctx.stroke();
    }
    if (expr === 'stern' || expr === 'concerned' || expr === 'determined') {
      ctx.beginPath();
      ctx.moveTo(122, 92);
      ctx.lineTo(122, 105);
      ctx.moveTo(134, 92);
      ctx.lineTo(134, 105);
      ctx.stroke();
    }
  }

  // --- 5. MOUTH (expression + speaking animation) ---
  ctx.strokeStyle = '#332018';
  ctx.fillStyle = '#3D1E18';
  ctx.lineWidth = 5.5;
  ctx.lineCap = 'round';

  if (mouthState > 0) {
    const openH = mouthState === 2 ? 13 : 7.5;
    const openW = mouthState === 2 ? 20 : 15;
    ctx.beginPath();
    ctx.ellipse(128, 184, openW, openH, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expr === 'surprised') {
    ctx.beginPath();
    ctx.ellipse(128, 185, 13, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expr === 'calm') {
    ctx.beginPath();
    ctx.moveTo(106, 180);
    ctx.quadraticCurveTo(128, 189, 150, 180);
    ctx.stroke();
  } else if (expr === 'concerned' || expr === 'somber') {
    ctx.beginPath();
    ctx.moveTo(106, 188);
    ctx.quadraticCurveTo(128, 178, 150, 188);
    ctx.stroke();
  } else if (expr === 'stern' || expr === 'determined') {
    ctx.beginPath();
    ctx.moveTo(104, 184);
    ctx.quadraticCurveTo(128, 180, 152, 185);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(108, 183);
    ctx.lineTo(148, 183);
    ctx.stroke();
  }

  // --- 6. MUSTACHE ---
  if (mustache !== 'none') {
    ctx.fillStyle = spec.beardColor || browColor;
    ctx.beginPath();
    if (mustache === 'full') {
      ctx.moveTo(86, 175);
      ctx.quadraticCurveTo(128, 152, 170, 175);
      ctx.quadraticCurveTo(128, 186, 86, 175);
    } else if (mustache === 'handlebar') {
      ctx.moveTo(78, 172);
      ctx.quadraticCurveTo(104, 158, 128, 166);
      ctx.quadraticCurveTo(152, 158, 178, 172);
      ctx.quadraticCurveTo(154, 182, 128, 176);
      ctx.quadraticCurveTo(102, 182, 78, 172);
    } else {
      ctx.roundRect(108, 163, 40, 11, 4);
    }
    ctx.fill();
  }

  // --- 7. 2D GLASSES RIM ON DECAL ---
  if (glasses !== 'none') {
    ctx.strokeStyle = '#2B241E';
    ctx.lineWidth = 5;
    if (glasses === 'round-wire') {
      ctx.fillStyle = 'rgba(235, 245, 255, 0.14)';
      ctx.beginPath();
      ctx.arc(leftEyeX, eyeY, 27, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(rightEyeX, eyeY, 27, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(leftEyeX + 27, eyeY - 2);
      ctx.lineTo(rightEyeX - 27, eyeY - 2);
      ctx.stroke();
    } else if (glasses === 'rectangular') {
      ctx.fillStyle = 'rgba(235, 245, 255, 0.14)';
      ctx.beginPath();
      ctx.roundRect(leftEyeX - 28, eyeY - 19, 56, 38, 6);
      ctx.roundRect(rightEyeX - 28, eyeY - 19, 56, 38, 6);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(leftEyeX + 28, eyeY - 2);
      ctx.lineTo(rightEyeX - 28, eyeY - 2);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  facialTextureCache.set(key, tex);
  return tex;
}

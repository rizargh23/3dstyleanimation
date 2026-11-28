import * as THREE from 'three';
import { createRng, fbm2D } from './prng';

export type SurfaceTextureKind =
  | 'none'
  | 'sand'
  | 'fabric'
  | 'wood'
  | 'stone'
  | 'leather'
  | 'metal';

const surfaceTextureCache = new Map<string, THREE.CanvasTexture>();
let cachedContactShadowTex: THREE.CanvasTexture | null = null;
let cachedGlowHaloTex: THREE.CanvasTexture | null = null;

/**
 * Generates deterministic, subtle grayscale-centered procedural CanvasTextures
 * that multiply cleanly with MeshToonMaterial's base color so miniature diorama
 * surfaces gain painterly sand ripples, woven wool, carved wood, and sandstone grain
 * without breaking cel-shaded readability.
 */
export function getProceduralSurfaceTexture(
  kind: SurfaceTextureKind,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture | null {
  if (kind === 'none' || typeof document === 'undefined') return null;

  const key = `${kind}_${repeatX.toFixed(2)}_${repeatY.toFixed(2)}`;
  const cached = surfaceTextureCache.get(key);
  if (cached) return cached;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Base bright neutral tone so multiplying preserves the authored palette
  ctx.fillStyle = '#EAEAEA';
  ctx.fillRect(0, 0, size, size);

  const rng = createRng(
    kind === 'sand'
      ? 1101
      : kind === 'fabric'
        ? 2203
        : kind === 'wood'
          ? 3307
          : kind === 'stone'
            ? 4409
            : kind === 'leather'
              ? 5501
              : 6607
  );

  if (kind === 'sand') {
    // Wind-blown stylized desert ripples + fine mineral grain
    for (let y = 0; y < size; y += 3) {
      const wave = Math.sin((y / size) * Math.PI * 10) * 10;
      const alpha = 0.055 + (Math.sin((y / size) * Math.PI * 10) * 0.5 + 0.5) * 0.06;
      ctx.strokeStyle = `rgba(92, 68, 42, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let x = 0; x <= size; x += 16) {
        const dy = Math.sin(((x + wave) / size) * Math.PI * 4) * 4;
        if (x === 0) ctx.moveTo(x, y + dy);
        else ctx.lineTo(x, y + dy);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 650; i++) {
      const x = rng() * size;
      const y = rng() * size;
      const bright = rng() > 0.45;
      ctx.fillStyle = bright ? 'rgba(255, 250, 236, 0.14)' : 'rgba(65, 45, 25, 0.12)';
      ctx.fillRect(x, y, 2, 2);
    }
  } else if (kind === 'fabric') {
    // Subtle woven wool/linen cross-hatch (stays crisp on mobile)
    ctx.strokeStyle = 'rgba(42, 30, 20, 0.075)';
    ctx.lineWidth = 1.5;
    for (let x = 0; x < size; x += 8) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, size);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255, 250, 240, 0.07)';
    for (let y = 0; y < size; y += 8) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
    }
    // Soft vertical drape shadow bands
    for (let i = 0; i < 6; i++) {
      const x = (i / 6) * size + rng() * 14;
      const grad = ctx.createLinearGradient(x - 16, 0, x + 16, 0);
      grad.addColorStop(0, 'rgba(30, 20, 15, 0)');
      grad.addColorStop(0.5, 'rgba(30, 20, 15, 0.075)');
      grad.addColorStop(1, 'rgba(30, 20, 15, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(x - 16, 0, 32, size);
    }
  } else if (kind === 'wood') {
    // Stylized carved timber streaks
    for (let i = 0; i < 42; i++) {
      const x = rng() * size;
      const w = 2 + rng() * 6;
      const dark = rng() > 0.35;
      ctx.fillStyle = dark ? 'rgba(45, 28, 16, 0.11)' : 'rgba(255, 244, 224, 0.08)';
      ctx.fillRect(x, 0, w, size);
    }
    for (let i = 0; i < 18; i++) {
      ctx.strokeStyle = 'rgba(35, 20, 10, 0.12)';
      ctx.lineWidth = 1.4;
      const x = rng() * size;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + (rng() - 0.5) * 14, size * 0.33, x + (rng() - 0.5) * 14, size * 0.66, x, size);
      ctx.stroke();
    }
  } else if (kind === 'stone') {
    // Sandstone strata & subtle speckled mineral patches
    for (let y = 0; y < size; y += 16) {
      const shade = 212 + Math.round(fbm2D(0.5, y * 0.04, 3, 4409) * 26);
      ctx.fillStyle = `rgb(${shade}, ${shade - 3}, ${shade - 7})`;
      ctx.fillRect(0, y, size, 16);
    }
    for (let i = 0; i < 380; i++) {
      const x = rng() * size;
      const y = rng() * size;
      const r = 1.2 + rng() * 3.8;
      ctx.fillStyle = rng() > 0.5 ? 'rgba(55, 42, 30, 0.11)' : 'rgba(255, 248, 235, 0.1)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'leather') {
    // Burnished leather mottling
    for (let i = 0; i < 140; i++) {
      const x = rng() * size;
      const y = rng() * size;
      const r = 6 + rng() * 18;
      ctx.fillStyle = rng() > 0.5 ? 'rgba(40, 22, 12, 0.065)' : 'rgba(255, 240, 215, 0.065)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'metal') {
    // Subtle hammered iron sheen
    for (let i = 0; i < 110; i++) {
      const x = rng() * size;
      const y = rng() * size;
      const r = 4 + rng() * 10;
      ctx.fillStyle = rng() > 0.45 ? 'rgba(255, 255, 255, 0.14)' : 'rgba(30, 35, 45, 0.11)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;

  surfaceTextureCache.set(key, tex);
  return tex;
}

/**
 * Shared soft radial Contact Shadow / Ground AO texture.
 */
export function getContactShadowTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  if (cachedContactShadowTex) return cachedContactShadowTex;

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(12, 8, 6, 0.62)');
  grad.addColorStop(0.52, 'rgba(12, 8, 6, 0.30)');
  grad.addColorStop(0.82, 'rgba(12, 8, 6, 0.08)');
  grad.addColorStop(1, 'rgba(12, 8, 6, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  cachedContactShadowTex = tex;
  return tex;
}

/**
 * Shared radial warm fire / torch glow halo texture (for stylized flame glow sprites).
 */
export function getGlowHaloTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  if (cachedGlowHaloTex) return cachedGlowHaloTex;

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 224, 140, 0.95)');
  grad.addColorStop(0.35, 'rgba(255, 148, 52, 0.45)');
  grad.addColorStop(0.7, 'rgba(255, 92, 20, 0.14)');
  grad.addColorStop(1, 'rgba(255, 70, 10, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  cachedGlowHaloTex = tex;
  return tex;
}

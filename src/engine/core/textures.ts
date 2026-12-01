import * as THREE from 'three';
import { createRng, fbm2D } from './prng';

export type SurfaceTextureKind =
  | 'none'
  | 'sand'
  | 'fabric'
  | 'wood'
  | 'stone'
  | 'leather'
  | 'metal'
  | 'concrete'
  | 'rust-metal'
  | 'grating'
  | 'panel-lines'
  | 'circuit-pcb'
  | 'tarmac-asphalt'
  | 'ocean-foam';

const surfaceTextureCache = new Map<string, THREE.CanvasTexture>();
let cachedContactShadowTex: THREE.CanvasTexture | null = null;
let cachedGlowHaloTex: THREE.CanvasTexture | null = null;

/**
 * Generates deterministic, subtle grayscale-centered procedural CanvasTextures (256x256)
 * that multiply cleanly with MeshToonMaterial so surfaces read as rich tactile materials
 * rather than flat plastic.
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

  ctx.fillStyle = '#EAEAEA';
  ctx.fillRect(0, 0, size, size);

  const seedMap: Record<Exclude<SurfaceTextureKind, 'none'>, number> = {
    sand: 1101,
    fabric: 2203,
    wood: 3307,
    stone: 4409,
    leather: 5501,
    metal: 6607,
    concrete: 7717,
    'rust-metal': 8821,
    grating: 9931,
    'panel-lines': 10453,
    'circuit-pcb': 11527,
    'tarmac-asphalt': 12611,
    'ocean-foam': 13709,
  };
  const rng = createRng(seedMap[kind]);

  if (kind === 'sand') {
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
      ctx.fillStyle = rng() > 0.45 ? 'rgba(255, 250, 236, 0.14)' : 'rgba(65, 45, 25, 0.12)';
      ctx.fillRect(x, y, 2, 2);
    }
  } else if (kind === 'fabric') {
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
    for (let i = 0; i < 42; i++) {
      const x = rng() * size;
      const w = 2 + rng() * 6;
      ctx.fillStyle = rng() > 0.35 ? 'rgba(45, 28, 16, 0.11)' : 'rgba(255, 244, 224, 0.08)';
      ctx.fillRect(x, 0, w, size);
    }
    for (let i = 0; i < 18; i++) {
      ctx.strokeStyle = 'rgba(35, 20, 10, 0.12)';
      ctx.lineWidth = 1.4;
      const x = rng() * size;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(
        x + (rng() - 0.5) * 14,
        size * 0.33,
        x + (rng() - 0.5) * 14,
        size * 0.66,
        x,
        size
      );
      ctx.stroke();
    }
  } else if (kind === 'stone') {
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
    for (let i = 0; i < 110; i++) {
      const x = rng() * size;
      const y = rng() * size;
      const r = 4 + rng() * 10;
      ctx.fillStyle = rng() > 0.45 ? 'rgba(255, 255, 255, 0.14)' : 'rgba(30, 35, 45, 0.11)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'concrete') {
    // Architectural precast concrete slabs with panel seams, tie-rod holes & subtle blotches
    for (let i = 0; i < 240; i++) {
      const x = rng() * size;
      const y = rng() * size;
      const r = 6 + rng() * 20;
      ctx.fillStyle = rng() > 0.5 ? 'rgba(60, 64, 70, 0.05)' : 'rgba(255, 255, 252, 0.05)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(38, 42, 48, 0.18)';
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, size - 4, size - 4);
    ctx.beginPath();
    ctx.moveTo(0, size / 2);
    ctx.lineTo(size, size / 2);
    ctx.stroke();
    // Tie-rod dimples
    ctx.fillStyle = 'rgba(38, 42, 48, 0.22)';
    for (const [hx, hy] of [
      [36, 36],
      [220, 36],
      [36, 164],
      [220, 164],
    ]) {
      ctx.beginPath();
      ctx.arc(hx, hy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'rust-metal') {
    // Brushed steel base + warm oxidized rust patches near seams
    for (let y = 0; y < size; y += 3) {
      ctx.fillStyle = y % 6 === 0 ? 'rgba(255, 255, 255, 0.06)' : 'rgba(30, 34, 40, 0.06)';
      ctx.fillRect(0, y, size, 2);
    }
    for (let i = 0; i < 65; i++) {
      const x = rng() * size;
      const y = rng() * size;
      const r = 5 + rng() * 18;
      ctx.fillStyle = 'rgba(138, 66, 36, 0.14)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'grating') {
    // Industrial slotted steel grating
    ctx.fillStyle = '#D8DCE0';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = 'rgba(28, 34, 40, 0.42)';
    for (let y = 8; y < size; y += 24) {
      for (let x = 8; x < size; x += 32) {
        ctx.fillRect(x, y, 22, 12);
      }
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 2;
    for (let x = 0; x < size; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x + 2, 0);
      ctx.lineTo(x + 2, size);
      ctx.stroke();
    }
  } else if (kind === 'panel-lines') {
    // Crisp aircraft / aerospace riveted panel seams & stealth sawtooth access hatches
    ctx.fillStyle = '#E6E9EE';
    ctx.fillRect(0, 0, size, size);
    // Subtle directional brushed aluminum sheen
    for (let y = 0; y < size; y += 4) {
      ctx.fillStyle = y % 8 === 0 ? 'rgba(255, 255, 255, 0.06)' : 'rgba(28, 35, 46, 0.045)';
      ctx.fillRect(0, y, size, 2);
    }
    // Primary panel seam grid
    ctx.strokeStyle = 'rgba(24, 30, 40, 0.24)';
    ctx.lineWidth = 2;
    for (const p of [64, 128, 192]) {
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(size, p);
      ctx.stroke();
    }
    // Highlight bevel beside seams
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1;
    for (const p of [66, 130, 194]) {
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, size);
      ctx.stroke();
    }
    // Micro rivets along seams
    ctx.fillStyle = 'rgba(30, 36, 46, 0.28)';
    for (const p of [64, 128, 192]) {
      for (let t = 12; t < size; t += 24) {
        ctx.beginPath();
        ctx.arc(p - 5, t, 1.5, 0, Math.PI * 2);
        ctx.arc(p + 5, t, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (kind === 'circuit-pcb') {
    // High-contrast stylized PCB copper traces & solder pads
    ctx.fillStyle = '#C8D8CE';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(42, 92, 68, 0.32)';
    ctx.lineWidth = 2.4;
    for (let i = 0; i < 22; i++) {
      const sx = Math.floor(rng() * 16) * 16;
      const sy = Math.floor(rng() * 16) * 16;
      const mx = sx + (rng() > 0.5 ? 32 : -32);
      const ey = sy + (rng() > 0.5 ? 48 : -48);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(mx, sy);
      ctx.lineTo(mx + 16, sy + 16);
      ctx.lineTo(mx + 16, ey);
      ctx.stroke();
      ctx.fillStyle = 'rgba(222, 184, 92, 0.62)';
      ctx.beginPath();
      ctx.arc(sx, sy, 3.5, 0, Math.PI * 2);
      ctx.arc(mx + 16, ey, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'tarmac-asphalt') {
    // Coarse runway asphalt aggregate + faint tire rubber streaks
    ctx.fillStyle = '#D4D8DC';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 900; i++) {
      const x = rng() * size;
      const y = rng() * size;
      ctx.fillStyle = rng() > 0.5 ? 'rgba(26, 30, 36, 0.14)' : 'rgba(255, 255, 255, 0.08)';
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.strokeStyle = 'rgba(22, 26, 32, 0.12)';
    ctx.lineWidth = 6;
    for (const x of [72, 184]) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, size);
      ctx.stroke();
    }
  } else if (kind === 'ocean-foam') {
    // Stylized cel-shaded ocean wave crests & foam lace
    ctx.fillStyle = '#DCE8F0';
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 14) {
      ctx.strokeStyle = y % 28 === 0 ? 'rgba(255, 255, 255, 0.36)' : 'rgba(24, 58, 86, 0.14)';
      ctx.lineWidth = y % 28 === 0 ? 3.2 : 2.0;
      ctx.beginPath();
      for (let x = 0; x <= size; x += 16) {
        const dy = Math.sin((x / size) * Math.PI * 4 + y * 0.1) * 5;
        if (x === 0) ctx.moveTo(x, y + dy);
        else ctx.lineTo(x, y + dy);
      }
      ctx.stroke();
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
  grad.addColorStop(0, 'rgba(12, 8, 6, 0.56)');
  grad.addColorStop(0.52, 'rgba(12, 8, 6, 0.26)');
  grad.addColorStop(0.82, 'rgba(12, 8, 6, 0.07)');
  grad.addColorStop(1, 'rgba(12, 8, 6, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  cachedContactShadowTex = tex;
  return tex;
}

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

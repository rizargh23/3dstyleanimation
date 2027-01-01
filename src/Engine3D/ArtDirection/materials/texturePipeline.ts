import * as THREE from 'three';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import type { MaterialCategory } from '../../Core/contracts/materialProfile';
import { createRng, fbm2D } from '../../../engine/core/prng';

export interface ProceduralSurfaceTextureBundle {
  albedo: THREE.DataTexture;
  normalMap: THREE.DataTexture;
  /** Packed: R = AO, G = Roughness, B = Metalness, A = Height */
  ormHeightMap: THREE.DataTexture;
}

const bundleCache = new Map<string, ProceduralSurfaceTextureBundle>();

function tileFbm(u: number, v: number, freq: number, octaves: number, seed: number): number {
  const a = fbm2D(u * freq, v * freq, octaves, seed);
  const b = fbm2D((u - 1) * freq, v * freq, octaves, seed);
  const c = fbm2D(u * freq, (v - 1) * freq, octaves, seed);
  const d = fbm2D((u - 1) * freq, (v - 1) * freq, octaves, seed);
  const wu = u * u * (3 - 2 * u);
  const wv = v * v * (3 - 2 * v);
  const top = a * (1 - wu) + b * wu;
  const bot = c * (1 - wu) + d * wu;
  return top * (1 - wv) + bot * wv;
}

function sampleCategorySurface(
  category: MaterialCategory,
  u: number,
  v: number,
  seed: number
): { lum: number; height: number; ao: number; roughVar: number; metal: number } {
  const n1 = tileFbm(u, v, 6, 3, seed);
  const n2 = tileFbm(u, v, 16, 2, seed + 97);

  switch (category) {
    case 'skin': {
      const pores = Math.max(0, Math.sin(u * 90 * Math.PI) * Math.sin(v * 90 * Math.PI));
      const h = 0.56 + n1 * 0.14 + n2 * 0.12 - pores * 0.08;
      return { lum: 0.94 + n1 * 0.08, height: h, ao: 0.92 - pores * 0.08, roughVar: 0.06 * n2 - 0.04 * pores, metal: 0 };
    }
    case 'hair':
    case 'fur': {
      const strands = Math.sin((u * 48 + n1 * 2.4) * Math.PI * 2) * 0.5 + 0.5;
      const h = 0.25 + strands * 0.65 + n2 * 0.1;
      return { lum: 0.72 + strands * 0.34, height: h, ao: 0.58 + strands * 0.42, roughVar: (1 - strands) * 0.18, metal: 0 };
    }
    case 'cloth': {
      const warp = Math.sin(u * 44 * Math.PI * 2) * 0.5 + 0.5;
      const weft = Math.sin(v * 44 * Math.PI * 2) * 0.5 + 0.5;
      const twill = ((u * 22 + v * 22) % 1) > 0.5 ? warp : weft;
      const h = 0.35 + twill * 0.5 + n1 * 0.12;
      return { lum: 0.8 + twill * 0.22 + n1 * 0.05, height: h, ao: 0.66 + twill * 0.34, roughVar: 0.08 * (1 - twill), metal: 0 };
    }
    case 'leather': {
      const pebble = tileFbm(u, v, 14, 3, seed + 17);
      const crease = Math.abs(Math.sin((u * 3 + n1 * 1.4) * Math.PI));
      const h = 0.4 + pebble * 0.42 - (1 - crease) * 0.15;
      return { lum: 0.78 + pebble * 0.24 - (1 - crease) * 0.14, height: h, ao: 0.68 + pebble * 0.26, roughVar: (1 - pebble) * 0.16, metal: 0 };
    }
    case 'wood': {
      const ring = Math.sin((u * 10 + n1 * 3.8 + v * 0.5) * Math.PI * 2) * 0.5 + 0.5;
      const fine = Math.sin(u * 60 * Math.PI * 2 + n2 * 2) * 0.5 + 0.5;
      const h = 0.38 + ring * 0.42 + fine * 0.18;
      return { lum: 0.7 + ring * 0.3 + fine * 0.08, height: h, ao: 0.66 + ring * 0.34, roughVar: (1 - ring) * 0.14, metal: 0 };
    }
    case 'stone':
    case 'soil':
    case 'sand': {
      const strata = category === 'sand' ? Math.sin((v * 14 + n1 * 1.6) * Math.PI * 2) * 0.5 + 0.5 : n1;
      const h = 0.3 + strata * 0.45 + n2 * 0.25;
      return { lum: 0.74 + strata * 0.24 + n2 * 0.1, height: h, ao: 0.58 + h * 0.42, roughVar: 0.1 * n2, metal: 0 };
    }
    case 'metal': {
      const brush = tileFbm(u * 0.5, v * 1.8, 8, 2, seed + 41);
      const h = 0.5 + (brush - 0.5) * 0.12 + (n2 - 0.5) * 0.04;
      return { lum: 0.92 + (brush - 0.5) * 0.1, height: h, ao: 0.94 + brush * 0.06, roughVar: (0.5 - brush) * 0.09, metal: 1 };
    }
    case 'feathers': {
      const barb = Math.sin((u * 32 + Math.abs(v - 0.5) * 14) * Math.PI) * 0.5 + 0.5;
      return { lum: 0.78 + barb * 0.24, height: 0.3 + barb * 0.6, ao: 0.68 + barb * 0.32, roughVar: 0.12 * (1 - barb), metal: 0 };
    }
    case 'scales': {
      const sx = (u * 10) % 1;
      const row = Math.floor(v * 10);
      const sy = (v * 10) % 1;
      const ox = ((sx + (row % 2) * 0.5) % 1) - 0.5;
      const d = Math.hypot(ox * 1.4, sy - 0.45);
      const scaleH = Math.max(0, 1 - d * 1.6);
      return { lum: 0.74 + scaleH * 0.3, height: 0.2 + scaleH * 0.75, ao: 0.52 + scaleH * 0.48, roughVar: (1 - scaleH) * 0.18, metal: 0 };
    }
    default: {
      const h = 0.5 + (n1 - 0.5) * 0.25 + (n2 - 0.5) * 0.1;
      return { lum: 0.92 + n1 * 0.1, height: h, ao: 0.9, roughVar: 0.05 * n2, metal: 0 };
    }
  }
}

function makeTexture(
  data: Uint8Array,
  size: number,
  isColor: boolean
): THREE.DataTexture {
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates deterministic, tileable PBR texture bundles with packed `ORM+Height`
 * (`R=AO, G=Roughness, B=Metalness, A=Height`). Zero `Math.random()`.
 */
export function generateProceduralSurfaceTextures(
  category: MaterialCategory,
  baseRoughness: number,
  baseMetalness: number,
  seed = 101,
  size: 128 | 256 | 512 = 256
): ProceduralSurfaceTextureBundle {
  const key = `${category}|${baseRoughness.toFixed(2)}|${baseMetalness.toFixed(2)}|${seed}|${size}`;
  const existing = bundleCache.get(key);
  if (existing) return existing;

  const rng = createRng(seed);
  const jitter = rng() * 1000;
  const effectiveSeed = Math.floor(seed + jitter);

  const albedoData = new Uint8Array(size * size * 4);
  const normalData = new Uint8Array(size * size * 4);
  const ormData = new Uint8Array(size * size * 4);
  const heights = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const s = sampleCategorySurface(category, u, v, effectiveSeed);
      const p = y * size + x;
      const idx = p * 4;
      heights[p] = s.height;

      const al = Math.max(0, Math.min(255, Math.round(s.lum * 255)));
      albedoData[idx] = al;
      albedoData[idx + 1] = al;
      albedoData[idx + 2] = al;
      albedoData[idx + 3] = 255;

      const ao = Math.max(0, Math.min(255, Math.round(s.ao * 255)));
      const rough = Math.max(0, Math.min(255, Math.round(Math.max(0.04, Math.min(1, baseRoughness + s.roughVar)) * 255)));
      const met = Math.max(0, Math.min(255, Math.round(Math.max(0, Math.min(1, baseMetalness * (s.metal > 0 ? 1 : 0.9 + s.metal * 0.1))) * 255)));
      const hByte = Math.max(0, Math.min(255, Math.round(s.height * 255)));
      ormData[idx] = ao;
      ormData[idx + 1] = rough;
      ormData[idx + 2] = met;
      ormData[idx + 3] = hByte;
    }
  }

  // Sobel tangent-space normal derivation from heightfield
  const strength =
    category === 'skin'
      ? 1.1
      : category === 'metal'
        ? 0.65
        : category === 'glass' || category === 'water'
          ? 0.6
          : 2.4;
  for (let y = 0; y < size; y++) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const dx = (heights[y * size + xp] - heights[y * size + xm]) * strength;
      const dy = (heights[yp * size + x] - heights[ym * size + x]) * strength;
      const invLen = 1 / Math.hypot(dx, dy, 1);
      const idx = (y * size + x) * 4;
      normalData[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      normalData[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      normalData[idx + 2] = Math.round((invLen * 0.5 + 0.5) * 255);
      normalData[idx + 3] = 255;
    }
  }

  const bundle: ProceduralSurfaceTextureBundle = {
    albedo: makeTexture(albedoData, size, true),
    normalMap: makeTexture(normalData, size, false),
    ormHeightMap: makeTexture(ormData, size, false),
  };
  bundleCache.set(key, bundle);
  return bundle;
}

/**
 * Configures bundled `KTX2Loader` against a self-hosted local `/basis/` directory (`DL-15`).
 * Zero external CDN fetches.
 */
export function createLocalKtx2Loader(
  gl: THREE.WebGLRenderer,
  transcoderPath = '/basis/'
): KTX2Loader {
  const loader = new KTX2Loader();
  loader.setTranscoderPath(transcoderPath);
  loader.detectSupport(gl);
  return loader;
}

export function disposeV6TextureCache(): number {
  let count = 0;
  for (const b of bundleCache.values()) {
    b.albedo.dispose();
    b.normalMap.dispose();
    b.ormHeightMap.dispose();
    count += 3;
  }
  bundleCache.clear();
  return count;
}

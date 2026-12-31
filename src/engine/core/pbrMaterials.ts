import * as THREE from 'three';
import type { MaterialMode, PbrMaterialPresetId } from '../../schema/quality';
import { type LightingMoodParams, getToonGradientMap } from './materials';
import { clamp, fbm2D } from './prng';

export interface ProceduralPbrTextureSet {
  albedo: THREE.DataTexture | null;
  normalMap: THREE.DataTexture | null;
  roughnessMap: THREE.DataTexture | null;
  metalnessMap: THREE.DataTexture | null;
  aoMap: THREE.DataTexture | null;
  bumpMap: THREE.DataTexture | null;
}

export interface HybridPbrMaterialOptions {
  preset: PbrMaterialPresetId;
  color?: string;
  mode?: MaterialMode;
  repeat?: [number, number];
  aging?: number;
  roughness?: number;
  metalness?: number;
  emissive?: string;
  emissiveIntensity?: number;
  opacity?: number;
  doubleSided?: boolean;
  triplanar?: boolean;
  triplanarScale?: number;
  mood: LightingMoodParams;
}

interface PresetBaseParams {
  seed: number;
  baseRgb: [number, number, number];
  secondaryRgb: [number, number, number];
  agingRgb: [number, number, number];
  baseRoughness: number;
  baseMetalness: number;
  normalStrength: number;
  aoStrength: number;
}

const PRESET_PARAMS: Record<PbrMaterialPresetId, PresetBaseParams> = {
  'aged-stone': {
    seed: 1011,
    baseRgb: [168, 160, 148],
    secondaryRgb: [112, 106, 98],
    agingRgb: [78, 72, 62],
    baseRoughness: 0.86,
    baseMetalness: 0.02,
    normalStrength: 3.2,
    aoStrength: 0.72,
  },
  'weathered-wood': {
    seed: 2027,
    baseRgb: [144, 106, 74],
    secondaryRgb: [94, 68, 46],
    agingRgb: [86, 82, 74],
    baseRoughness: 0.78,
    baseMetalness: 0.0,
    normalStrength: 2.6,
    aoStrength: 0.65,
  },
  'bronze-patina': {
    seed: 3037,
    baseRgb: [184, 134, 78],
    secondaryRgb: [130, 92, 52],
    agingRgb: [76, 138, 118],
    baseRoughness: 0.36,
    baseMetalness: 0.88,
    normalStrength: 2.2,
    aoStrength: 0.55,
  },
  'forged-iron': {
    seed: 4049,
    baseRgb: [96, 100, 108],
    secondaryRgb: [58, 62, 68],
    agingRgb: [122, 66, 38],
    baseRoughness: 0.48,
    baseMetalness: 0.86,
    normalStrength: 2.8,
    aoStrength: 0.62,
  },
  'woven-linen': {
    seed: 5059,
    baseRgb: [212, 200, 178],
    secondaryRgb: [176, 164, 142],
    agingRgb: [138, 122, 98],
    baseRoughness: 0.92,
    baseMetalness: 0.0,
    normalStrength: 1.9,
    aoStrength: 0.48,
  },
  'wet-cobble': {
    seed: 6067,
    baseRgb: [122, 124, 128],
    secondaryRgb: [68, 70, 74],
    agingRgb: [52, 58, 56],
    baseRoughness: 0.32,
    baseMetalness: 0.05,
    normalStrength: 4.0,
    aoStrength: 0.82,
  },
  sandstone: {
    seed: 7079,
    baseRgb: [204, 170, 126],
    secondaryRgb: [168, 132, 88],
    agingRgb: [126, 94, 62],
    baseRoughness: 0.88,
    baseMetalness: 0.0,
    normalStrength: 2.7,
    aoStrength: 0.6,
  },
  'polished-marble': {
    seed: 8087,
    baseRgb: [224, 220, 214],
    secondaryRgb: [148, 152, 160],
    agingRgb: [178, 168, 150],
    baseRoughness: 0.18,
    baseMetalness: 0.04,
    normalStrength: 1.1,
    aoStrength: 0.25,
  },
  'leather-worn': {
    seed: 9091,
    baseRgb: [118, 76, 48],
    secondaryRgb: [78, 48, 28],
    agingRgb: [146, 108, 76],
    baseRoughness: 0.62,
    baseMetalness: 0.02,
    normalStrength: 2.3,
    aoStrength: 0.52,
  },
  'packed-snow': {
    seed: 10103,
    baseRgb: [232, 238, 246],
    secondaryRgb: [192, 206, 226],
    agingRgb: [168, 180, 198],
    baseRoughness: 0.54,
    baseMetalness: 0.02,
    normalStrength: 1.8,
    aoStrength: 0.42,
  },
};

const TEX_SIZE = 256;

const NULL_PBR_SET: ProceduralPbrTextureSet = {
  albedo: null,
  normalMap: null,
  roughnessMap: null,
  metalnessMap: null,
  aoMap: null,
  bumpMap: null,
};

const pbrTextureCache = new Map<string, ProceduralPbrTextureSet>();
const pbrMaterialCache = new Map<string, THREE.Material>();

function configureDataTexture(
  data: Uint8Array,
  size: number,
  repeatX: number,
  repeatY: number,
  isColor: boolean
): THREE.DataTexture {
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.channel = 0;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Computes periodic tileable 2D FBM by blending seamlessly over [0, 1)^2.
 */
function tileableFbm(u: number, v: number, freq: number, octaves: number, seed: number): number {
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

function samplePattern(
  preset: PbrMaterialPresetId,
  u: number,
  v: number,
  seed: number
): { height: number; mask: number; cavity: number } {
  const n1 = tileableFbm(u, v, 6, 4, seed);
  const n2 = tileableFbm(u, v, 14, 3, seed + 131);

  switch (preset) {
    case 'aged-stone': {
      const rows = 4;
      const cols = 3;
      const ry = v * rows;
      const rowIdx = Math.floor(ry);
      const fy = ry - rowIdx;
      const stagger = rowIdx % 2 === 1 ? 0.5 : 0;
      const cx = (u * cols + stagger) % cols;
      const fx = cx - Math.floor(cx);
      const mortarX = Math.min(fx, 1 - fx);
      const mortarY = Math.min(fy, 1 - fy);
      const mortarEdge = clamp(Math.min(mortarX * 14, mortarY * 12), 0, 1);
      const stoneVar = 0.5 + 0.5 * tileableFbm(Math.floor(cx) * 0.37, rowIdx * 0.43, 3, 2, seed + 17);
      const height = mortarEdge * (0.62 + stoneVar * 0.2 + n1 * 0.14 + n2 * 0.06);
      return { height: clamp(height, 0, 1), mask: mortarEdge, cavity: 1 - mortarEdge };
    }
    case 'weathered-wood': {
      const planks = 4;
      const py = u * planks;
      const plankIdx = Math.floor(py);
      const fx = py - plankIdx;
      const seam = clamp(Math.min(fx, 1 - fx) * 24, 0, 1);
      const grain = Math.sin((u * 46 + n1 * 3.8 + plankIdx * 1.7) * Math.PI * 2) * 0.5 + 0.5;
      const stretch = tileableFbm(u * 2, v * 0.35 + plankIdx * 0.29, 8, 3, seed + 29);
      const height = seam * (0.48 + grain * 0.24 + stretch * 0.18 + n2 * 0.08);
      return { height: clamp(height, 0, 1), mask: grain, cavity: 1 - seam };
    }
    case 'bronze-patina': {
      const hammer = Math.abs(Math.sin(u * Math.PI * 10 + n1 * 2) * Math.sin(v * Math.PI * 10 + n2 * 2));
      const height = clamp(0.55 + hammer * 0.28 + n1 * 0.14 - Math.abs(n2) * 0.1, 0, 1);
      const cavity = clamp(1 - height, 0, 1);
      return { height, mask: hammer, cavity };
    }
    case 'forged-iron': {
      const pit = clamp(0.5 + n2 * 0.5, 0, 1);
      const brush = Math.sin((v * 28 + n1 * 1.4) * Math.PI * 2) * 0.5 + 0.5;
      const height = clamp(0.52 + n1 * 0.24 + (pit - 0.5) * 0.26 + brush * 0.06, 0, 1);
      return { height, mask: brush, cavity: clamp(1 - pit, 0, 1) };
    }
    case 'woven-linen': {
      const threads = 16;
      const wx = Math.sin(u * threads * Math.PI * 2);
      const wy = Math.sin(v * threads * Math.PI * 2);
      const overUnder = Math.floor(u * threads + v * threads) % 2 === 0;
      const weave = overUnder ? 0.5 + 0.5 * wx : 0.5 + 0.5 * wy;
      const height = clamp(0.35 + weave * 0.5 + n1 * 0.12, 0, 1);
      return { height, mask: weave, cavity: 1 - weave };
    }
    case 'wet-cobble': {
      const rows = 5;
      const cols = 5;
      const ry = v * rows;
      const rowIdx = Math.floor(ry);
      const fy = ry - rowIdx;
      const stagger = rowIdx % 2 === 1 ? 0.5 : 0;
      const rx = (u * cols + stagger) % cols;
      const fx = rx - Math.floor(rx);
      const dx = (fx - 0.5) * 2;
      const dy = (fy - 0.5) * 2;
      const dist = Math.sqrt(dx * dx * 1.05 + dy * dy * 1.15);
      const dome = clamp(1 - dist * dist * 1.1, 0, 1);
      const height = clamp(dome * (0.78 + n1 * 0.16) + n2 * 0.05, 0, 1);
      return { height, mask: dome, cavity: 1 - dome };
    }
    case 'sandstone': {
      const strata = Math.sin((v * 9 + n1 * 1.5) * Math.PI * 2) * 0.5 + 0.5;
      const height = clamp(0.45 + strata * 0.34 + n2 * 0.18, 0, 1);
      return { height, mask: strata, cavity: clamp(0.6 - strata * 0.5, 0, 1) };
    }
    case 'polished-marble': {
      const veinRaw = Math.abs(Math.sin((u * 2.5 + v * 1.8 + n1 * 1.9 + n2 * 0.45) * Math.PI * 2));
      const vein = clamp(1 - veinRaw * 3.2, 0, 1);
      const height = clamp(0.75 - vein * 0.12 + n2 * 0.04, 0, 1);
      return { height, mask: 1 - vein, cavity: vein * 0.4 };
    }
    case 'leather-worn': {
      const pebble = Math.sin(u * 22 * Math.PI * 2 + n2 * 2.6) * Math.sin(v * 22 * Math.PI * 2 + n1 * 2.6);
      const height = clamp(0.55 + pebble * 0.18 + n1 * 0.22, 0, 1);
      return { height, mask: 0.5 + 0.5 * pebble, cavity: clamp(0.5 - pebble * 0.4, 0, 1) };
    }
    case 'packed-snow': {
      const drift = Math.sin((u * 3 + v * 2 + n1 * 1.6) * Math.PI * 2) * 0.5 + 0.5;
      const height = clamp(0.5 + drift * 0.32 + n2 * 0.12, 0, 1);
      return { height, mask: drift, cavity: clamp(1 - height, 0, 1) * 0.5 };
    }
  }
}

/**
 * Deterministic 256x256 procedural PBR texture generator with real Sobel Normal Map.
 * Cached by preset + repeat + rounded aging.
 * Safely returns null maps when `document` is undefined (Node/Vitest environments).
 */
export function getProceduralPbrSet(
  preset: PbrMaterialPresetId,
  repeat: [number, number] = [1, 1],
  aging = 0.25
): ProceduralPbrTextureSet {
  if (typeof document === 'undefined') {
    return NULL_PBR_SET;
  }

  const clampedAging = clamp(aging, 0, 1);
  const roundedAging = Math.round(clampedAging * 20) / 20;
  const repX = repeat[0];
  const repY = repeat[1];
  const key = `${preset}|${repX.toFixed(2)}|${repY.toFixed(2)}|${roundedAging.toFixed(2)}`;

  const existing = pbrTextureCache.get(key);
  if (existing) {
    return existing;
  }

  const params = PRESET_PARAMS[preset];
  const count = TEX_SIZE * TEX_SIZE;
  const heightField = new Float32Array(count);

  const albedoData = new Uint8Array(count * 4);
  const normalData = new Uint8Array(count * 4);
  const roughData = new Uint8Array(count * 4);
  const metalData = new Uint8Array(count * 4);
  const aoData = new Uint8Array(count * 4);
  const bumpData = new Uint8Array(count * 4);

  for (let y = 0; y < TEX_SIZE; y++) {
    const v = y / TEX_SIZE;
    for (let x = 0; x < TEX_SIZE; x++) {
      const u = x / TEX_SIZE;
      const idx = y * TEX_SIZE + x;
      const p4 = idx * 4;

      const sample = samplePattern(preset, u, v, params.seed);
      const grimeNoise = clamp(0.5 + 0.5 * tileableFbm(u, v, 5, 3, params.seed + 503), 0, 1);
      const wearFactor = clamp((sample.cavity * 0.72 + grimeNoise * 0.45) * roundedAging, 0, 1);

      heightField[idx] = clamp(sample.height - wearFactor * 0.08, 0, 1);

      // Albedo blend: base <-> secondary (pattern mask) <-> aging/dirt tint
      const r0 = params.secondaryRgb[0] + (params.baseRgb[0] - params.secondaryRgb[0]) * sample.mask;
      const g0 = params.secondaryRgb[1] + (params.baseRgb[1] - params.secondaryRgb[1]) * sample.mask;
      const b0 = params.secondaryRgb[2] + (params.baseRgb[2] - params.secondaryRgb[2]) * sample.mask;

      const r = clamp(r0 + (params.agingRgb[0] - r0) * wearFactor, 0, 255);
      const g = clamp(g0 + (params.agingRgb[1] - g0) * wearFactor, 0, 255);
      const b = clamp(b0 + (params.agingRgb[2] - b0) * wearFactor, 0, 255);

      albedoData[p4] = Math.round(r);
      albedoData[p4 + 1] = Math.round(g);
      albedoData[p4 + 2] = Math.round(b);
      albedoData[p4 + 3] = 255;

      // Roughness: crevices and aging increase roughness (except wet-cobble puddles lower roughness)
      let rough = params.baseRoughness + wearFactor * 0.3 + sample.cavity * 0.14;
      if (preset === 'wet-cobble' && sample.cavity > 0.48) {
        rough = 0.08 + (1 - sample.cavity) * 0.25;
      }
      const roughByte = Math.round(clamp(rough, 0.04, 1.0) * 255);
      roughData[p4] = roughByte;
      roughData[p4 + 1] = roughByte;
      roughData[p4 + 2] = roughByte;
      roughData[p4 + 3] = 255;

      // Metalness: patina/rust/dirt reduces bare metalness
      const metal = params.baseMetalness * (1 - wearFactor * 0.85);
      const metalByte = Math.round(clamp(metal, 0, 1) * 255);
      metalData[p4] = metalByte;
      metalData[p4 + 1] = metalByte;
      metalData[p4 + 2] = metalByte;
      metalData[p4 + 3] = 255;

      // Ambient Occlusion
      const ao = 1 - sample.cavity * params.aoStrength - wearFactor * 0.18;
      const aoByte = Math.round(clamp(ao, 0.22, 1.0) * 255);
      aoData[p4] = aoByte;
      aoData[p4 + 1] = aoByte;
      aoData[p4 + 2] = aoByte;
      aoData[p4 + 3] = 255;

      // Bump
      const bumpByte = Math.round(heightField[idx] * 255);
      bumpData[p4] = bumpByte;
      bumpData[p4 + 1] = bumpByte;
      bumpData[p4 + 2] = bumpByte;
      bumpData[p4 + 3] = 255;
    }
  }

  // Real Sobel 3x3 Normal Map computed from wrapped heightfield
  const strength = params.normalStrength;
  const at = (ix: number, iy: number): number => {
    const wx = (ix + TEX_SIZE) % TEX_SIZE;
    const wy = (iy + TEX_SIZE) % TEX_SIZE;
    return heightField[wy * TEX_SIZE + wx];
  };

  for (let y = 0; y < TEX_SIZE; y++) {
    for (let x = 0; x < TEX_SIZE; x++) {
      const tl = at(x - 1, y - 1);
      const t = at(x, y - 1);
      const tr = at(x + 1, y - 1);
      const l = at(x - 1, y);
      const r = at(x + 1, y);
      const bl = at(x - 1, y + 1);
      const b = at(x, y + 1);
      const br = at(x + 1, y + 1);

      const dx = tr + 2 * r + br - (tl + 2 * l + bl);
      const dy = bl + 2 * b + br - (tl + 2 * t + tr);

      const nx = -dx * strength;
      const ny = -dy * strength;
      const nz = 1.0;
      const invLen = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);

      const p4 = (y * TEX_SIZE + x) * 4;
      normalData[p4] = Math.round(clamp(0.5 + 0.5 * nx * invLen, 0, 1) * 255);
      normalData[p4 + 1] = Math.round(clamp(0.5 + 0.5 * ny * invLen, 0, 1) * 255);
      normalData[p4 + 2] = Math.round(clamp(0.5 + 0.5 * nz * invLen, 0, 1) * 255);
      normalData[p4 + 3] = 255;
    }
  }

  const set: ProceduralPbrTextureSet = {
    albedo: configureDataTexture(albedoData, TEX_SIZE, repX, repY, true),
    normalMap: configureDataTexture(normalData, TEX_SIZE, repX, repY, false),
    roughnessMap: configureDataTexture(roughData, TEX_SIZE, repX, repY, false),
    metalnessMap: configureDataTexture(metalData, TEX_SIZE, repX, repY, false),
    aoMap: configureDataTexture(aoData, TEX_SIZE, repX, repY, false),
    bumpMap: configureDataTexture(bumpData, TEX_SIZE, repX, repY, false),
  };

  pbrTextureCache.set(key, set);
  return set;
}

function applyStylizedToonShader(mat: THREE.MeshToonMaterial, mood: LightingMoodParams): void {
  const shadowTintColor = new THREE.Color(mood.shadowTint);
  const rimColor = new THREE.Color(mood.rimColor);
  mat.customProgramCacheKey = () => 'btd-hybrid-pbr-toon-v4';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uShadowTint = { value: shadowTintColor };
    shader.uniforms.uShadowStrength = { value: mood.shadowStrength };
    shader.uniforms.uRimColor = { value: rimColor };
    shader.uniforms.uRimIntensity = { value: mood.rimIntensity * 0.92 };
    shader.uniforms.uRimPower = { value: mood.rimPower };

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        uniform vec3 uShadowTint;
        uniform float uShadowStrength;
        uniform vec3 uRimColor;
        uniform float uRimIntensity;
        uniform float uRimPower;
        `
      )
      .replace(
        '#include <dithering_fragment>',
        /* glsl */ `
        float btdLuma = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));
        float btdShadowMask = 1.0 - smoothstep(0.05, 0.44, btdLuma);
        gl_FragColor.rgb = mix(
          gl_FragColor.rgb,
          max(gl_FragColor.rgb, uShadowTint * 0.6) + uShadowTint * 0.18,
          btdShadowMask * uShadowStrength
        );
        vec3 btdViewDir = normalize(vViewPosition);
        float btdNdotV = clamp(dot(normalize(normal), btdViewDir), 0.0, 1.0);
        float btdRimBand = smoothstep(0.42, 0.56, pow(1.0 - btdNdotV, uRimPower));
        gl_FragColor.rgb += uRimColor * btdRimBand * uRimIntensity;
        #include <dithering_fragment>
        `
      );
  };
}

function applyTriplanarProjection(mat: THREE.MeshStandardMaterial, triplanarScale: number): void {
  mat.customProgramCacheKey = () => `btd-triplanar-pbr-v4-${triplanarScale.toFixed(2)}`;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTriplanarScale = { value: triplanarScale };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        varying vec3 vTriWorldPos;
        varying vec3 vTriWorldNormal;
        `
      )
      .replace(
        '#include <worldpos_vertex>',
        /* glsl */ `
        #include <worldpos_vertex>
        vTriWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vTriWorldNormal = normalize(mat3(modelMatrix) * objectNormal);
        `
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        /* glsl */ `
        #include <common>
        uniform float uTriplanarScale;
        varying vec3 vTriWorldPos;
        varying vec3 vTriWorldNormal;
        `
      )
      .replace(
        '#include <map_fragment>',
        /* glsl */ `
        #ifdef USE_MAP
          vec3 triW = pow(abs(normalize(vTriWorldNormal)), vec3(4.0));
          triW /= max(0.0001, triW.x + triW.y + triW.z);
          vec2 uvX = vTriWorldPos.zy * uTriplanarScale;
          vec2 uvY = vTriWorldPos.xz * uTriplanarScale;
          vec2 uvZ = vTriWorldPos.xy * uTriplanarScale;
          vec4 tx = texture2D(map, uvX);
          vec4 ty = texture2D(map, uvY);
          vec4 tz = texture2D(map, uvZ);
          vec4 triColor = tx * triW.x + ty * triW.y + tz * triW.z;
          diffuseColor *= triColor;
        #endif
        `
      );
  };
}

/**
 * Returns a cached stylized-cel, hybrid-stylized-PBR, or cinematic-PBR Three.js material.
 */
export function getHybridPbrMaterial(opts: HybridPbrMaterialOptions): THREE.Material {
  const {
    preset,
    color = '#FFFFFF',
    mode = 'hybrid-stylized-pbr',
    repeat = [1, 1],
    aging = 0.25,
    roughness,
    metalness,
    emissive = '#000000',
    emissiveIntensity = 0,
    opacity = 1.0,
    doubleSided = false,
    triplanar = false,
    triplanarScale = 0.35,
    mood,
  } = opts;

  const roundedAging = Math.round(clamp(aging, 0, 1) * 20) / 20;
  const presetParams = PRESET_PARAMS[preset];
  const effectiveRough = roughness ?? presetParams.baseRoughness;
  const effectiveMetal = metalness ?? presetParams.baseMetalness;

  const key = [
    mode,
    preset,
    color,
    repeat[0].toFixed(2),
    repeat[1].toFixed(2),
    roundedAging.toFixed(2),
    effectiveRough.toFixed(2),
    effectiveMetal.toFixed(2),
    emissive,
    emissiveIntensity.toFixed(2),
    opacity.toFixed(2),
    doubleSided ? '2s' : '1s',
    triplanar ? `tri${triplanarScale.toFixed(2)}` : 'uv',
    mood.shadowTint,
    mood.shadowStrength.toFixed(2),
    mood.rimColor,
    mood.rimIntensity.toFixed(2),
    mood.rimPower.toFixed(2),
  ].join('|');

  const cached = pbrMaterialCache.get(key);
  if (cached) {
    return cached;
  }

  const maps = getProceduralPbrSet(preset, repeat, roundedAging);
  const side = doubleSided ? THREE.DoubleSide : THREE.FrontSide;
  const isTransparent = opacity < 0.99;

  let mat: THREE.Material;

  if (mode === 'cel-shaded') {
    const toon = new THREE.MeshToonMaterial({
      color,
      gradientMap: getToonGradientMap(),
      ...(maps.albedo ? { map: maps.albedo } : {}),
      emissive: new THREE.Color(emissive),
      emissiveIntensity,
      side,
      ...(isTransparent ? { transparent: true, opacity } : {}),
    });
    applyStylizedToonShader(toon, mood);
    mat = toon;
  } else if (mode === 'cinematic-pbr') {
    const std = new THREE.MeshStandardMaterial({
      color,
      ...(maps.albedo ? { map: maps.albedo } : {}),
      ...(maps.normalMap ? { normalMap: maps.normalMap, normalScale: new THREE.Vector2(1, 1) } : {}),
      ...(maps.roughnessMap ? { roughnessMap: maps.roughnessMap } : {}),
      ...(maps.metalnessMap ? { metalnessMap: maps.metalnessMap } : {}),
      ...(maps.aoMap ? { aoMap: maps.aoMap, aoMapIntensity: 0.7 } : {}),
      roughness: effectiveRough,
      metalness: effectiveMetal,
      emissive: new THREE.Color(emissive),
      emissiveIntensity,
      side,
      ...(isTransparent ? { transparent: true, opacity } : {}),
    });
    if (triplanar) {
      applyTriplanarProjection(std, triplanarScale);
    }
    mat = std;
  } else {
    // Default: 'hybrid-stylized-pbr' — 3-band cel shading augmented with subtle bump + AO + Fresnel rim
    const hybrid = new THREE.MeshToonMaterial({
      color,
      gradientMap: getToonGradientMap(),
      ...(maps.albedo ? { map: maps.albedo } : {}),
      ...(maps.bumpMap ? { bumpMap: maps.bumpMap, bumpScale: 0.045 } : {}),
      ...(maps.aoMap ? { aoMap: maps.aoMap, aoMapIntensity: 0.42 } : {}),
      emissive: new THREE.Color(emissive),
      emissiveIntensity,
      side,
      ...(isTransparent ? { transparent: true, opacity } : {}),
    });
    applyStylizedToonShader(hybrid, mood);
    mat = hybrid;
  }

  pbrMaterialCache.set(key, mat);
  return mat;
}

/**
 * Disposes all cached procedural PBR DataTextures and hybrid/cinematic materials.
 */
export function disposePbrMaterialCaches(): void {
  for (const set of pbrTextureCache.values()) {
    set.albedo?.dispose();
    set.normalMap?.dispose();
    set.roughnessMap?.dispose();
    set.metalnessMap?.dispose();
    set.aoMap?.dispose();
    set.bumpMap?.dispose();
  }
  pbrTextureCache.clear();

  for (const mat of pbrMaterialCache.values()) {
    mat.dispose();
  }
  pbrMaterialCache.clear();
}

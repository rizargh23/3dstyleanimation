import type React from 'react';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type {
  MaterialMode,
  PbrMaterialPresetId,
  ProceduralTerrainSpec,
} from '../../schema/quality';
import {
  getToonGradientMap,
  type LightingMoodParams,
  useLightingMood,
} from '../core/materials';
import { clamp, fbm2D, lerp, smoothstepRange } from '../core/prng';
import { getProceduralSurfaceTexture, type SurfaceTextureKind } from '../core/textures';

const DEFAULT_TERRAIN_SPEC: ProceduralTerrainSpec = {
  kind: 'rolling-hills',
  width: 96,
  depth: 96,
  segments: 72,
  heightScale: 5.5,
  seed: 4201,
  flatCenterRadius: 5.5,
  yOffset: 0,
};

interface TerrainPalette {
  base: string;
  ridge: string;
  peak: string;
  texture: SurfaceTextureKind;
  roughness: number;
  bumpScale: number;
  textureRepeat: number;
}

const TERRAIN_PALETTES: Record<ProceduralTerrainSpec['kind'], TerrainPalette> = {
  'rolling-hills': {
    base: '#5C6E42',
    ridge: '#7D6A4E',
    peak: '#99A66E',
    texture: 'stone',
    roughness: 0.92,
    bumpScale: 0.08,
    textureRepeat: 12,
  },
  'alpine-valley': {
    base: '#5C6D7E',
    ridge: '#434E5B',
    peak: '#E6EEF6',
    texture: 'snow-ice',
    roughness: 0.86,
    bumpScale: 0.1,
    textureRepeat: 10,
  },
  'desert-dunes': {
    base: '#B38856',
    ridge: '#8C5C3B',
    peak: '#D9B57E',
    texture: 'sand',
    roughness: 0.9,
    bumpScale: 0.07,
    textureRepeat: 14,
  },
  'coastal-cliff': {
    base: '#7D725B',
    ridge: '#474E57',
    peak: '#657A4B',
    texture: 'stone',
    roughness: 0.82,
    bumpScale: 0.12,
    textureRepeat: 11,
  },
  'river-valley': {
    base: '#4F6342',
    ridge: '#79644B',
    peak: '#8B9C62',
    texture: 'stone',
    roughness: 0.9,
    bumpScale: 0.08,
    textureRepeat: 12,
  },
  'flat-courtyard': {
    base: '#8A7C6A',
    ridge: '#706150',
    peak: '#A59580',
    texture: 'wet-paving',
    roughness: 0.78,
    bumpScale: 0.05,
    textureRepeat: 16,
  },
};

const PRESET_TEXTURE_MAP: Partial<Record<PbrMaterialPresetId, SurfaceTextureKind>> = {
  'aged-stone': 'stone',
  'weathered-wood': 'wood',
  'wet-cobble': 'wet-paving',
  sandstone: 'sand',
  'polished-marble': 'stone',
  'packed-snow': 'snow-ice',
};

const PRESET_ROUGHNESS_MAP: Partial<Record<PbrMaterialPresetId, number>> = {
  'aged-stone': 0.88,
  'weathered-wood': 0.84,
  'wet-cobble': 0.52,
  sandstone: 0.91,
  'polished-marble': 0.36,
  'packed-snow': 0.82,
};

function ridgedFbm2D(x: number, z: number, octaves: number, seed: number): number {
  let value = 0;
  let amplitude = 0.5;
  let frequency = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    const n = fbm2D(x * frequency, z * frequency, 1, seed + i * 131);
    const ridge = 1 - Math.abs(n);
    value += amplitude * ridge * ridge;
    norm += amplitude;
    amplitude *= 0.5;
    frequency *= 2.08;
  }
  return norm > 0 ? value / norm : 0;
}

/**
 * Pure deterministic heightfield sampler (Node/Vitest safe — zero WebGL required).
 * Smoothly flattens within `spec.flatCenterRadius ?? 5.5` meters of (0, 0) so foreground
 * characters, mounts, vehicles, and architecture sit rock-solid with zero floating/sinking.
 */
export function getTerrainHeight(
  x: number,
  z: number,
  spec: ProceduralTerrainSpec = DEFAULT_TERRAIN_SPEC
): number {
  const kind = spec.kind;
  const heightScale = spec.heightScale ?? 5.5;
  const seed = spec.seed ?? 4201;
  const yOffset = spec.yOffset ?? 0;
  const flatRadius = spec.flatCenterRadius ?? 5.5;

  const dist = Math.hypot(x, z);
  const blendWidth = Math.max(4.0, flatRadius * 0.85);
  const flatMask =
    flatRadius <= 0 ? 1 : smoothstepRange(flatRadius, flatRadius + blendWidth, dist);

  if (flatMask <= 0.0001) {
    return yOffset;
  }

  let h = 0;

  switch (kind) {
    case 'rolling-hills': {
      const broad = fbm2D(x * 0.035, z * 0.035, 3, seed) * 0.55 + 0.35;
      const detail = fbm2D(x * 0.095, z * 0.095, 2, seed + 59) * 0.18;
      const backRise = smoothstepRange(-6, -38, z) * 0.68;
      const sideBowl = smoothstepRange(10, 42, Math.abs(x)) * 0.32;
      h = Math.max(-0.22, (broad + detail + backRise + sideBowl) * heightScale);
      break;
    }
    case 'alpine-valley': {
      const corridor = Math.abs(x + Math.sin(z * 0.06) * 2.2);
      const valleyWalls = smoothstepRange(5.5, 28, corridor) ** 1.35;
      const peaks = ridgedFbm2D(x * 0.048, z * 0.048, 4, seed);
      const backMassif = smoothstepRange(-8, -36, z) * (0.72 + peaks * 0.65);
      const micro = fbm2D(x * 0.13, z * 0.13, 2, seed + 173) * 0.14;
      h = (valleyWalls * (0.45 + peaks * 1.15) + backMassif + micro) * heightScale;
      break;
    }
    case 'desert-dunes': {
      const warp = fbm2D(x * 0.04, z * 0.04, 2, seed + 23) * 6.5;
      const duneWave = 1 - Math.abs(Math.sin((x + warp) * 0.115 + z * 0.055));
      const crossDune = fbm2D(x * 0.065, z * 0.065, 3, seed) * 0.45 + 0.25;
      const ripple = Math.sin(x * 0.42 + z * 0.28 + warp * 0.3) * 0.035;
      const backRise = smoothstepRange(-8, -36, z) * 0.58;
      h = Math.max(-0.15, (duneWave * 0.48 + crossDune * 0.45 + ripple + backRise) * heightScale);
      break;
    }
    case 'coastal-cliff': {
      const coastCurve = 5.5 + fbm2D(x * 0.05, 0.25, 2, seed) * 5.2;
      const plateauMask = 1 - smoothstepRange(coastCurve - 3.5, coastCurve + 4.5, z);
      const crag = ridgedFbm2D(x * 0.07, z * 0.07, 3, seed + 71);
      const headlands = smoothstepRange(9, 28, Math.abs(x)) * 0.55;
      const plateauHeight = (0.42 + crag * 0.36 + headlands * 0.55) * heightScale;
      const seabed = -0.32 * heightScale;
      h = lerp(seabed, plateauHeight, plateauMask);
      // Keep the immediate staging ground comfortably at yOffset level
      const stageLift = 1 - smoothstepRange(flatRadius, flatRadius + 8, dist);
      h = lerp(h, Math.max(0, h * 0.1), stageLift * 0.65);
      break;
    }
    case 'river-valley': {
      const meander = Math.sin(z * 0.085 + seed * 0.01) * 4.5;
      const bankDist = Math.abs(x - meander);
      const channelDepth = (1 - smoothstepRange(2.2, 6.2, bankDist)) * -0.34 * heightScale;
      const bankRise = smoothstepRange(5.5, 26, bankDist) * 0.72 * heightScale;
      const hills = fbm2D(x * 0.05, z * 0.05, 3, seed) * 0.28 * heightScale;
      const backRise = smoothstepRange(-9, -38, z) * 0.42 * heightScale;
      h = channelDepth + bankRise + hills + backRise;
      break;
    }
    case 'flat-courtyard': {
      const rim = smoothstepRange(16, 40, dist);
      const subtleStone = fbm2D(x * 0.18, z * 0.18, 2, seed) * 0.03;
      const outerWall = rim * (0.22 + fbm2D(x * 0.08, z * 0.08, 2, seed + 41) * 0.16);
      h = (subtleStone + outerWall) * heightScale * 0.45;
      break;
    }
  }

  return yOffset + h * flatMask;
}

/**
 * Pure deterministic unit-normalized surface normal computed via central finite differences.
 * Safe in Node/Vitest without WebGL.
 */
export function getTerrainNormal(
  x: number,
  z: number,
  spec: ProceduralTerrainSpec = DEFAULT_TERRAIN_SPEC,
  epsilon = 0.25
): [number, number, number] {
  const eps = Math.max(0.05, epsilon);
  const hL = getTerrainHeight(x - eps, z, spec);
  const hR = getTerrainHeight(x + eps, z, spec);
  const hD = getTerrainHeight(x, z - eps, spec);
  const hU = getTerrainHeight(x, z + eps, spec);

  const nx = hL - hR;
  const ny = 2 * eps;
  const nz = hD - hU;
  const len = Math.hypot(nx, ny, nz);

  if (len <= 1e-6) {
    return [0, 1, 0];
  }
  return [nx / len, ny / len, nz / len];
}

interface CachedGeometryEntry {
  geometry: THREE.PlaneGeometry;
  refs: number;
}

const terrainGeometryCache = new Map<string, CachedGeometryEntry>();

function buildTerrainCacheKey(spec: ProceduralTerrainSpec): string {
  return [
    spec.kind,
    (spec.width ?? 96).toFixed(1),
    (spec.depth ?? 96).toFixed(1),
    spec.segments ?? 72,
    (spec.heightScale ?? 5.5).toFixed(2),
    spec.seed ?? 4201,
    (spec.flatCenterRadius ?? 5.5).toFixed(2),
    (spec.yOffset ?? 0).toFixed(2),
    spec.baseColor ?? '',
    spec.ridgeColor ?? '',
    spec.peakColor ?? '',
  ].join('|');
}

function buildDisplacedTerrainGeometry(spec: ProceduralTerrainSpec): THREE.PlaneGeometry {
  const width = spec.width ?? 96;
  const depth = spec.depth ?? 96;
  const segments = Math.max(16, Math.min(128, Math.round(spec.segments ?? 72)));
  const palette = TERRAIN_PALETTES[spec.kind];

  const geo = new THREE.PlaneGeometry(width, depth, segments, segments);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  let minY = Number.POSITIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = getTerrainHeight(x, z, spec);
    pos.setY(i, y);
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }

  geo.computeVertexNormals();

  const normals = geo.attributes.normal;
  const colors = new Float32Array(pos.count * 3);
  const baseCol = new THREE.Color(spec.baseColor ?? palette.base);
  const ridgeCol = new THREE.Color(spec.ridgeColor ?? palette.ridge);
  const peakCol = new THREE.Color(spec.peakColor ?? palette.peak);
  const tmp = new THREE.Color();
  const span = Math.max(0.5, maxY - minY);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ny = clamp(normals.getY(i), 0, 1);
    const hNorm = clamp((y - minY) / span, 0, 1);
    const slope = 1 - ny;

    // Subtle organic macro pigment variation
    const pigmentShift = fbm2D(x * 0.08, z * 0.08, 2, (spec.seed ?? 4201) + 313) * 0.055;

    // Height-and-slope stratified blend: valley base -> rocky ridge -> snow/sand/grass crest
    const ridgeMask = clamp(slope * 2.4 + smoothstepRange(0.28, 0.65, hNorm) * 0.65, 0, 1);
    const peakMask = smoothstepRange(0.62, 0.92, hNorm) * (1 - clamp(slope * 1.4, 0, 0.78));

    tmp.copy(baseCol).lerp(ridgeCol, ridgeMask).lerp(peakCol, peakMask);

    // Subtle darken in deep low crevices for grounded ambient feel
    const shade = clamp(0.92 + hNorm * 0.14 + pigmentShift, 0.76, 1.12);
    colors[i * 3] = clamp(tmp.r * shade, 0, 1);
    colors[i * 3 + 1] = clamp(tmp.g * shade, 0, 1);
    colors[i * 3 + 2] = clamp(tmp.b * shade, 0, 1);
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeBoundingSphere();
  return geo;
}

function acquireTerrainGeometry(key: string, spec: ProceduralTerrainSpec): THREE.PlaneGeometry {
  const existing = terrainGeometryCache.get(key);
  if (existing) {
    existing.refs += 1;
    return existing.geometry;
  }
  const geometry = buildDisplacedTerrainGeometry(spec);
  terrainGeometryCache.set(key, { geometry, refs: 1 });
  return geometry;
}

function releaseTerrainGeometry(key: string): void {
  const entry = terrainGeometryCache.get(key);
  if (!entry) return;
  entry.refs -= 1;
  if (entry.refs <= 0) {
    entry.geometry.dispose();
    terrainGeometryCache.delete(key);
  }
}

/**
 * Cleanly disposes all cached procedural terrain geometries (e.g. end of batch render).
 */
export function disposeProceduralTerrainCache(): void {
  for (const entry of terrainGeometryCache.values()) {
    entry.geometry.dispose();
  }
  terrainGeometryCache.clear();
}

function buildTerrainToonMaterial(
  surfaceMap: THREE.CanvasTexture | null,
  mood: LightingMoodParams,
  rimScale: number
): THREE.MeshToonMaterial {
  const mat = new THREE.MeshToonMaterial({
    color: '#FFFFFF',
    vertexColors: true,
    gradientMap: getToonGradientMap(),
    ...(surfaceMap ? { map: surfaceMap } : {}),
  });

  const shadowTint = new THREE.Color(mood.shadowTint);
  const rimColor = new THREE.Color(mood.rimColor);
  const effectiveRim = mood.rimIntensity * rimScale;

  mat.customProgramCacheKey = () => 'btd-procedural-terrain-toon-v4';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uShadowTint = { value: shadowTint };
    shader.uniforms.uShadowStrength = { value: mood.shadowStrength * 0.85 };
    shader.uniforms.uRimColor = { value: rimColor };
    shader.uniforms.uRimIntensity = { value: effectiveRim };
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
        float tLuma = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));
        float tShadowMask = 1.0 - smoothstep(0.06, 0.45, tLuma);
        gl_FragColor.rgb = mix(
          gl_FragColor.rgb,
          max(gl_FragColor.rgb, uShadowTint * 0.58) + uShadowTint * 0.18,
          tShadowMask * uShadowStrength
        );

        vec3 tViewDir = normalize(vViewPosition);
        float tNdotV = clamp(dot(normalize(normal), tViewDir), 0.0, 1.0);
        float tRim = smoothstep(0.45, 0.62, pow(1.0 - tNdotV, uRimPower));
        gl_FragColor.rgb += uRimColor * tRim * uRimIntensity;

        #include <dithering_fragment>
        `
      );
  };

  return mat;
}

export interface ProceduralTerrainProps {
  spec: ProceduralTerrainSpec;
  materialMode?: MaterialMode;
  receiveShadow?: boolean;
}

/**
 * Stratified Procedural Heightfield Terrain (Engine3D v4.0).
 * Supports 6 biome shapes with flat staging center, height+slope vertex colors,
 * tactile procedural surface maps, cel-shaded/hybrid toon or cinematic PBR mode,
 * and ref-counted GPU caching/disposal.
 */
export const ProceduralTerrain: React.FC<ProceduralTerrainProps> = ({
  spec,
  materialMode = 'hybrid-stylized-pbr',
  receiveShadow = true,
}) => {
  const mood = useLightingMood();
  const palette = TERRAIN_PALETTES[spec.kind];
  const geoKey = buildTerrainCacheKey(spec);

  const geometry = useMemo(() => acquireTerrainGeometry(geoKey, spec), [geoKey, spec]);

  useEffect(() => {
    return () => {
      releaseTerrainGeometry(geoKey);
    };
  }, [geoKey]);

  const textureKind = (spec.materialPreset && PRESET_TEXTURE_MAP[spec.materialPreset]) || palette.texture;
  const repeat = palette.textureRepeat;
  const surfaceMap = useMemo(
    () => getProceduralSurfaceTexture(textureKind, repeat, repeat),
    [textureKind, repeat]
  );

  const roughness =
    (spec.materialPreset && PRESET_ROUGHNESS_MAP[spec.materialPreset]) ?? palette.roughness;

  const material = useMemo(() => {
    if (materialMode === 'cinematic-pbr') {
      return new THREE.MeshStandardMaterial({
        color: '#FFFFFF',
        vertexColors: true,
        ...(surfaceMap ? { map: surfaceMap, bumpMap: surfaceMap, bumpScale: palette.bumpScale } : {}),
        roughness,
        metalness: 0.04,
      });
    }

    const rimScale = materialMode === 'cel-shaded' ? 0.16 : 0.24;
    return buildTerrainToonMaterial(surfaceMap, mood, rimScale);
  }, [materialMode, surfaceMap, palette.bumpScale, roughness, mood]);

  useEffect(() => {
    return () => {
      material.dispose();
    };
  }, [material]);

  return <mesh geometry={geometry} material={material} receiveShadow={receiveShadow} />;
};

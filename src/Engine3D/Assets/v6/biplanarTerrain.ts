import * as THREE from 'three';
import { shaderPatchPipeline } from '../../Core/shader/shaderPatchPipeline';
import type { StyleProfile } from '../../Core/contracts/styleProfile';
import type { QualityTierId } from '../../Core/contracts/types';
import { fbm2D } from '../../../engine/core/prng';

export interface BiplanarTerrainSpec {
  sizeM: number;
  segments: number;
  seed: number;
  heightScaleM: number;
  /** Optional valley/road corridor center X as a function of world Z. */
  corridorCenterX?: (z: number) => number;
  corridorHalfWidthM?: number;
  /** Extra cliff elevation boost along the rear canyon rim (-Z). */
  cliffRimZ?: number;
  cliffBoostM?: number;
  /** Layer albedo colors (linear/sRGB CSS hex). */
  colors?: {
    lowland?: string;
    soil?: string;
    cliffRock?: string;
    ridgePeak?: string;
  };
}

/**
 * Pure deterministic height sampler combining multi-octave FBM, ridged cliff walls,
 * and a smoothly flattened valley/trail corridor.
 */
export function sampleBiplanarTerrainHeight(
  x: number,
  z: number,
  spec: BiplanarTerrainSpec
): number {
  const s = spec.seed;
  const baseFbm = fbm2D(x * 0.055, z * 0.055, 4, s) * 2 - 1;
  const ridgeRaw = 1 - Math.abs(fbm2D(x * 0.09 + 11.4, z * 0.09 - 7.1, 3, s + 31) * 2 - 1);
  const ridged = ridgeRaw * ridgeRaw;

  // Raise steep canyon backdrop beyond cliffRimZ (default rear half -Z)
  let cliff = 0;
  if (spec.cliffRimZ !== undefined && spec.cliffBoostM !== undefined) {
    const t = Math.max(0, Math.min(1, (spec.cliffRimZ - z) / 14));
    cliff = t * t * (3 - 2 * t) * spec.cliffBoostM * (0.65 + ridged * 0.55);
  }

  let h = (baseFbm * 0.55 + ridged * 0.45) * spec.heightScaleM + cliff;

  // Smoothly flatten valley trail corridor so vehicles/characters travel cleanly
  if (spec.corridorCenterX && spec.corridorHalfWidthM && spec.corridorHalfWidthM > 0) {
    const cx = spec.corridorCenterX(z);
    const dist = Math.abs(x - cx);
    const hw = spec.corridorHalfWidthM;
    if (dist < hw * 2.2) {
      const u = Math.max(0, Math.min(1, (dist - hw * 0.7) / (hw * 1.5)));
      const mask = u * u * (3 - 2 * u);
      h *= 0.12 + 0.88 * mask;
    }
  }

  return h;
}

/**
 * Central-difference deterministic terrain surface normal matching `sampleBiplanarTerrainHeight`.
 */
export function sampleBiplanarTerrainNormal(
  x: number,
  z: number,
  spec: BiplanarTerrainSpec,
  eps = 0.25
): THREE.Vector3 {
  const hL = sampleBiplanarTerrainHeight(x - eps, z, spec);
  const hR = sampleBiplanarTerrainHeight(x + eps, z, spec);
  const hD = sampleBiplanarTerrainHeight(x, z - eps, spec);
  const hU = sampleBiplanarTerrainHeight(x, z + eps, spec);
  return new THREE.Vector3(hL - hR, 2 * eps, hD - hU).normalize();
}

export function createBiplanarTerrainGeometry(spec: BiplanarTerrainSpec): THREE.BufferGeometry {
  const segs = Math.max(8, Math.min(200, Math.floor(spec.segments)));
  const geo = new THREE.PlaneGeometry(spec.sizeM, spec.sizeM, segs, segs);
  geo.rotateX(-Math.PI * 0.5);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, sampleBiplanarTerrainHeight(x, z, spec));
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a `MeshPhysicalMaterial` patched through `shaderPatchPipeline` with:
 * - 4-layer elevation/slope splat blending (lowland, soil, steep cliff rock, high peak)
 * - Inigo Quilez dominant 2-axis **biplanar** projection on steep cliff faces (zero UV stretch!)
 * - Tier-gated deterministic Voronoi `textureNoTile` macro-variation (`high`/`ultra` only).
 */
export function createBiplanarTerrainMaterial(
  spec: BiplanarTerrainSpec,
  style: StyleProfile,
  tier: QualityTierId = 'high'
): THREE.MeshPhysicalMaterial {
  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#FFFFFF'),
    roughness: Math.max(style.skin.roughnessFloor, 0.88),
    metalness: 0.0,
    envMapIntensity: 0.65,
  });

  const cLow = new THREE.Color(spec.colors?.lowland ?? '#556B45');
  const cSoil = new THREE.Color(spec.colors?.soil ?? '#7C6348');
  const cCliff = new THREE.Color(spec.colors?.cliffRock ?? '#6E5E52');
  const cPeak = new THREE.Color(spec.colors?.ridgePeak ?? '#A89B8B');
  const useNoTile = tier === 'high' || tier === 'ultra' ? 1.0 : 0.0;

  shaderPatchPipeline.register(mat, {
    id: 'biplanar-terrain',
    order: 24,
    cacheKey: `biplanar_v6_${useNoTile > 0 ? 'nt' : 'base'}`,
    apply: (shader) => {
      shader.uniforms.uTerLow = { value: cLow };
      shader.uniforms.uTerSoil = { value: cSoil };
      shader.uniforms.uTerCliff = { value: cCliff };
      shader.uniforms.uTerPeak = { value: cPeak };
      shader.uniforms.uTerNoTile = { value: useNoTile };

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          varying vec3 vTerWorldPos;
          varying vec3 vTerWorldNorm;
          `
        )
        .replace(
          '#include <worldpos_vertex>',
          /* glsl */ `
          #include <worldpos_vertex>
          vTerWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
          vTerWorldNorm = normalize(mat3(modelMatrix) * objectNormal);
          `
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          uniform vec3 uTerLow;
          uniform vec3 uTerSoil;
          uniform vec3 uTerCliff;
          uniform vec3 uTerPeak;
          uniform float uTerNoTile;
          varying vec3 vTerWorldPos;
          varying vec3 vTerWorldNorm;

          float terHash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
          }

          float terNoise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            vec2 u = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(terHash(i), terHash(i + vec2(1.0, 0.0)), u.x),
              mix(terHash(i + vec2(0.0, 1.0)), terHash(i + vec2(1.0, 1.0)), u.x),
              u.y
            );
          }

          // Inigo Quilez-style 2-axis dominant biplanar strata pattern (zero vertical cliff UV smear)
          float biplanarRock(vec3 wp, vec3 wn) {
            vec3 an = abs(wn);
            vec2 uvA = an.x > an.z ? wp.zy * 0.45 : wp.xy * 0.45;
            vec2 uvB = wp.xz * 0.35;
            float strata = sin(wp.y * 2.8 + terNoise(uvA * 1.4) * 3.0) * 0.5 + 0.5;
            float detail = terNoise(uvA * 3.2) * 0.65 + terNoise(uvB * 2.1) * 0.35;
            return mix(detail, strata, 0.45);
          }
          `
        )
        .replace(
          '#include <color_fragment>',
          /* glsl */ `
          #include <color_fragment>
          vec3 wn = normalize(vTerWorldNorm);
          float slope = 1.0 - abs(wn.y);
          float elev = vTerWorldPos.y;

          float macro = 1.0;
          if (uTerNoTile > 0.5) {
            float n1 = terNoise(vTerWorldPos.xz * 0.22);
            float n2 = terNoise(vTerWorldPos.xz * 0.91 + vec2(5.7, -3.1));
            macro = mix(0.84, 1.14, n1 * 0.65 + n2 * 0.35);
          }

          float soilMask = smoothstep(0.18, 0.42, slope) * (1.0 - smoothstep(0.45, 0.68, slope));
          float cliffMask = smoothstep(0.32, 0.54, slope);
          float peakMask = smoothstep(4.2, 8.8, elev) * (1.0 - cliffMask * 0.55);

          float rockGrain = biplanarRock(vTerWorldPos, wn);
          vec3 lowCol = uTerLow * mix(0.85, 1.12, terNoise(vTerWorldPos.xz * 0.85));
          vec3 soilCol = uTerSoil * mix(0.86, 1.14, terNoise(vTerWorldPos.xz * 1.4));
          vec3 cliffCol = uTerCliff * mix(0.72, 1.24, rockGrain);
          vec3 peakCol = uTerPeak * mix(0.88, 1.1, rockGrain);

          vec3 col = mix(lowCol, soilCol, clamp(soilMask + smoothstep(1.2, 3.8, elev) * 0.35, 0.0, 1.0));
          col = mix(col, cliffCol, cliffMask);
          col = mix(col, peakCol, peakMask);
          diffuseColor.rgb = col * macro;
          `
        );
    },
  });

  return mat;
}

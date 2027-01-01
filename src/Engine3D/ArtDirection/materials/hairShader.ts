import * as THREE from 'three';
import type { ShaderPatchHook } from '../../Core/contracts/shaderPatchPipeline';

export interface HairAnisotropyOptions {
  primaryShift?: number;
  secondaryShift?: number;
  secondaryTint?: string;
  strength?: number;
}

/**
 * Deterministic Kajiya-Kay / Marschner dual-lobe shifted tangent hair specular hook (`DL-22`).
 * - Primary lobe (`R`): crisp cool/white cuticle reflection.
 * - Secondary lobe (`TRT`): shifted warm hair-pigment internal reflection along strand tangent.
 */
export function createHairAnisotropyPatchHook(
  opts: HairAnisotropyOptions = {}
): ShaderPatchHook {
  const primaryShift = opts.primaryShift ?? -0.06;
  const secondaryShift = opts.secondaryShift ?? 0.14;
  const strength = opts.strength ?? 0.65;
  const tintHex = opts.secondaryTint ?? '#C28A5A';

  return {
    id: 'hair-aniso',
    order: 32,
    cacheKey: `hair_kk_${strength.toFixed(2)}`,
    apply: (shader) => {
      shader.uniforms.uHairPrimaryShift = { value: primaryShift };
      shader.uniforms.uHairSecondaryShift = { value: secondaryShift };
      shader.uniforms.uHairSecondaryTint = { value: new THREE.Color(tintHex) };
      shader.uniforms.uHairAnisoStrength = { value: strength };

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          varying vec3 vHairViewTangent;
          varying vec2 vHairUv;
          `
        )
        .replace(
          '#include <begin_vertex>',
          /* glsl */ `
          #include <begin_vertex>
          // Default strand direction aligned vertically along object Y (head-to-tip)
          vHairViewTangent = normalize((modelViewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
          vHairUv = uv;
          `
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          uniform float uHairPrimaryShift;
          uniform float uHairSecondaryShift;
          uniform vec3 uHairSecondaryTint;
          uniform float uHairAnisoStrength;
          varying vec3 vHairViewTangent;
          varying vec2 vHairUv;

          float btdKajiyaSpec(vec3 T, vec3 H, float exponent) {
            float dotTH = dot(T, H);
            float sinTH = sqrt(max(0.0, 1.0 - dotTH * dotTH));
            float dirAtten = smoothstep(-1.0, 0.0, dotTH);
            return dirAtten * pow(sinTH, exponent);
          }
          `
        )
        .replace(
          '#include <opaque_fragment>',
          /* glsl */ `
          vec3 hairN = normalize(normal);
          vec3 hairV = normalize(vViewPosition);
          vec3 hairL = normalize(vec3(0.55, 0.68, 0.48));
          vec3 hairH = normalize(hairL + hairV);
          float strandShift = (sin(vHairUv.x * 62.83185) * 0.5 + 0.5 - 0.5) * 0.14;
          vec3 tBase = normalize(vHairViewTangent);
          vec3 t1 = normalize(tBase + hairN * (uHairPrimaryShift + strandShift));
          vec3 t2 = normalize(tBase + hairN * (uHairSecondaryShift + strandShift * 1.4));
          float lobeR = btdKajiyaSpec(t1, hairH, 68.0);
          float lobeTRT = btdKajiyaSpec(t2, hairH, 28.0);
          vec3 hairSpec = (vec3(0.95, 0.96, 1.0) * lobeR * 0.42 + uHairSecondaryTint * lobeTRT * 0.58) * uHairAnisoStrength;
          outgoingLight += hairSpec * smoothstep(0.0, 0.25, dot(hairN, hairL) + 0.18);
          #include <opaque_fragment>
          `
        );
    },
  };
}

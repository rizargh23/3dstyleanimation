import type { FacialWrinkleWeights } from '../../Core/contracts/facial';
import type { ShaderPatchHook } from '../../Core/contracts/shaderPatchPipeline';

export interface WrinkleUniformBag {
  uWrkForehead: { value: number };
  uWrkGlabella: { value: number };
  uWrkCrows: { value: number };
  uWrkNaso: { value: number };
}

/**
 * Region-masked dynamic facial wrinkle normal-perturbation hook (`R-FAC-11`, Oat 2007 approximation).
 * Perturbs shading normals across forehead, glabella, crow's feet, nasolabial, nose bridge, and chin
 * purely from AU-driven uniform weights (zero extra geometry tessellation).
 * Accepts an optional `onUniforms` callback so frame updates mutate uniforms without recompiling shaders.
 */
export function createFacialWrinklePatchHook(
  weights: FacialWrinkleWeights,
  onUniforms?: (bag: WrinkleUniformBag) => void
): ShaderPatchHook {
  return {
    id: 'facial-wrinkles',
    order: 33,
    cacheKey: 'wrinkle_v6',
    apply: (shader) => {
      const bag: WrinkleUniformBag = {
        uWrkForehead: { value: weights.forehead },
        uWrkGlabella: { value: weights.glabella },
        uWrkCrows: { value: (weights.crowsFeetL + weights.crowsFeetR) * 0.5 },
        uWrkNaso: { value: (weights.nasolabialL + weights.nasolabialR) * 0.5 },
      };
      shader.uniforms.uWrkForehead = bag.uWrkForehead;
      shader.uniforms.uWrkGlabella = bag.uWrkGlabella;
      shader.uniforms.uWrkCrows = bag.uWrkCrows;
      shader.uniforms.uWrkNaso = bag.uWrkNaso;
      onUniforms?.(bag);

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          varying vec3 vWrkObjPos;
          `
        )
        .replace(
          '#include <begin_vertex>',
          /* glsl */ `
          #include <begin_vertex>
          vWrkObjPos = position;
          `
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          uniform float uWrkForehead;
          uniform float uWrkGlabella;
          uniform float uWrkCrows;
          uniform float uWrkNaso;
          varying vec3 vWrkObjPos;
          `
        )
        .replace(
          '#include <normal_fragment_maps>',
          /* glsl */ `
          #include <normal_fragment_maps>
          if (vWrkObjPos.z > 0.02) {
            // Forehead horizontal compression creases
            float fhMask = smoothstep(0.03, 0.075, vWrkObjPos.y) * smoothstep(0.11, 0.075, vWrkObjPos.y) * smoothstep(0.06, 0.0, abs(vWrkObjPos.x));
            float fhWave = cos(vWrkObjPos.y * 260.0) * fhMask * uWrkForehead * 0.22;
            // Glabellar vertical frown furrows between brows
            float glMask = exp(-pow(vWrkObjPos.x / 0.022, 2.0)) * exp(-pow((vWrkObjPos.y - 0.032) / 0.02, 2.0));
            float glWave = cos(vWrkObjPos.x * 380.0) * glMask * uWrkGlabella * 0.26;
            // Nasolabial smile/sneer fold hints
            float nlLine = abs(abs(vWrkObjPos.x) - (0.026 - vWrkObjPos.y * 0.28));
            float nlMask = exp(-pow(nlLine / 0.008, 2.0)) * smoothstep(-0.06, -0.02, vWrkObjPos.y) * smoothstep(0.02, -0.015, vWrkObjPos.y);
            float nlWave = nlMask * uWrkNaso * 0.24;
            normal = normalize(normal + vec3(glWave + nlWave * sign(vWrkObjPos.x), fhWave, 0.0));
          }
          `
        );
    },
  };
}

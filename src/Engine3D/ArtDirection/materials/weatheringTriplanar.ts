import * as THREE from 'three';
import type { MaterialWeatheringSpec } from '../../Core/contracts/materialProfile';
import type { ShaderPatchHook } from '../../Core/contracts/shaderPatchPipeline';

export interface WeatheringTriplanarOptions {
  weathering?: MaterialWeatheringSpec;
  triplanar?: 'off' | 'object' | 'world';
  scale?: number;
  hasVertexCurvature?: boolean;
}

/**
 * Deterministic curvature/AO-driven edge wear, crevice dirt, wetness sheen,
 * and optional world/object triplanar detail projection (`DL-22`).
 */
export function createWeatheringTriplanarPatchHook(
  opts: WeatheringTriplanarOptions
): ShaderPatchHook {
  const wear = opts.weathering?.wearAmount ?? 0;
  const dirt = opts.weathering?.dirtAmount ?? 0;
  const wetness = opts.weathering?.wetness ?? 0;
  const wearColor = opts.weathering?.wearColor ?? '#C7BEB0';
  const dirtColor = opts.weathering?.dirtColor ?? '#3A2E24';
  const triplanar = opts.triplanar ?? 'off';
  const useAttr = Boolean(opts.hasVertexCurvature);

  return {
    id: 'weathering',
    order: 35,
    cacheKey: `wth_${wear > 0 ? 1 : 0}_${dirt > 0 ? 1 : 0}_${wetness > 0 ? 1 : 0}_${triplanar}_${useAttr ? 'va' : 'nc'}`,
    apply: (shader) => {
      if (wear <= 0 && dirt <= 0 && wetness <= 0 && triplanar === 'off') return;

      shader.uniforms.uWearAmount = { value: Math.max(0, Math.min(1, wear)) };
      shader.uniforms.uDirtAmount = { value: Math.max(0, Math.min(1, dirt)) };
      shader.uniforms.uWetness = { value: Math.max(0, Math.min(1, wetness)) };
      shader.uniforms.uWearColor = { value: new THREE.Color(wearColor) };
      shader.uniforms.uDirtColor = { value: new THREE.Color(dirtColor) };
      shader.uniforms.uTriScale = { value: opts.scale ?? 1.0 };

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          ${useAttr ? 'attribute float aCurvature;' : ''}
          varying float vWthCurvature;
          varying vec3 vWthPos;
          varying vec3 vWthNormal;
          `
        )
        .replace(
          '#include <begin_vertex>',
          /* glsl */ `
          #include <begin_vertex>
          vWthCurvature = ${useAttr ? 'aCurvature' : '0.35'};
          vWthPos = ${triplanar === 'world' ? '(modelMatrix * vec4(position, 1.0)).xyz' : 'position'};
          vWthNormal = normalize(${triplanar === 'world' ? 'mat3(modelMatrix) * objectNormal' : 'objectNormal'});
          `
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          uniform float uWearAmount;
          uniform float uDirtAmount;
          uniform float uWetness;
          uniform vec3 uWearColor;
          uniform vec3 uDirtColor;
          uniform float uTriScale;
          varying float vWthCurvature;
          varying vec3 vWthPos;
          varying vec3 vWthNormal;

          float wthHash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
          }
          `
        )
        .replace(
          '#include <color_fragment>',
          /* glsl */ `
          #include <color_fragment>
          float wthEdge = smoothstep(0.32, 0.78, vWthCurvature);
          float wthCavity = 1.0 - smoothstep(0.05, 0.45, vWthCurvature);
          float wthGrain = wthHash(floor(vWthPos.xz * 24.0 * uTriScale));
          float wearMask = clamp(wthEdge * (0.7 + wthGrain * 0.3) * uWearAmount, 0.0, 1.0);
          float dirtMask = clamp(wthCavity * (0.65 + wthGrain * 0.35) * uDirtAmount, 0.0, 1.0);
          diffuseColor.rgb = mix(diffuseColor.rgb, uWearColor, wearMask * 0.45);
          diffuseColor.rgb = mix(diffuseColor.rgb, uDirtColor, dirtMask * 0.55);
          // Wetness darkens porous dielectrics proportionally
          diffuseColor.rgb *= mix(1.0, 0.62, clamp(uWetness, 0.0, 1.0));
          `
        )
        .replace(
          '#include <roughnessmap_fragment>',
          /* glsl */ `
          #include <roughnessmap_fragment>
          float rEdge = smoothstep(0.32, 0.78, vWthCurvature);
          roughnessFactor = mix(roughnessFactor, max(0.18, roughnessFactor * 0.65), rEdge * uWearAmount);
          roughnessFactor = mix(roughnessFactor, min(0.98, roughnessFactor + 0.18), (1.0 - rEdge) * uDirtAmount);
          roughnessFactor = mix(roughnessFactor, 0.10, clamp(uWetness, 0.0, 1.0));
          `
        );
    },
  };
}

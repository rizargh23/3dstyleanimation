import * as THREE from 'three';
import type {
  MaterialCategory,
  MaterialProfile,
  SurfaceLayerSpec,
} from '../../Core/contracts/materialProfile';
import type { ShaderPatchHook } from '../../Core/contracts/shaderPatchPipeline';
import type { StyleProfile } from '../../Core/contracts/styleProfile';
import { shaderPatchPipeline } from '../../Core/shader/shaderPatchPipeline';
import { resolveStyleProfile } from '../styleProfiles';
import { createHairAnisotropyPatchHook } from './hairShader';
import { createPennerSkinPatchHook } from './pennerSkinSss';
import { generateProceduralSurfaceTextures } from './texturePipeline';
import { createWeatheringTriplanarPatchHook } from './weatheringTriplanar';

/**
 * Physically calibrated defaults for ALL 17 V6 `MaterialCategory` values.
 * Zero plastic sheen: `skin` and `cloth` strictly enforce `clearcoat: 0`.
 */
export const DEFAULT_CATEGORY_CALIBRATIONS: Readonly<
  Record<MaterialCategory, Omit<SurfaceLayerSpec, 'baseColor'>>
> = Object.freeze({
  skin: {
    category: 'skin',
    roughness: 0.56,
    metalness: 0.0,
    clearcoat: { intensity: 0.0, roughness: 0.5 },
    subsurface: { mode: 'penner-lut', tint: '#E06C50', scatterRadius: 0.85 },
  },
  hair: {
    category: 'hair',
    roughness: 0.44,
    metalness: 0.02,
    sheen: { intensity: 0.35, color: '#D2A679', roughness: 0.48 },
    anisotropy: { strength: 0.65, rotation: Math.PI * 0.5, dualLobeShift: [-0.06, 0.14] },
  },
  cloth: {
    category: 'cloth',
    roughness: 0.88,
    metalness: 0.0,
    sheen: { intensity: 0.72, color: '#E8DFD2', roughness: 0.72 },
    clearcoat: { intensity: 0.0, roughness: 0.8 },
  },
  leather: {
    category: 'leather',
    roughness: 0.54,
    metalness: 0.0,
    sheen: { intensity: 0.18, color: '#B58963', roughness: 0.62 },
    clearcoat: { intensity: 0.08, roughness: 0.48 },
  },
  wood: {
    category: 'wood',
    roughness: 0.74,
    metalness: 0.0,
    clearcoat: { intensity: 0.05, roughness: 0.55 },
  },
  stone: {
    category: 'stone',
    roughness: 0.9,
    metalness: 0.0,
    clearcoat: { intensity: 0.0, roughness: 0.9 },
  },
  metal: {
    category: 'metal',
    roughness: 0.28,
    metalness: 0.96,
    anisotropy: { strength: 0.35, rotation: 0 },
  },
  glass: {
    category: 'glass',
    roughness: 0.04,
    metalness: 0.0,
    clearcoat: { intensity: 1.0, roughness: 0.03 },
    transmission: { factor: 0.92, ior: 1.5, thickness: 0.45 },
  },
  water: {
    category: 'water',
    roughness: 0.05,
    metalness: 0.0,
    clearcoat: { intensity: 1.0, roughness: 0.04 },
    transmission: { factor: 0.85, ior: 1.333, thickness: 0.6 },
  },
  soil: {
    category: 'soil',
    roughness: 0.94,
    metalness: 0.0,
    clearcoat: { intensity: 0.0, roughness: 0.95 },
  },
  sand: {
    category: 'sand',
    roughness: 0.86,
    metalness: 0.0,
    sheen: { intensity: 0.12, color: '#EAD8BC', roughness: 0.82 },
  },
  foliage: {
    category: 'foliage',
    roughness: 0.62,
    metalness: 0.0,
    subsurface: { mode: 'thin-foliage', tint: '#7AA842', scatterRadius: 0.6 },
  },
  ceramic: {
    category: 'ceramic',
    roughness: 0.22,
    metalness: 0.0,
    clearcoat: { intensity: 0.88, roughness: 0.1 },
  },
  paint: {
    category: 'paint',
    roughness: 0.38,
    metalness: 0.0,
    clearcoat: { intensity: 0.55, roughness: 0.18 },
  },
  fur: {
    category: 'fur',
    roughness: 0.86,
    metalness: 0.0,
    sheen: { intensity: 0.85, color: '#DFCCB4', roughness: 0.68 },
  },
  feathers: {
    category: 'feathers',
    roughness: 0.58,
    metalness: 0.05,
    sheen: { intensity: 0.55, color: '#C8B8A2', roughness: 0.55 },
    iridescence: { intensity: 0.28, ior: 1.4, thicknessNm: [180, 460] },
  },
  scales: {
    category: 'scales',
    roughness: 0.38,
    metalness: 0.12,
    clearcoat: { intensity: 0.35, roughness: 0.25 },
    iridescence: { intensity: 0.32, ior: 1.45, thicknessNm: [220, 520] },
  },
});

/**
 * Unified `StyleAdapter` hook driving ALL 10 `StyleProfile`s over `MeshPhysicalMaterial`
 * (zero forked renderers). Registered via `shaderPatchPipeline`.
 */
export function createStyleAdapterPatchHook(styleProfile: StyleProfile): ShaderPatchHook {
  const bands = Math.max(0, Math.round(styleProfile.diffuseBands));
  const sphereBlend = Math.max(0, Math.min(1, styleProfile.npr.normalSphereBlend));
  const isEcr = styleProfile.shading === 'hybrid-ecr';
  const isPainterly = styleProfile.shading === 'painterly';

  return {
    id: 'style-adapter',
    order: 50,
    cacheKey: `style_${styleProfile.id}_b${bands}_nb${sphereBlend.toFixed(2)}`,
    apply: (shader) => {
      if (bands === 0 && sphereBlend <= 0 && !isEcr && !isPainterly) {
        return;
      }

      shader.uniforms.uStyleBands = { value: bands };
      shader.uniforms.uStyleSphereBlend = { value: sphereBlend };
      shader.uniforms.uStyleRimStrength = { value: isEcr ? 0.14 : isPainterly ? 0.08 : 0.0 };
      shader.uniforms.uStyleWarmShadow = {
        value: new THREE.Vector3(
          styleProfile.skin.sssTint[0] * 0.25,
          styleProfile.skin.sssTint[1] * 0.2,
          styleProfile.skin.sssTint[2] * 0.35
        ),
      };

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          varying vec3 vStyleObjNormal;
          `
        )
        .replace(
          '#include <begin_vertex>',
          /* glsl */ `
          #include <begin_vertex>
          vStyleObjNormal = normalize(position);
          `
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          uniform float uStyleBands;
          uniform float uStyleSphereBlend;
          uniform float uStyleRimStrength;
          uniform vec3 uStyleWarmShadow;
          varying vec3 vStyleObjNormal;
          `
        )
        .replace(
          '#include <opaque_fragment>',
          /* glsl */ `
          vec3 styleN = normalize(mix(normalize(normal), normalize(vStyleObjNormal), uStyleSphereBlend));
          vec3 styleV = normalize(vViewPosition);
          float styleLuma = dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));

          if (uStyleBands >= 2.0) {
            // Smoothstepped cel-band quantization (anime-cinematic / graphic-comic)
            float q = floor(styleLuma * uStyleBands + 0.35) / uStyleBands;
            float frac = fract(styleLuma * uStyleBands + 0.35);
            float softQ = q + smoothstep(0.42, 0.58, frac) / uStyleBands;
            float scaleQ = styleLuma > 0.0001 ? clamp(softQ, 0.06, 1.8) / styleLuma : 1.0;
            outgoingLight *= mix(1.0, scaleQ, 0.78);
          } else if (uStyleRimStrength > 0.001) {
            // Subtle ECR / painterly chromatic shadow lift & Fresnel figure-ground rim
            float shadowMask = 1.0 - smoothstep(0.02, 0.24, styleLuma);
            outgoingLight += uStyleWarmShadow * diffuseColor.rgb * shadowMask * 0.16;
            float rim = pow(1.0 - clamp(dot(styleN, styleV), 0.0, 1.0), 3.2);
            outgoingLight += diffuseColor.rgb * rim * uStyleRimStrength;
          }
          #include <opaque_fragment>
          `
        );
    },
  };
}

export function createPresetMaterialProfile(
  category: MaterialCategory,
  baseColor: string,
  overrides?: {
    id?: string;
    seed?: number;
    roughness?: number;
    metalness?: number;
    weathering?: MaterialProfile['weathering'];
    triplanar?: 'off' | 'object' | 'world';
    repeat?: [number, number];
  }
): MaterialProfile {
  const cal = DEFAULT_CATEGORY_CALIBRATIONS[category];
  return {
    id: overrides?.id ?? `${category}:${baseColor}`,
    seed: overrides?.seed ?? 101,
    base: {
      ...cal,
      baseColor,
      roughness: overrides?.roughness ?? cal.roughness,
      metalness: overrides?.metalness ?? cal.metalness,
      maps: {
        repeat: overrides?.repeat ?? [2, 2],
        triplanar: overrides?.triplanar ?? 'off',
      },
    },
    weathering: overrides?.weathering,
  };
}

const materialCache = new Map<string, THREE.MeshPhysicalMaterial>();

export interface CreateV6MaterialOptions {
  textureSize?: 128 | 256 | 512;
  hasVertexCurvature?: boolean;
  regionalSkinTint?: boolean;
  useProceduralTextures?: boolean;
}

/**
 * Unified Engine3D V6 material factory returning a cached `MeshPhysicalMaterial`
 * composed via `shaderPatchPipeline` so Penner SSS, hair anisotropy, weathering/triplanar,
 * and all 10 `StyleProfile`s layer cleanly with zero hook clobbering.
 */
export function createV6Material(
  profile: MaterialProfile,
  styleProfile?: StyleProfile,
  options: CreateV6MaterialOptions = {}
): THREE.MeshPhysicalMaterial {
  const style = styleProfile ?? resolveStyleProfile();
  const textureSize = options.textureSize ?? 256;
  const hasCurv = Boolean(options.hasVertexCurvature);
  const useTex = options.useProceduralTextures ?? (profile.base.category !== 'glass' && profile.base.category !== 'water');

  const key = [
    profile.id,
    profile.base.category,
    profile.base.baseColor,
    profile.base.roughness.toFixed(2),
    (profile.base.metalness ?? 0).toFixed(2),
    profile.weathering?.wearAmount ?? 0,
    profile.weathering?.dirtAmount ?? 0,
    profile.weathering?.wetness ?? 0,
    style.id,
    textureSize,
    hasCurv ? 1 : 0,
    useTex ? 1 : 0,
  ].join('|');

  const cached = materialCache.get(key);
  if (cached) return cached;

  const b = profile.base;
  const effectiveRough = Math.max(
    b.category === 'skin' ? style.skin.roughnessFloor : 0.03,
    b.roughness
  );

  const texBundle = useTex
    ? generateProceduralSurfaceTextures(
        b.category,
        effectiveRough,
        b.metalness ?? 0,
        profile.seed,
        textureSize
      )
    : null;

  const [repX, repY] = b.maps?.repeat ?? [2, 2];
  if (texBundle) {
    texBundle.albedo.repeat.set(repX, repY);
    texBundle.normalMap.repeat.set(repX, repY);
    texBundle.ormHeightMap.repeat.set(repX, repY);
  }

  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(b.baseColor),
    roughness: texBundle ? 1.0 : effectiveRough,
    metalness: b.metalness ?? 0.0,
    map: texBundle?.albedo ?? null,
    normalMap: texBundle?.normalMap ?? null,
    normalScale: new THREE.Vector2(
      b.category === 'skin' ? 0.35 * style.skin.poreStrength : 0.72 * style.microDetailIntensity,
      b.category === 'skin' ? 0.35 * style.skin.poreStrength : 0.72 * style.microDetailIntensity
    ),
    roughnessMap: texBundle?.ormHeightMap ?? null,
    aoMap: texBundle?.ormHeightMap ?? null,
    aoMapIntensity: texBundle ? 0.65 : 0.0,
    sheen: b.sheen?.intensity ?? 0,
    sheenColor: b.sheen ? new THREE.Color(b.sheen.color) : new THREE.Color('#FFFFFF'),
    sheenRoughness: b.sheen?.roughness ?? 0.6,
    clearcoat: b.clearcoat?.intensity ?? 0,
    clearcoatRoughness: b.clearcoat?.roughness ?? 0.1,
    iridescence: b.iridescence?.intensity ?? 0,
    iridescenceIOR: b.iridescence?.ior ?? 1.3,
    iridescenceThicknessRange: b.iridescence?.thicknessNm ?? [100, 400],
    transmission: b.transmission?.factor ?? 0,
    ior: b.transmission?.ior ?? 1.45,
    thickness: b.transmission?.thickness ?? 0,
  });

  if (b.category === 'skin') {
    shaderPatchPipeline.register(
      mat,
      createPennerSkinPatchHook({
        sssMode: style.skin.sssMode,
        sssTint: style.skin.sssTint,
        scatterRadius: b.subsurface?.scatterRadius ?? 0.85,
        poreStrength: style.skin.poreStrength,
        hasVertexCurvature: hasCurv,
        regionalTint: options.regionalSkinTint,
      })
    );
  }

  if (b.category === 'hair' || b.category === 'fur') {
    shaderPatchPipeline.register(
      mat,
      createHairAnisotropyPatchHook({
        primaryShift: b.anisotropy?.dualLobeShift?.[0] ?? -0.06,
        secondaryShift: b.anisotropy?.dualLobeShift?.[1] ?? 0.14,
        secondaryTint: b.sheen?.color ?? '#C28A5A',
        strength: b.category === 'hair' ? 0.65 : 0.35,
      })
    );
  }

  if (profile.weathering || (b.maps?.triplanar && b.maps.triplanar !== 'off')) {
    shaderPatchPipeline.register(
      mat,
      createWeatheringTriplanarPatchHook({
        weathering: profile.weathering,
        triplanar: b.maps?.triplanar,
        hasVertexCurvature: hasCurv,
      })
    );
  }

  shaderPatchPipeline.register(mat, createStyleAdapterPatchHook(style));

  materialCache.set(key, mat);
  return mat;
}

export function disposeV6MaterialCache(): number {
  let count = 0;
  for (const mat of materialCache.values()) {
    mat.dispose();
    count++;
  }
  materialCache.clear();
  return count;
}

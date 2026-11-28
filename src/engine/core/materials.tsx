import type React from 'react';
import { createContext, useContext, useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { OutlineLayer } from '../../schema/theme';
import {
  getContactShadowTexture,
  getProceduralSurfaceTexture,
  type SurfaceTextureKind,
} from './textures';

const ZERO_VEC3: [number, number, number] = [0, 0, 0];
const UNIT_REPEAT: [number, number] = [1, 1];
const DEFAULT_CONTACT_SHADOW_POS: [number, number, number] = [0, 0.018, 0];

/**
 * Sable-inspired Outline Weight Hierarchy multipliers.
 * Characters & hero props get crisp bold ink; distant environment gets whisper-thin or zero outlines.
 */
const OUTLINE_LAYER_SCALE: Record<OutlineLayer, number> = {
  hero: 1.0,
  prop: 0.68,
  environment: 0.34,
  none: 0.0,
};

export interface LightingMoodParams {
  shadowTint: string;
  shadowStrength: number;
  rimColor: string;
  rimIntensity: number;
  rimPower: number;
  outlineColor: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  volumetricOpacity: number;
}

export const DEFAULT_LIGHTING_MOOD: LightingMoodParams = {
  shadowTint: '#5B4538',
  shadowStrength: 0.28,
  rimColor: '#F7DFAD',
  rimIntensity: 0.32,
  rimPower: 3.0,
  outlineColor: '#241B16',
  fogColor: '#E5D5BC',
  fogNear: 16,
  fogFar: 52,
  volumetricOpacity: 0.2,
};

export const LightingMoodContext = createContext<LightingMoodParams>(DEFAULT_LIGHTING_MOOD);

export function useLightingMood(): LightingMoodParams {
  return useContext(LightingMoodContext);
}

/**
 * Shared 3-band crisp Cel-Shading / Toon Gradient DataTexture.
 */
let cachedToonGradient3: THREE.DataTexture | null = null;

export function getToonGradientMap(): THREE.DataTexture {
  if (cachedToonGradient3) {
    return cachedToonGradient3;
  }
  const data = new Uint8Array([
    102, 102, 102, 255,
    184, 184, 184, 255,
    252, 252, 252, 255,
  ]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  cachedToonGradient3 = tex;
  return tex;
}

export const OUTLINE_DARK_COLOR = '#1D1714';

const roundedBoxCache = new Map<string, RoundedBoxGeometry>();
const cylinderCache = new Map<string, THREE.CylinderGeometry>();
let cachedUnitPlaneGeo: THREE.PlaneGeometry | null = null;
const contactShadowMatCache = new Map<string, THREE.MeshBasicMaterial>();
const outlineMaterialCache = new Map<string, THREE.ShaderMaterial>();
const stylizedToonCache = new Map<string, THREE.MeshToonMaterial>();

export function getCachedRoundedBoxGeometry(
  w: number,
  h: number,
  d: number,
  smoothness: number,
  radius: number
): RoundedBoxGeometry {
  const key = `${w.toFixed(3)}_${h.toFixed(3)}_${d.toFixed(3)}_${smoothness}_${radius.toFixed(3)}`;
  let geo = roundedBoxCache.get(key);
  if (!geo) {
    geo = new RoundedBoxGeometry(w, h, d, smoothness, radius);
    roundedBoxCache.set(key, geo);
  }
  return geo;
}

export function getCachedCylinderGeometry(
  rt: number,
  rb: number,
  h: number,
  seg: number
): THREE.CylinderGeometry {
  const key = `${rt.toFixed(3)}_${rb.toFixed(3)}_${h.toFixed(3)}_${seg}`;
  let geo = cylinderCache.get(key);
  if (!geo) {
    geo = new THREE.CylinderGeometry(rt, rb, h, seg);
    cylinderCache.set(key, geo);
  }
  return geo;
}

function getSharedUnitPlaneGeometry(): THREE.PlaneGeometry {
  if (!cachedUnitPlaneGeo) {
    cachedUnitPlaneGeo = new THREE.PlaneGeometry(1, 1);
  }
  return cachedUnitPlaneGeo;
}

function getCachedContactShadowMaterial(opacity: number): THREE.MeshBasicMaterial | null {
  const tex = getContactShadowTexture();
  if (!tex) return null;
  const key = opacity.toFixed(2);
  let mat = contactShadowMatCache.get(key);
  if (!mat) {
    mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      opacity,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    contactShadowMatCache.set(key, mat);
  }
  return mat;
}

/**
 * Cleanly disposes all cached GPU geometries and materials (helpful for long batch render teardown).
 */
export function disposeEngineCaches(): void {
  for (const g of roundedBoxCache.values()) g.dispose();
  roundedBoxCache.clear();
  for (const g of cylinderCache.values()) g.dispose();
  cylinderCache.clear();
  if (cachedUnitPlaneGeo) {
    cachedUnitPlaneGeo.dispose();
    cachedUnitPlaneGeo = null;
  }
  for (const m of contactShadowMatCache.values()) m.dispose();
  contactShadowMatCache.clear();
  for (const m of outlineMaterialCache.values()) m.dispose();
  outlineMaterialCache.clear();
  for (const m of stylizedToonCache.values()) m.dispose();
  stylizedToonCache.clear();
}

/**
 * Cached Distance-Compensated Normal-Extruded Inverted-Hull Outline ShaderMaterial.
 * Supports smoothed-normal extrusion & atmospheric fog blending.
 */
export function getDistanceOutlineMaterial(
  thickness: number,
  outlineColor: string,
  fogColor: string,
  fogNear: number,
  fogFar: number
): THREE.ShaderMaterial {
  const key = `${thickness.toFixed(4)}_${outlineColor}_${fogColor}_${fogNear}_${fogFar}`;
  const existing = outlineMaterialCache.get(key);
  if (existing) return existing;

  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: true,
    uniforms: {
      uThickness: { value: thickness },
      uColor: { value: new THREE.Color(outlineColor) },
      uFogColor: { value: new THREE.Color(fogColor) },
      uFogNear: { value: fogNear },
      uFogFar: { value: fogFar },
    },
    vertexShader: /* glsl */ `
      uniform float uThickness;
      varying float vFogDepth;

      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        float dist = max(1.5, -mvPos.z);
        float distScale = clamp(dist * 0.14, 0.65, 2.05);
        vec3 extruded = position + normalize(normal) * (uThickness * distScale);
        vec4 finalMv = modelViewMatrix * vec4(extruded, 1.0);
        vFogDepth = -finalMv.z;
        gl_Position = projectionMatrix * finalMv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform vec3 uFogColor;
      uniform float uFogNear;
      uniform float uFogFar;
      varying float vFogDepth;

      void main() {
        float fogFactor = smoothstep(uFogNear, uFogFar, vFogDepth);
        vec3 col = mix(uColor, uFogColor, fogFactor);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  outlineMaterialCache.set(key, mat);
  return mat;
}

/**
 * Cached Stylized Chromatic Toon Material v3:
 * - 3-band MeshToonMaterial with warm/saturated chromatic shadow ramp (supports per-skin overrides)
 * - Soft highlight clamp (prevents light skin tones from blowing out to flat white in bright themes)
 * - Crisp banded Fresnel rim lighting
 */
export function getStylizedToonMaterial(opts: {
  color: string;
  emissive?: string;
  emissiveIntensity?: number;
  surfaceTexture?: SurfaceTextureKind;
  textureRepeat?: [number, number];
  mood: LightingMoodParams;
  shadowTintOverride?: string;
  shadowStrengthOverride?: number;
  highlightClamp?: number; // e.g. 0.90 for porcelain/fair skin, 0.97 default
  rimIntensityScale?: number;
}): THREE.MeshToonMaterial {
  const {
    color,
    emissive = '#000000',
    emissiveIntensity = 0,
    surfaceTexture = 'none',
    textureRepeat = UNIT_REPEAT,
    mood,
    shadowTintOverride,
    shadowStrengthOverride,
    highlightClamp = 0.96,
    rimIntensityScale = 1.0,
  } = opts;

  const effectiveShadowTint = shadowTintOverride ?? mood.shadowTint;
  const effectiveShadowStrength = shadowStrengthOverride ?? mood.shadowStrength;
  const effectiveRimIntensity = mood.rimIntensity * rimIntensityScale;

  const key = [
    color,
    emissive,
    emissiveIntensity.toFixed(2),
    surfaceTexture,
    textureRepeat[0].toFixed(2),
    textureRepeat[1].toFixed(2),
    effectiveShadowTint,
    effectiveShadowStrength.toFixed(2),
    mood.rimColor,
    effectiveRimIntensity.toFixed(2),
    mood.rimPower.toFixed(2),
    highlightClamp.toFixed(2),
  ].join('|');

  const cached = stylizedToonCache.get(key);
  if (cached) return cached;

  const map = getProceduralSurfaceTexture(surfaceTexture, textureRepeat[0], textureRepeat[1]);
  const mat = new THREE.MeshToonMaterial({
    color,
    gradientMap: getToonGradientMap(),
    ...(map ? { map } : {}),
    emissive: new THREE.Color(emissive),
    emissiveIntensity,
  });

  const shadowTintColor = new THREE.Color(effectiveShadowTint);
  const rimColor = new THREE.Color(mood.rimColor);

  mat.customProgramCacheKey = () => 'btd-stylized-toon-v3';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uShadowTint = { value: shadowTintColor };
    shader.uniforms.uShadowStrength = { value: effectiveShadowStrength };
    shader.uniforms.uRimColor = { value: rimColor };
    shader.uniforms.uRimIntensity = { value: effectiveRimIntensity };
    shader.uniforms.uRimPower = { value: mood.rimPower };
    shader.uniforms.uHighlightClamp = { value: highlightClamp };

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
        uniform float uHighlightClamp;
        `
      )
      .replace(
        '#include <dithering_fragment>',
        /* glsl */ `
        // Warm/chromatic shadow lift (prevents flat black/gray mud on medium-to-dark skin & props)
        float btdLuma = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));
        float btdShadowMask = 1.0 - smoothstep(0.05, 0.44, btdLuma);
        gl_FragColor.rgb = mix(
          gl_FragColor.rgb,
          max(gl_FragColor.rgb, uShadowTint * 0.62) + uShadowTint * 0.2,
          btdShadowMask * uShadowStrength
        );

        // Crisp stylized Fresnel Rim Light
        vec3 btdViewDir = normalize(vViewPosition);
        float btdNdotV = clamp(dot(normalize(normal), btdViewDir), 0.0, 1.0);
        float btdRimRaw = pow(1.0 - btdNdotV, uRimPower);
        float btdRimBand = smoothstep(0.4, 0.54, btdRimRaw);
        gl_FragColor.rgb += uRimColor * btdRimBand * uRimIntensity;

        // Soft highlight clamp (avoids pure #FFFFFF blow-out on fair skin in daylight themes)
        float maxCh = max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b));
        if (maxCh > uHighlightClamp) {
          float excess = maxCh - uHighlightClamp;
          float compressed = uHighlightClamp + excess / (1.0 + excess * 3.5);
          gl_FragColor.rgb *= compressed / maxCh;
        }

        #include <dithering_fragment>
        `
      );
  };

  stylizedToonCache.set(key, mat);
  return mat;
}

export interface OutlinedRoundedBoxProps {
  args: [number, number, number];
  radius?: number;
  smoothness?: number;
  color: string;
  outlineThickness?: number;
  outlineLayer?: OutlineLayer;
  outlineColor?: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  castShadow?: boolean;
  receiveShadow?: boolean;
  emissive?: string;
  emissiveIntensity?: number;
  surfaceTexture?: SurfaceTextureKind;
  textureRepeat?: [number, number];
  shadowTintOverride?: string;
  shadowStrengthOverride?: number;
  highlightClamp?: number;
  rimIntensityScale?: number;
}

export const OutlinedRoundedBox: React.FC<OutlinedRoundedBoxProps> = ({
  args,
  radius = 0.04,
  smoothness = 3,
  color,
  outlineThickness = 0.015,
  outlineLayer = 'hero',
  outlineColor,
  position = ZERO_VEC3,
  rotation = ZERO_VEC3,
  castShadow = true,
  receiveShadow = true,
  emissive = '#000000',
  emissiveIntensity = 0,
  surfaceTexture = 'none',
  textureRepeat = UNIT_REPEAT,
  shadowTintOverride,
  shadowStrengthOverride,
  highlightClamp,
  rimIntensityScale,
}) => {
  const [w, h, d] = args;
  const clampedRadius = Math.min(radius, Math.min(w, h, d) * 0.45);
  const mood = useLightingMood();
  const effectiveThickness = outlineThickness * OUTLINE_LAYER_SCALE[outlineLayer];
  const effectiveOutlineColor = outlineColor ?? mood.outlineColor;

  const mainGeo = useMemo(
    () => getCachedRoundedBoxGeometry(w, h, d, smoothness, clampedRadius),
    [w, h, d, smoothness, clampedRadius]
  );

  const [repX, repY] = textureRepeat;
  const mainMat = useMemo(
    () =>
      getStylizedToonMaterial({
        color,
        emissive,
        emissiveIntensity,
        surfaceTexture,
        textureRepeat: [repX, repY],
        mood,
        shadowTintOverride,
        shadowStrengthOverride,
        highlightClamp,
        rimIntensityScale,
      }),
    [
      color,
      emissive,
      emissiveIntensity,
      surfaceTexture,
      repX,
      repY,
      mood,
      shadowTintOverride,
      shadowStrengthOverride,
      highlightClamp,
      rimIntensityScale,
    ]
  );

  const outlineMat = useMemo(
    () =>
      effectiveThickness > 0.0005
        ? getDistanceOutlineMaterial(
            effectiveThickness,
            effectiveOutlineColor,
            mood.fogColor,
            mood.fogNear,
            mood.fogFar
          )
        : null,
    [effectiveThickness, effectiveOutlineColor, mood.fogColor, mood.fogNear, mood.fogFar]
  );

  return (
    <group position={position} rotation={rotation}>
      <mesh
        geometry={mainGeo}
        material={mainMat}
        castShadow={castShadow}
        receiveShadow={receiveShadow}
      />
      {outlineMat ? <mesh geometry={mainGeo} material={outlineMat} /> : null}
    </group>
  );
};

export interface OutlinedCylinderProps {
  args: [number, number, number, number?];
  color: string;
  outlineThickness?: number;
  outlineLayer?: OutlineLayer;
  outlineColor?: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  castShadow?: boolean;
  receiveShadow?: boolean;
  surfaceTexture?: SurfaceTextureKind;
  textureRepeat?: [number, number];
  shadowTintOverride?: string;
  shadowStrengthOverride?: number;
  highlightClamp?: number;
}

export const OutlinedCylinder: React.FC<OutlinedCylinderProps> = ({
  args,
  color,
  outlineThickness = 0.015,
  outlineLayer = 'hero',
  outlineColor,
  position = ZERO_VEC3,
  rotation = ZERO_VEC3,
  castShadow = true,
  receiveShadow = true,
  surfaceTexture = 'none',
  textureRepeat = UNIT_REPEAT,
  shadowTintOverride,
  shadowStrengthOverride,
  highlightClamp,
}) => {
  const [rt, rb, h, seg = 14] = args;
  const mood = useLightingMood();
  const effectiveThickness = outlineThickness * OUTLINE_LAYER_SCALE[outlineLayer];
  const effectiveOutlineColor = outlineColor ?? mood.outlineColor;

  const geo = useMemo(
    () => getCachedCylinderGeometry(rt, rb, h, seg),
    [rt, rb, h, seg]
  );

  const [repX, repY] = textureRepeat;
  const mainMat = useMemo(
    () =>
      getStylizedToonMaterial({
        color,
        surfaceTexture,
        textureRepeat: [repX, repY],
        mood,
        shadowTintOverride,
        shadowStrengthOverride,
        highlightClamp,
      }),
    [
      color,
      surfaceTexture,
      repX,
      repY,
      mood,
      shadowTintOverride,
      shadowStrengthOverride,
      highlightClamp,
    ]
  );

  const outlineMat = useMemo(
    () =>
      effectiveThickness > 0.0005
        ? getDistanceOutlineMaterial(
            effectiveThickness,
            effectiveOutlineColor,
            mood.fogColor,
            mood.fogNear,
            mood.fogFar
          )
        : null,
    [effectiveThickness, effectiveOutlineColor, mood.fogColor, mood.fogNear, mood.fogFar]
  );

  return (
    <group position={position} rotation={rotation}>
      <mesh
        geometry={geo}
        material={mainMat}
        castShadow={castShadow}
        receiveShadow={receiveShadow}
      />
      {outlineMat ? <mesh geometry={geo} material={outlineMat} /> : null}
    </group>
  );
};

/**
 * Grounded Contact Shadow / Ambient Occlusion disc sharing 1 singleton PlaneGeometry
 * and opacity-cached MeshBasicMaterial.
 */
export const ContactShadowDisc: React.FC<{
  position?: [number, number, number];
  radiusX?: number;
  radiusZ?: number;
  opacity?: number;
}> = ({
  position = DEFAULT_CONTACT_SHADOW_POS,
  radiusX = 0.55,
  radiusZ = 0.55,
  opacity = 0.65,
}) => {
  const geo = useMemo(() => getSharedUnitPlaneGeometry(), []);
  const mat = useMemo(() => getCachedContactShadowMaterial(opacity), [opacity]);
  if (!mat) return null;

  return (
    <mesh
      geometry={geo}
      material={mat}
      position={position}
      rotation={[-Math.PI / 2, 0, 0]}
      scale={[radiusX * 2, radiusZ * 2, 1]}
      renderOrder={1}
    />
  );
};

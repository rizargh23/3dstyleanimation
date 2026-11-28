import React, { createContext, useContext, useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
  getContactShadowTexture,
  getProceduralSurfaceTexture,
  SurfaceTextureKind,
} from './textures';

const ZERO_VEC3: [number, number, number] = [0, 0, 0];
const UNIT_REPEAT: [number, number] = [1, 1];
const DEFAULT_CONTACT_SHADOW_POS: [number, number, number] = [0, 0.018, 0];

/**
 * Active lighting mood context shared from LightingRig so stylized toon shaders
 * automatically harmonize chromatic shadow tints, Fresnel rim lighting, and outline fog.
 */
export interface LightingMoodParams {
  shadowTint: string;
  shadowStrength: number;
  rimColor: string;
  rimIntensity: number;
  rimPower: number;
  fogColor: string;
  fogNear: number;
  fogFar: number;
}

export const DEFAULT_LIGHTING_MOOD: LightingMoodParams = {
  shadowTint: '#1D2542',
  shadowStrength: 0.34,
  rimColor: '#FFC980',
  rimIntensity: 0.42,
  rimPower: 2.8,
  fogColor: '#1B2236',
  fogNear: 12,
  fogFar: 40,
};

export const LightingMoodContext = createContext<LightingMoodParams>(DEFAULT_LIGHTING_MOOD);

export function useLightingMood(): LightingMoodParams {
  return useContext(LightingMoodContext);
}

/**
 * Shared 3-band crisp Cel-Shading / Toon Gradient DataTexture.
 * Uses NearestFilter for bold 3-step documentary shadow/mid/lit bands.
 */
let cachedToonGradient3: THREE.DataTexture | null = null;

export function getToonGradientMap(): THREE.DataTexture {
  if (cachedToonGradient3) {
    return cachedToonGradient3;
  }
  const data = new Uint8Array([
    98, 98, 98, 255,
    182, 182, 182, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  cachedToonGradient3 = tex;
  return tex;
}

export const OUTLINE_DARK_COLOR = '#16110E';

/**
 * Global Geometry Caches to eliminate redundant GPU buffer allocations
 * across characters, props, rocks, and mounts.
 */
const roundedBoxCache = new Map<string, RoundedBoxGeometry>();
const cylinderCache = new Map<string, THREE.CylinderGeometry>();
let cachedUnitPlaneGeo: THREE.PlaneGeometry | null = null;
const contactShadowMatCache = new Map<string, THREE.MeshBasicMaterial>();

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
 * Cached Distance-Compensated Normal-Extruded Inverted-Hull Outline ShaderMaterial.
 * Keeps ink thickness uniform across foreground, midground, and background objects,
 * and fades naturally into scene fog instead of floating as pitch-black silhouettes.
 */
const outlineMaterialCache = new Map<string, THREE.ShaderMaterial>();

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
        float distScale = clamp(dist * 0.145, 0.68, 2.15);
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
 * Cached Stylized Chromatic Toon Material (3-band MeshToonMaterial enhanced with
 * chromatic shadow tinting + crisp Fresnel rim highlight via onBeforeCompile).
 */
const stylizedToonCache = new Map<string, THREE.MeshToonMaterial>();

export function getStylizedToonMaterial(opts: {
  color: string;
  emissive?: string;
  emissiveIntensity?: number;
  surfaceTexture?: SurfaceTextureKind;
  textureRepeat?: [number, number];
  mood: LightingMoodParams;
}): THREE.MeshToonMaterial {
  const {
    color,
    emissive = '#000000',
    emissiveIntensity = 0,
    surfaceTexture = 'none',
    textureRepeat = UNIT_REPEAT,
    mood,
  } = opts;

  const key = [
    color,
    emissive,
    emissiveIntensity.toFixed(2),
    surfaceTexture,
    textureRepeat[0].toFixed(2),
    textureRepeat[1].toFixed(2),
    mood.shadowTint,
    mood.shadowStrength.toFixed(2),
    mood.rimColor,
    mood.rimIntensity.toFixed(2),
    mood.rimPower.toFixed(2),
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

  const shadowTintColor = new THREE.Color(mood.shadowTint);
  const rimColor = new THREE.Color(mood.rimColor);
  const shadowStrength = mood.shadowStrength;
  const rimIntensity = mood.rimIntensity;
  const rimPower = mood.rimPower;

  mat.customProgramCacheKey = () => 'btd-stylized-toon-v2';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uShadowTint = { value: shadowTintColor };
    shader.uniforms.uShadowStrength = { value: shadowStrength };
    shader.uniforms.uRimColor = { value: rimColor };
    shader.uniforms.uRimIntensity = { value: rimIntensity };
    shader.uniforms.uRimPower = { value: rimPower };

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
        float btdShadowMask = 1.0 - smoothstep(0.06, 0.42, btdLuma);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, max(gl_FragColor.rgb, uShadowTint * 0.65) + uShadowTint * 0.22, btdShadowMask * uShadowStrength);

        vec3 btdViewDir = normalize(vViewPosition);
        float btdNdotV = clamp(dot(normalize(normal), btdViewDir), 0.0, 1.0);
        float btdRimRaw = pow(1.0 - btdNdotV, uRimPower);
        float btdRimBand = smoothstep(0.38, 0.52, btdRimRaw);
        gl_FragColor.rgb += uRimColor * btdRimBand * uRimIntensity;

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
  outlineColor?: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  castShadow?: boolean;
  receiveShadow?: boolean;
  emissive?: string;
  emissiveIntensity?: number;
  surfaceTexture?: SurfaceTextureKind;
  textureRepeat?: [number, number];
}

export const OutlinedRoundedBox: React.FC<OutlinedRoundedBoxProps> = ({
  args,
  radius = 0.04,
  smoothness = 3,
  color,
  outlineThickness = 0.015,
  outlineColor = OUTLINE_DARK_COLOR,
  position = ZERO_VEC3,
  rotation = ZERO_VEC3,
  castShadow = true,
  receiveShadow = true,
  emissive = '#000000',
  emissiveIntensity = 0,
  surfaceTexture = 'none',
  textureRepeat = UNIT_REPEAT,
}) => {
  const [w, h, d] = args;
  const clampedRadius = Math.min(radius, Math.min(w, h, d) * 0.45);
  const mood = useLightingMood();

  const mainGeo = useMemo(
    () => getCachedRoundedBoxGeometry(w, h, d, smoothness, clampedRadius),
    [w, h, d, smoothness, clampedRadius]
  );

  const mainMat = useMemo(
    () =>
      getStylizedToonMaterial({
        color,
        emissive,
        emissiveIntensity,
        surfaceTexture,
        textureRepeat,
        mood,
      }),
    [
      color,
      emissive,
      emissiveIntensity,
      surfaceTexture,
      textureRepeat[0],
      textureRepeat[1],
      mood.shadowTint,
      mood.shadowStrength,
      mood.rimColor,
      mood.rimIntensity,
      mood.rimPower,
    ]
  );

  const outlineMat = useMemo(
    () =>
      outlineThickness > 0
        ? getDistanceOutlineMaterial(
            outlineThickness,
            outlineColor,
            mood.fogColor,
            mood.fogNear,
            mood.fogFar
          )
        : null,
    [outlineThickness, outlineColor, mood.fogColor, mood.fogNear, mood.fogFar]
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
  outlineColor?: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  castShadow?: boolean;
  receiveShadow?: boolean;
  surfaceTexture?: SurfaceTextureKind;
  textureRepeat?: [number, number];
}

export const OutlinedCylinder: React.FC<OutlinedCylinderProps> = ({
  args,
  color,
  outlineThickness = 0.015,
  outlineColor = OUTLINE_DARK_COLOR,
  position = ZERO_VEC3,
  rotation = ZERO_VEC3,
  castShadow = true,
  receiveShadow = true,
  surfaceTexture = 'none',
  textureRepeat = UNIT_REPEAT,
}) => {
  const [rt, rb, h, seg = 12] = args;
  const mood = useLightingMood();

  const geo = useMemo(
    () => getCachedCylinderGeometry(rt, rb, h, seg),
    [rt, rb, h, seg]
  );

  const mainMat = useMemo(
    () =>
      getStylizedToonMaterial({
        color,
        surfaceTexture,
        textureRepeat,
        mood,
      }),
    [
      color,
      surfaceTexture,
      textureRepeat[0],
      textureRepeat[1],
      mood.shadowTint,
      mood.shadowStrength,
      mood.rimColor,
      mood.rimIntensity,
      mood.rimPower,
    ]
  );

  const outlineMat = useMemo(
    () =>
      outlineThickness > 0
        ? getDistanceOutlineMaterial(
            outlineThickness,
            outlineColor,
            mood.fogColor,
            mood.fogNear,
            mood.fogFar
          )
        : null,
    [outlineThickness, outlineColor, mood.fogColor, mood.fogNear, mood.fogFar]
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
 * and opacity-cached MeshBasicMaterial (zero per-entity GPU buffer churn).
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
  opacity = 0.72,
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

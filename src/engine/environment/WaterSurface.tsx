import type React from 'react';
import { useEffect, useLayoutEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { WaterBodySpec } from '../../schema/quality';
import { useLightingMood } from '../core/materials';

const DEFAULT_WATER_SPEC: Required<
  Pick<
    WaterBodySpec,
    | 'position'
    | 'width'
    | 'depth'
    | 'color'
    | 'deepColor'
    | 'foamColor'
    | 'waveHeight'
    | 'waveSpeed'
    | 'flowDirection'
    | 'enablePlanarReflection'
    | 'reflectionOpacity'
  >
> = {
  position: [0, -0.35, 0],
  width: 64,
  depth: 64,
  color: '#3D84A1',
  deepColor: '#193C5A',
  foamColor: '#EAF4FA',
  waveHeight: 0.18,
  waveSpeed: 1.05,
  flowDirection: [0.82, 0.57],
  enablePlanarReflection: false,
  reflectionOpacity: 0.3,
};

// Shared wave frequency constants so CPU vessel bobbing & GPU vertex shader match 1:1
const WAVE_PRIMARY_FREQ = 0.42;
const WAVE_SECONDARY_FREQ = 0.67;
const WAVE_CHOP_FREQ = 1.18;

function normalizeFlow(dir: [number, number]): [number, number] {
  const len = Math.hypot(dir[0], dir[1]);
  if (len <= 1e-6) return [0.82, 0.57];
  return [dir[0] / len, dir[1] / len];
}

/**
 * Pure deterministic wave surface height sampler (Node/Vitest safe — zero WebGL required).
 * Matches the GLSL dual Gerstner-like wave displacement inside `<WaterSurface />` exactly
 * so ships, boats, and floating debris pitch & bob realistically on the water surface.
 */
export function getWaterWaveHeight(
  x: number,
  z: number,
  timeSec: number,
  spec: WaterBodySpec = DEFAULT_WATER_SPEC
): number {
  const baseY = spec.position?.[1] ?? DEFAULT_WATER_SPEC.position[1];
  const waveHeight = spec.waveHeight ?? DEFAULT_WATER_SPEC.waveHeight;
  const waveSpeed = spec.waveSpeed ?? DEFAULT_WATER_SPEC.waveSpeed;
  const [fx, fz] = normalizeFlow(spec.flowDirection ?? DEFAULT_WATER_SPEC.flowDirection);
  const perpX = -fz;
  const perpZ = fx;

  const t = timeSec * waveSpeed;
  const p1 = (x * fx + z * fz) * WAVE_PRIMARY_FREQ + t * 1.45;
  const p2 = (x * perpX + z * perpZ) * WAVE_SECONDARY_FREQ - t * 1.15;
  const p3 = (x * (fx * 0.6 - fz * 0.8) + z * (fx * 0.8 + fz * 0.6)) * WAVE_CHOP_FREQ + t * 2.05;

  const wave1 = Math.sin(p1) * 0.58;
  const wave2 = Math.sin(p2) * 0.28;
  const wave3 = Math.cos(p3) * 0.14;

  return baseY + (wave1 + wave2 + wave3) * waveHeight;
}

const WATER_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uWaveHeight;
  uniform float uWaveSpeed;
  uniform vec2 uFlowDir;
  uniform vec2 uSize;

  varying vec3 vWorldPos;
  varying vec3 vNormalWorld;
  varying vec2 vUv;
  varying float vCrest;
  varying float vFogDepth;

  float sampleWave(vec2 xz, float t) {
    vec2 f = normalize(uFlowDir);
    vec2 p = vec2(-f.y, f.x);
    vec2 d3 = vec2(f.x * 0.6 - f.y * 0.8, f.x * 0.8 + f.y * 0.6);

    float p1 = dot(xz, f) * ${WAVE_PRIMARY_FREQ.toFixed(2)} + t * 1.45;
    float p2 = dot(xz, p) * ${WAVE_SECONDARY_FREQ.toFixed(2)} - t * 1.15;
    float p3 = dot(xz, d3) * ${WAVE_CHOP_FREQ.toFixed(2)} + t * 2.05;

    return (sin(p1) * 0.58 + sin(p2) * 0.28 + cos(p3) * 0.14) * uWaveHeight;
  }

  void main() {
    vUv = uv;
    float t = uTime * uWaveSpeed;

    vec4 baseWorld = modelMatrix * vec4(position, 1.0);
    float h = sampleWave(baseWorld.xz, t);

    // Analytic-style finite-difference normal in world XZ for smooth specular & Fresnel
    float eps = 0.28;
    float hL = sampleWave(baseWorld.xz - vec2(eps, 0.0), t);
    float hR = sampleWave(baseWorld.xz + vec2(eps, 0.0), t);
    float hD = sampleWave(baseWorld.xz - vec2(0.0, eps), t);
    float hU = sampleWave(baseWorld.xz + vec2(0.0, eps), t);
    vec3 nWorld = normalize(vec3(hL - hR, 2.0 * eps, hD - hU));

    vec3 displaced = position + vec3(0.0, h, 0.0);
    vec4 worldPos = modelMatrix * vec4(displaced, 1.0);
    vec4 mvPos = viewMatrix * worldPos;

    vWorldPos = worldPos.xyz;
    vNormalWorld = nWorld;
    vCrest = clamp((h / max(0.001, uWaveHeight)) * 0.5 + 0.5, 0.0, 1.0);
    vFogDepth = -mvPos.z;

    gl_Position = projectionMatrix * mvPos;
  }
`;

const WATER_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uWaveSpeed;
  uniform vec3 uShallowColor;
  uniform vec3 uDeepColor;
  uniform vec3 uFoamColor;
  uniform vec3 uRimColor;
  uniform vec3 uFogColor;
  uniform float uFogNear;
  uniform float uFogFar;
  uniform float uOpacity;
  uniform float uReflectionBoost;
  uniform vec3 uSunDir;

  varying vec3 vWorldPos;
  varying vec3 vNormalWorld;
  varying vec2 vUv;
  varying float vCrest;
  varying float vFogDepth;

  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(uSunDir);
    vec3 H = normalize(L + V);

    // Shallow-to-deep gradient modulated by wave crests and distance from center
    float radial = clamp(length(vUv - 0.5) * 2.0, 0.0, 1.0);
    float shallowFactor = clamp(vCrest * 0.62 + smoothstep(0.65, 1.0, radial) * 0.38, 0.0, 1.0);
    vec3 waterCol = mix(uDeepColor, uShallowColor, shallowFactor);

    // Stylized Fresnel sky highlight
    float fresnel = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.0);
    waterCol = mix(waterCol, uRimColor, clamp(fresnel * (0.42 + uReflectionBoost), 0.0, 0.78));

    // Crisp cel-styled sun specular glint
    float specRaw = max(dot(N, H), 0.0);
    float specGlint = smoothstep(0.92, 0.965, pow(specRaw, 22.0));
    float specHalo = smoothstep(0.68, 0.85, pow(specRaw, 12.0)) * 0.18;
    waterCol += uRimColor * (specGlint * 0.72 + specHalo);

    // Animated shoreline foam lace + high-crest whitecaps
    float t = uTime * uWaveSpeed;
    float edgeDist = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
    float shoreNoise =
      sin(vWorldPos.x * 1.1 + t * 1.2) * 0.012 +
      cos(vWorldPos.z * 1.35 - t * 0.9) * 0.01;
    float shoreBand = 1.0 - smoothstep(0.0, 0.065 + shoreNoise, edgeDist);
    float shoreLace = shoreBand * smoothstep(0.32, 0.66, sin(edgeDist * 115.0 - t * 3.2) * 0.5 + 0.5);

    float ripplePattern = sin(vWorldPos.x * 1.7 + vWorldPos.z * 1.1 + t * 1.6) * 0.5 + 0.5;
    float crestFoam = smoothstep(0.76, 0.94, vCrest) * smoothstep(0.42, 0.72, ripplePattern) * 0.68;

    float foamMask = clamp(shoreLace * 0.85 + crestFoam, 0.0, 1.0);
    waterCol = mix(waterCol, uFoamColor, foamMask);

    // Atmospheric fog blend to match lighting mood horizon
    float fogFactor = smoothstep(uFogNear, uFogFar, vFogDepth);
    waterCol = mix(waterCol, uFogColor, fogFactor);

    float alpha = mix(uOpacity, 1.0, foamMask * 0.45);
    gl_FragColor = vec4(waterCol, alpha);
  }
`;

export interface WaterSurfaceProps {
  spec: WaterBodySpec;
  timeSec: number;
  sunDirection?: [number, number, number];
}

/**
 * Deterministic Animated Stylized Water Surface (Engine3D v4.0).
 * Custom GLSL dual Gerstner-like wave shader with shallow-to-deep gradient,
 * animated shoreline foam lace, Fresnel sky highlight, and sun specular glint.
 */
export const WaterSurface: React.FC<WaterSurfaceProps> = ({
  spec,
  timeSec,
  sunDirection = [0.42, 0.78, -0.46],
}) => {
  const mood = useLightingMood();
  const width = spec.width ?? DEFAULT_WATER_SPEC.width;
  const depth = spec.depth ?? DEFAULT_WATER_SPEC.depth;
  const position = spec.position ?? DEFAULT_WATER_SPEC.position;
  const waveHeight = spec.waveHeight ?? DEFAULT_WATER_SPEC.waveHeight;
  const waveSpeed = spec.waveSpeed ?? DEFAULT_WATER_SPEC.waveSpeed;
  const [fx, fz] = normalizeFlow(spec.flowDirection ?? DEFAULT_WATER_SPEC.flowDirection);

  const shallowColor = spec.color ?? DEFAULT_WATER_SPEC.color;
  const deepColor = spec.deepColor ?? DEFAULT_WATER_SPEC.deepColor;
  const foamColor = spec.foamColor ?? DEFAULT_WATER_SPEC.foamColor;
  const reflectionBoost = spec.enablePlanarReflection
    ? (spec.reflectionOpacity ?? DEFAULT_WATER_SPEC.reflectionOpacity)
    : 0;

  const geometry = useMemo(() => {
    const segX = Math.max(24, Math.min(96, Math.round(width * 1.15)));
    const segZ = Math.max(24, Math.min(96, Math.round(depth * 1.15)));
    const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
    geo.rotateX(-Math.PI / 2);
    return geo;
  }, [width, depth]);

  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: true,
      uniforms: {
        uTime: { value: 0 },
        uWaveHeight: { value: DEFAULT_WATER_SPEC.waveHeight },
        uWaveSpeed: { value: DEFAULT_WATER_SPEC.waveSpeed },
        uFlowDir: { value: new THREE.Vector2(0.82, 0.57) },
        uSize: { value: new THREE.Vector2(DEFAULT_WATER_SPEC.width, DEFAULT_WATER_SPEC.depth) },
        uShallowColor: { value: new THREE.Color(DEFAULT_WATER_SPEC.color) },
        uDeepColor: { value: new THREE.Color(DEFAULT_WATER_SPEC.deepColor) },
        uFoamColor: { value: new THREE.Color(DEFAULT_WATER_SPEC.foamColor) },
        uRimColor: { value: new THREE.Color('#F7DFAD') },
        uFogColor: { value: new THREE.Color('#E5D5BC') },
        uFogNear: { value: 16 },
        uFogFar: { value: 52 },
        uOpacity: { value: 0.9 },
        uReflectionBoost: { value: 0 },
        uSunDir: { value: new THREE.Vector3(0.42, 0.78, -0.46).normalize() },
      },
      vertexShader: WATER_VERTEX_SHADER,
      fragmentShader: WATER_FRAGMENT_SHADER,
    });
  }, []);

  // Deterministic uniform updates strictly inside useLayoutEffect (zero useFrame)
  useLayoutEffect(() => {
    const u = material.uniforms;
    u.uTime.value = timeSec;
    u.uWaveHeight.value = waveHeight;
    u.uWaveSpeed.value = waveSpeed;
    (u.uFlowDir.value as THREE.Vector2).set(fx, fz);
    (u.uSize.value as THREE.Vector2).set(width, depth);
    (u.uShallowColor.value as THREE.Color).set(shallowColor);
    (u.uDeepColor.value as THREE.Color).set(deepColor);
    (u.uFoamColor.value as THREE.Color).set(foamColor);
    (u.uRimColor.value as THREE.Color).set(mood.rimColor);
    (u.uFogColor.value as THREE.Color).set(mood.fogColor);
    u.uFogNear.value = mood.fogNear;
    u.uFogFar.value = mood.fogFar;
    u.uReflectionBoost.value = reflectionBoost;
    (u.uSunDir.value as THREE.Vector3)
      .set(sunDirection[0], sunDirection[1], sunDirection[2])
      .normalize();
  }, [
    material,
    timeSec,
    waveHeight,
    waveSpeed,
    fx,
    fz,
    width,
    depth,
    shallowColor,
    deepColor,
    foamColor,
    mood.rimColor,
    mood.fogColor,
    mood.fogNear,
    mood.fogFar,
    reflectionBoost,
    sunDirection,
  ]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  useEffect(() => {
    return () => {
      material.dispose();
    };
  }, [material]);

  return (
    <group position={[position[0], position[1], position[2]]}>
      <mesh geometry={geometry} material={material} receiveShadow />
    </group>
  );
};

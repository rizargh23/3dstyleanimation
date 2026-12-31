import type React from 'react';
import { useEffect, useLayoutEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { GodRaysSpec } from '../../schema/quality';
import { clamp, createRng, hashString } from './prng';
import { getGlowHaloTexture } from './textures';

interface ShaftConfig {
  yaw: number;
  pitch: number;
  widthTop: number;
  widthBottom: number;
  lengthScale: number;
  phase: number;
  speed: number;
  weight: number;
}

const DEFAULT_TARGET: [number, number, number] = [0, 0, 0];

/**
 * Deterministic Fresnel-faded additive volumetric god rays (4–7 fanned shafts).
 * Zero useFrame(), zero Math.random(). Shimmer is driven purely by `timeSec`.
 */
export const VolumetricGodRays: React.FC<{
  spec: GodRaysSpec;
  timeSec?: number;
}> = ({ spec, timeSec = 0 }) => {
  const {
    position,
    target = DEFAULT_TARGET,
    color = '#FFE5B4',
    intensity = 0.42,
    rayCount = 5,
    length = 14,
    spread = 0.55,
  } = spec;

  const clampedCount = Math.round(clamp(rayCount, 4, 7));

  const groupQuaternion = useMemo(() => {
    const start = new THREE.Vector3(position[0], position[1], position[2]);
    const end = new THREE.Vector3(target[0], target[1], target[2]);
    const dir = end.sub(start);
    if (dir.lengthSq() < 0.0001) {
      dir.set(0, -1, 0);
    } else {
      dir.normalize();
    }
    const q = new THREE.Quaternion();
    q.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
    return q;
  }, [position, target]);

  const shafts = useMemo<ShaftConfig[]>(() => {
    const seed = hashString(`btd-godrays-${position.join(',')}-${target.join(',')}-${clampedCount}`);
    const rng = createRng(seed);
    const list: ShaftConfig[] = [];
    for (let i = 0; i < clampedCount; i++) {
      const t = clampedCount === 1 ? 0 : i / (clampedCount - 1) - 0.5;
      list.push({
        yaw: t * spread + (rng() - 0.5) * 0.14,
        pitch: (rng() - 0.5) * spread * 0.5,
        widthTop: 0.32 + rng() * 0.28,
        widthBottom: 1.55 + rng() * 1.45,
        lengthScale: 0.84 + rng() * 0.32,
        phase: rng() * Math.PI * 2,
        speed: 0.45 + rng() * 0.45,
        weight: 0.65 + rng() * 0.45,
      });
    }
    return list;
  }, [position, target, clampedCount, spread]);

  const shaftGeometries = useMemo(() => {
    return shafts.map((s) => {
      const h = length * s.lengthScale;
      const geo = new THREE.CylinderGeometry(s.widthTop, s.widthBottom, h, 14, 1, true);
      geo.translate(0, -h * 0.5, 0);
      return geo;
    });
  }, [shafts, length]);

  const baseMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uColor: { value: new THREE.Color(color) },
        uOpacity: { value: clamp(intensity, 0, 1.5) },
        uTime: { value: 0 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewPos;
        void main() {
          vUv = uv;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mvPos.xyz;
          vNormalView = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uOpacity;
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewPos;

        void main() {
          vec3 viewDir = normalize(vViewPos);
          float ndv = abs(dot(normalize(vNormalView), viewDir));
          float edgeFade = pow(ndv, 1.85);
          float topFade = smoothstep(1.0, 0.78, vUv.y);
          float bottomFade = smoothstep(0.0, 0.55, vUv.y);
          float shimmer = 0.88 + 0.12 * sin(uTime * 0.9 + vUv.x * 12.56637);
          float alpha = edgeFade * topFade * bottomFade * uOpacity * shimmer;
          gl_FragColor = vec4(uColor * alpha, alpha);
        }
      `,
    });
  }, [color, intensity]);

  const shaftMaterials = useMemo(() => {
    return shafts.map((s) => {
      const m = baseMaterial.clone();
      m.uniforms.uColor = { value: new THREE.Color(color) };
      m.uniforms.uOpacity = { value: clamp(intensity * s.weight * 0.42, 0, 1) };
      m.uniforms.uTime = { value: s.phase };
      return m;
    });
  }, [baseMaterial, shafts, color, intensity]);

  useLayoutEffect(() => {
    for (let i = 0; i < shaftMaterials.length; i++) {
      const s = shafts[i];
      const mat = shaftMaterials[i];
      mat.uniforms.uColor.value.set(color);
      mat.uniforms.uOpacity.value = clamp(intensity * s.weight * 0.42, 0, 1);
      mat.uniforms.uTime.value = timeSec * s.speed + s.phase;
    }
  }, [shaftMaterials, shafts, color, intensity, timeSec]);

  useEffect(() => {
    return () => {
      for (const geo of shaftGeometries) geo.dispose();
    };
  }, [shaftGeometries]);

  useEffect(() => {
    return () => {
      baseMaterial.dispose();
    };
  }, [baseMaterial]);

  useEffect(() => {
    return () => {
      for (const m of shaftMaterials) m.dispose();
    };
  }, [shaftMaterials]);

  return (
    <group position={position} quaternion={groupQuaternion} renderOrder={4}>
      {shafts.map((s, idx) => (
        <mesh
          key={idx}
          geometry={shaftGeometries[idx]}
          material={shaftMaterials[idx]}
          rotation={[s.pitch, 0, s.yaw]}
          frustumCulled={false}
        />
      ))}
    </group>
  );
};

/**
 * Lightweight radial CanvasTexture AdditiveBlending billboard halo for oil lanterns,
 * torches, glowing windows, and tech engines.
 */
export const EmissiveBloomHalo: React.FC<{
  position: [number, number, number];
  color?: string;
  size?: number;
  intensity?: number;
  timeSec?: number;
}> = ({ position, color = '#FFD28A', size = 1.6, intensity = 0.65, timeSec = 0 }) => {
  const texture = useMemo(() => getGlowHaloTexture(), []);
  const pulse = 0.94 + Math.sin(timeSec * 2.8 + position[0] * 1.7 + position[2] * 2.3) * 0.06;

  if (!texture) return null;

  return (
    <sprite
      position={position}
      scale={[size * pulse, size * pulse, 1]}
      renderOrder={5}
    >
      <spriteMaterial
        map={texture}
        color={color}
        transparent
        opacity={clamp(intensity * pulse, 0, 1)}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </sprite>
  );
};

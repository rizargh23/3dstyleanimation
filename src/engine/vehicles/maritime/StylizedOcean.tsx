import type React from 'react';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';

let cachedOceanPlane: THREE.PlaneGeometry | null = null;
function getOceanGeometry(): THREE.PlaneGeometry {
  if (!cachedOceanPlane) {
    cachedOceanPlane = new THREE.PlaneGeometry(140, 140, 96, 96);
    cachedOceanPlane.rotateX(-Math.PI / 2);
  }
  return cachedOceanPlane;
}

/**
 * Stylized Cel-Shaded Procedural Ocean (v3.2 — 100% Deterministic via timeSec).
 * Renders multi-wave displaced geometry with stepped 3-band cel-shaded water tones,
 * crisp specular crest highlights, and atmospheric horizon fog blending.
 */
export const StylizedOceanSurface: React.FC<{
  timeSec: number;
  deepColor?: string;
  midColor?: string;
  crestColor?: string;
  fogColor?: string;
  waveHeight?: number;
  scrollSpeed?: number;
  y?: number;
}> = ({
  timeSec,
  deepColor = '#14324C',
  midColor = '#1F4E73',
  crestColor = '#93C7DE',
  fogColor = '#5E7C94',
  waveHeight = 0.22,
  scrollSpeed = 1.6,
  y = 0,
}) => {
  const geo = useMemo(() => getOceanGeometry(), []);

  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uWaveHeight: { value: waveHeight },
        uDeepColor: { value: new THREE.Color(deepColor) },
        uMidColor: { value: new THREE.Color(midColor) },
        uCrestColor: { value: new THREE.Color(crestColor) },
        uFogColor: { value: new THREE.Color(fogColor) },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uWaveHeight;
        varying float vWave;
        varying float vDist;
        varying vec2 vWorldXZ;

        void main() {
          vec3 pos = position;
          float w1 = sin(pos.x * 0.42 + uTime * 1.45 + pos.z * 0.25);
          float w2 = cos(pos.z * 0.56 - uTime * 1.9 + pos.x * 0.18) * 0.65;
          float w3 = sin((pos.x - pos.z) * 0.85 + uTime * 2.4) * 0.35;
          float h = (w1 + w2 + w3) * 0.5;
          pos.y += h * uWaveHeight;
          vWave = h;
          vWorldXZ = pos.xz;
          vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
          vDist = -mvPos.z;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uDeepColor;
        uniform vec3 uMidColor;
        uniform vec3 uCrestColor;
        uniform vec3 uFogColor;
        varying float vWave;
        varying float vDist;
        varying vec2 vWorldXZ;

        void main() {
          // 3-band stylized cel-shaded water luminance
          vec3 col = uDeepColor;
          if (vWave > 0.08) {
            col = uMidColor;
          }
          // Crisp white-teal stylized specular foam crests
          float ripple = sin(vWorldXZ.x * 1.4 + vWorldXZ.y * 0.9 + uTime * 2.1);
          if (vWave > 0.58 && ripple > 0.25) {
            col = uCrestColor;
          } else if (vWave > 0.78) {
            col = mix(uCrestColor, vec3(0.92, 0.96, 0.98), 0.55);
          }

          float fog = smoothstep(22.0, 74.0, vDist);
          col = mix(col, uFogColor, fog);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }, [deepColor, midColor, crestColor, fogColor, waveHeight]);

  // Update deterministic uTime uniform cleanly without useFrame()
  material.uniforms.uTime.value = timeSec * scrollSpeed;

  useEffect(() => {
    return () => {
      material.dispose();
    };
  }, [material]);

  return <mesh geometry={geo} material={material} position={[0, y, 0]} receiveShadow />;
};

/**
 * Stylized Bow Wake V-Chevron & Trailing White Foam Ribbon behind moving naval vessels.
 */
export const VesselBowWake: React.FC<{
  timeSec: number;
  length?: number;
  beam?: number;
  position?: [number, number, number];
}> = ({ timeSec, length = 5.5, beam = 1.4, position = [0, 0.06, 0] }) => {
  const pulse = 1 + Math.sin(timeSec * 5.2) * 0.06;
  const wakeGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, -length * 0.45);
    shape.lineTo(beam * 1.65, length * 0.95);
    shape.lineTo(beam * 1.2, length * 0.95);
    shape.lineTo(0, -length * 0.25);
    shape.lineTo(-beam * 1.2, length * 0.95);
    shape.lineTo(-beam * 1.65, length * 0.95);
    shape.closePath();
    const g = new THREE.ShapeGeometry(shape);
    g.rotateX(Math.PI / 2);
    return g;
  }, [length, beam]);

  const sternFoamGeo = useMemo(() => {
    const g = new THREE.PlaneGeometry(beam * 0.72, length * 0.95);
    g.rotateX(-Math.PI / 2);
    return g;
  }, [beam, length]);

  return (
    <group position={position}>
      {/* V-shaped cel-shaded bow wake */}
      <mesh geometry={wakeGeo} scale={[pulse, 1, 1]} renderOrder={2}>
        <meshBasicMaterial
          color="#E4F2F8"
          transparent
          opacity={0.72}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
      {/* Trailing churned stern foam ribbon */}
      <mesh geometry={sternFoamGeo} position={[0, -0.01, length * 0.58]} scale={[1 / pulse, 1, 1]} renderOrder={2}>
        <meshBasicMaterial color="#CFE8F4" transparent opacity={0.48} depthWrite={false} />
      </mesh>
    </group>
  );
};

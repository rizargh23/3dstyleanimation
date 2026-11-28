import type React from 'react';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useLightingMood } from '../core/materials';

/**
 * Super-lightweight Fake Volumetric Light Cone (1 draw call, zero raymarching).
 * Smooth Fresnel edge falloff + longitudinal fade-out with AdditiveBlending.
 * Automatically adapts opacity to the active Theme Color Script (`mood.volumetricOpacity`).
 */
export const VolumetricLightCone: React.FC<{
  position?: [number, number, number];
  rotation?: [number, number, number];
  length?: number;
  radius?: number;
  color?: string;
  opacityMultiplier?: number;
}> = ({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  length = 2.6,
  radius = 0.65,
  color = '#FFE0A3',
  opacityMultiplier = 1.0,
}) => {
  const mood = useLightingMood();
  const effectiveOpacity = mood.volumetricOpacity * opacityMultiplier;

  const geo = useMemo(() => {
    const g = new THREE.ConeGeometry(radius, length, 24, 1, true);
    // Shift apex to origin and extend down along -Y so mounting onto a lamp/flashlight is intuitive
    g.translate(0, -length * 0.5, 0);
    return g;
  }, [radius, length]);

  const mat = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: new THREE.Color(color) },
        uOpacity: { value: effectiveOpacity },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        void main() {
          vUv = uv;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormalView = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        void main() {
          // Soft Fresnel edge fade so cone sides never look hard-edged
          float edge = pow(abs(dot(normalize(vNormalView), normalize(vViewDir))), 1.45);
          // Longitudinal fade: bright near emitter (vUv.y = 1), fades to 0 at beam end (vUv.y = 0)
          float lengthFade = smoothstep(0.0, 0.85, vUv.y) * smoothstep(1.0, 0.92, vUv.y);
          float alpha = edge * lengthFade * uOpacity;
          gl_FragColor = vec4(uColor, alpha);
        }
      `,
    });
  }, [color, effectiveOpacity]);

  useEffect(() => {
    return () => {
      geo.dispose();
      mat.dispose();
    };
  }, [geo, mat]);

  if (effectiveOpacity < 0.015) return null;

  return (
    <mesh
      geometry={geo}
      material={mat}
      position={position}
      rotation={rotation}
      renderOrder={4}
    />
  );
};

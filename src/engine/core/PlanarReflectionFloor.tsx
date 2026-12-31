import { useThree } from '@react-three/fiber';
import type React from 'react';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { clamp } from './prng';

export interface PlanarReflectionFloorProps {
  position?: [number, number, number];
  width?: number;
  depth?: number;
  baseColor?: string;
  puddleMask?: boolean;
  reflectionStrength?: number;
  resolutionScale?: number;
  enabled?: boolean;
  timeSec?: number;
}

const DEFAULT_POS: [number, number, number] = [0, 0, 0];

const BIAS_MATRIX = new THREE.Matrix4().set(
  0.5, 0.0, 0.0, 0.5,
  0.0, 0.5, 0.0, 0.5,
  0.0, 0.0, 0.5, 0.5,
  0.0, 0.0, 0.0, 1.0
);

/**
 * Deterministic Planar Reflection Floor using a mirrored PerspectiveCamera + WebGLRenderTarget.
 * Strictly executed inside `useLayoutEffect` (zero `useFrame()`, zero `Math.random()`).
 * Gracefully degrades to a fast single-pass Fresnel wet-sheen floor when `enabled === false`.
 */
export const PlanarReflectionFloor: React.FC<PlanarReflectionFloorProps> = ({
  position = DEFAULT_POS,
  width = 24,
  depth = 24,
  baseColor = '#2A3342',
  puddleMask = true,
  reflectionStrength = 0.42,
  resolutionScale = 0.5,
  enabled = true,
  timeSec = 0,
}) => {
  const { gl, scene, camera } = useThree();
  const meshRef = useRef<THREE.Mesh>(null);
  const floorY = position[1];
  const clampedScale = clamp(resolutionScale, 0.25, 1.0);

  const geometry = useMemo(() => new THREE.PlaneGeometry(width, depth, 1, 1), [width, depth]);

  const virtualCamera = useMemo(() => new THREE.PerspectiveCamera(), []);

  const renderTarget = useMemo(() => {
    if (!enabled) return null;
    const rtWidth = Math.max(128, Math.floor((gl.domElement.width || 540) * clampedScale));
    const rtHeight = Math.max(128, Math.floor((gl.domElement.height || 960) * clampedScale));
    const supportsHalfFloat =
      gl.capabilities.isWebGL2 || Boolean(gl.extensions.has('OES_texture_half_float'));
    return new THREE.WebGLRenderTarget(rtWidth, rtHeight, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: supportsHalfFloat ? THREE.HalfFloatType : THREE.UnsignedByteType,
      depthBuffer: true,
      stencilBuffer: false,
    });
  }, [enabled, gl, clampedScale]);

  const material = useMemo(() => {
    return new THREE.ShaderMaterial({
      transparent: false,
      depthWrite: true,
      uniforms: {
        uReflTex: { value: null },
        uReflMatrix: { value: new THREE.Matrix4() },
        uBaseColor: { value: new THREE.Color(baseColor) },
        uSheenColor: { value: new THREE.Color('#9FB8D8') },
        uReflectionStrength: { value: clamp(reflectionStrength, 0, 1) },
        uHasPlanarRefl: { value: enabled ? 1.0 : 0.0 },
        uPuddleMask: { value: puddleMask ? 1.0 : 0.0 },
        uTime: { value: 0 },
      },
      vertexShader: /* glsl */ `
        uniform mat4 uReflMatrix;
        varying vec4 vReflUv;
        varying vec3 vWorldPos;
        varying vec2 vUv;

        void main() {
          vUv = uv;
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldPos = worldPos.xyz;
          vReflUv = uReflMatrix * worldPos;
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uReflTex;
        uniform vec3 uBaseColor;
        uniform vec3 uSheenColor;
        uniform float uReflectionStrength;
        uniform float uHasPlanarRefl;
        uniform float uPuddleMask;
        uniform float uTime;
        varying vec4 vReflUv;
        varying vec3 vWorldPos;
        varying vec2 vUv;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        float valueNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash21(i);
          float b = hash21(i + vec2(1.0, 0.0));
          float c = hash21(i + vec2(0.0, 1.0));
          float d = hash21(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        void main() {
          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          float fresnel = pow(1.0 - max(0.0, viewDir.y), 3.2);

          float puddle = 1.0;
          if (uPuddleMask > 0.5) {
            float n = valueNoise(vWorldPos.xz * 0.42) * 0.65 + valueNoise(vWorldPos.xz * 1.15) * 0.35;
            puddle = smoothstep(0.42, 0.68, n);
          }

          float ripple = sin(vWorldPos.x * 3.1 + uTime * 0.8) * cos(vWorldPos.z * 2.7 - uTime * 0.65) * 0.0025;
          float reflMask = clamp(uReflectionStrength * (0.35 + 0.65 * fresnel) * puddle, 0.0, 0.92);

          vec3 col = uBaseColor;
          if (uHasPlanarRefl > 0.5 && vReflUv.w > 0.0001) {
            vec2 projUv = vReflUv.xy / vReflUv.w + vec2(ripple, ripple * 0.6) * puddle;
            projUv = clamp(projUv, vec2(0.002), vec2(0.998));
            vec3 reflCol = texture2D(uReflTex, projUv).rgb;
            col = mix(uBaseColor, reflCol, reflMask);
          } else {
            vec3 sheen = mix(uBaseColor * 1.15, uSheenColor, 0.55);
            col = mix(uBaseColor, sheen, reflMask * 0.72);
          }

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }, [baseColor, reflectionStrength, enabled, puddleMask]);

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

  useEffect(() => {
    return () => {
      renderTarget?.dispose();
    };
  }, [renderTarget]);

  const camPosX = camera.position.x;
  const camPosY = camera.position.y;
  const camPosZ = camera.position.z;
  const camQuatX = camera.quaternion.x;
  const camQuatY = camera.quaternion.y;
  const camQuatZ = camera.quaternion.z;
  const camQuatW = camera.quaternion.w;

  // biome-ignore lint/correctness/useExhaustiveDependencies: re-renders reflection RT whenever camera position/orientation changes
  useLayoutEffect(() => {
    material.uniforms.uBaseColor.value.set(baseColor);
    material.uniforms.uReflectionStrength.value = clamp(reflectionStrength, 0, 1);
    material.uniforms.uHasPlanarRefl.value = enabled && renderTarget ? 1.0 : 0.0;
    material.uniforms.uPuddleMask.value = puddleMask ? 1.0 : 0.0;
    material.uniforms.uTime.value = timeSec;

    const mesh = meshRef.current;
    if (!enabled || !renderTarget || !mesh) {
      return;
    }

    const perspCam = camera as THREE.PerspectiveCamera;
    if (!perspCam.isPerspectiveCamera) {
      return;
    }

    camera.updateMatrixWorld();
    const camWorldPos = new THREE.Vector3().setFromMatrixPosition(camera.matrixWorld);
    if (camWorldPos.y <= floorY + 0.02) {
      return;
    }

    const lookDir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    const target = camWorldPos.clone().add(lookDir);

    const mirroredPos = new THREE.Vector3(camWorldPos.x, 2 * floorY - camWorldPos.y, camWorldPos.z);
    const mirroredTarget = new THREE.Vector3(target.x, 2 * floorY - target.y, target.z);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);

    virtualCamera.fov = perspCam.fov;
    virtualCamera.aspect = perspCam.aspect;
    virtualCamera.near = perspCam.near;
    virtualCamera.far = perspCam.far;
    virtualCamera.position.copy(mirroredPos);
    virtualCamera.up.copy(up);
    virtualCamera.lookAt(mirroredTarget);
    virtualCamera.updateMatrixWorld();
    virtualCamera.updateProjectionMatrix();

    // Update projection lookup matrix before oblique clipping plane adjustment
    const reflMatrix = material.uniforms.uReflMatrix.value as THREE.Matrix4;
    reflMatrix
      .copy(BIAS_MATRIX)
      .multiply(virtualCamera.projectionMatrix)
      .multiply(virtualCamera.matrixWorldInverse);

    // Oblique near-plane clipping (Eric Lengyel formula) to exclude geometry below y = floorY
    const clipPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -floorY);
    clipPlane.applyMatrix4(virtualCamera.matrixWorldInverse);
    const clipVec = new THREE.Vector4(
      clipPlane.normal.x,
      clipPlane.normal.y,
      clipPlane.normal.z,
      clipPlane.constant
    );
    const proj = virtualCamera.projectionMatrix;
    const elems = proj.elements;
    const q = new THREE.Vector4(
      (Math.sign(clipVec.x) + elems[8]) / elems[0],
      (Math.sign(clipVec.y) + elems[9]) / elems[5],
      -1.0,
      (1.0 + elems[10]) / elems[14]
    );
    const dot = clipVec.dot(q);
    if (Math.abs(dot) > 0.0001) {
      clipVec.multiplyScalar(2.0 / dot);
      elems[2] = clipVec.x;
      elems[6] = clipVec.y;
      elems[10] = clipVec.z + 1.0 - 0.003;
      elems[14] = clipVec.w;
    }

    const prevTarget = gl.getRenderTarget();
    const prevXrEnabled = gl.xr.enabled;
    const prevShadowAutoUpdate = gl.shadowMap.autoUpdate;

    mesh.visible = false;
    gl.xr.enabled = false;
    gl.shadowMap.autoUpdate = false;

    gl.setRenderTarget(renderTarget);
    gl.clear();
    gl.render(scene, virtualCamera);

    gl.setRenderTarget(prevTarget);
    gl.xr.enabled = prevXrEnabled;
    gl.shadowMap.autoUpdate = prevShadowAutoUpdate;
    mesh.visible = true;

    material.uniforms.uReflTex.value = renderTarget.texture;
  }, [
    gl,
    scene,
    camera,
    virtualCamera,
    renderTarget,
    material,
    enabled,
    floorY,
    baseColor,
    puddleMask,
    reflectionStrength,
    timeSec,
    camPosX,
    camPosY,
    camPosZ,
    camQuatX,
    camQuatY,
    camQuatZ,
    camQuatW,
  ]);

  return (
    <mesh
      ref={meshRef}
      geometry={geometry}
      material={material}
      position={position}
      rotation={[-Math.PI / 2, 0, 0]}
      receiveShadow
    />
  );
};

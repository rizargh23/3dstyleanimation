import React, { useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/**
 * Shared 3-band crisp Cel-Shading / Toon Gradient DataTexture.
 * Uses NearestFilter for bold 3-step documentary shadow/mid/lit bands
 * (deep grounded shadow, structured midtone, crisp sunlit/torchlit rim).
 */
let cachedToonGradient3: THREE.DataTexture | null = null;

export function getToonGradientMap(): THREE.DataTexture {
  if (cachedToonGradient3) {
    return cachedToonGradient3;
  }
  // 3 crisp bands: [deep shadow, mid-tone, highlight]
  const data = new Uint8Array([
    88, 88, 88, 255,
    176, 176, 176, 255,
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

export interface OutlinedRoundedBoxProps {
  args: [number, number, number]; // width, height, depth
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
}

/**
 * Core Stylized Low-to-Mid Poly Blocky-Beveled primitive with:
 * 1) RoundedBoxGeometry (beveled miniature diorama edges)
 * 2) 3-band Cel-Shaded MeshToonMaterial
 * 3) Inverted-hull crisp dark outline (BackSide scaled hull)
 */
export const OutlinedRoundedBox: React.FC<OutlinedRoundedBoxProps> = ({
  args,
  radius = 0.04,
  smoothness = 3,
  color,
  outlineThickness = 0.016,
  outlineColor = OUTLINE_DARK_COLOR,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  castShadow = true,
  receiveShadow = true,
  emissive = '#000000',
  emissiveIntensity = 0,
}) => {
  const [w, h, d] = args;
  const clampedRadius = Math.min(radius, Math.min(w, h, d) * 0.45);
  const gradientMap = useMemo(() => getToonGradientMap(), []);

  const mainGeo = useMemo(
    () => new RoundedBoxGeometry(w, h, d, smoothness, clampedRadius),
    [w, h, d, smoothness, clampedRadius]
  );

  const outlineGeo = useMemo(() => {
    const t = outlineThickness * 1.45;
    return new RoundedBoxGeometry(
      w + t,
      h + t,
      d + t,
      smoothness,
      clampedRadius + outlineThickness * 0.45
    );
  }, [w, h, d, smoothness, clampedRadius, outlineThickness]);

  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={mainGeo} castShadow={castShadow} receiveShadow={receiveShadow}>
        <meshToonMaterial
          color={color}
          gradientMap={gradientMap}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
        />
      </mesh>
      {outlineThickness > 0 ? (
        <mesh geometry={outlineGeo}>
          <meshBasicMaterial color={outlineColor} side={THREE.BackSide} />
        </mesh>
      ) : null}
    </group>
  );
};

export interface OutlinedCylinderProps {
  args: [number, number, number, number?]; // radiusTop, radiusBottom, height, radialSegments
  color: string;
  outlineThickness?: number;
  outlineColor?: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  castShadow?: boolean;
  receiveShadow?: boolean;
}

export const OutlinedCylinder: React.FC<OutlinedCylinderProps> = ({
  args,
  color,
  outlineThickness = 0.02,
  outlineColor = OUTLINE_DARK_COLOR,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  castShadow = true,
  receiveShadow = true,
}) => {
  const [rt, rb, h, seg = 12] = args;
  const gradientMap = useMemo(() => getToonGradientMap(), []);

  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow={castShadow} receiveShadow={receiveShadow}>
        <cylinderGeometry args={[rt, rb, h, seg]} />
        <meshToonMaterial color={color} gradientMap={gradientMap} />
      </mesh>
      {outlineThickness > 0 ? (
        <mesh>
          <cylinderGeometry
            args={[rt + outlineThickness, rb + outlineThickness, h + outlineThickness * 1.4, seg]}
          />
          <meshBasicMaterial color={outlineColor} side={THREE.BackSide} />
        </mesh>
      ) : null}
    </group>
  );
};

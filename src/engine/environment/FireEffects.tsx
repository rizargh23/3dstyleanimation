import type React from 'react';
import { useMemo } from 'react';
import * as THREE from 'three';
import { getGlowHaloTexture } from '../core/textures';

let cachedOuterCone: THREE.ConeGeometry | null = null;
let cachedSideConeA: THREE.ConeGeometry | null = null;
let cachedSideConeB: THREE.ConeGeometry | null = null;
let cachedMidCone: THREE.ConeGeometry | null = null;
let cachedCoreOcta: THREE.OctahedronGeometry | null = null;
let cachedSmokeDodeca: THREE.DodecahedronGeometry | null = null;

let cachedOuterMat: THREE.MeshBasicMaterial | null = null;
let cachedSideMatA: THREE.MeshBasicMaterial | null = null;
let cachedSideMatB: THREE.MeshBasicMaterial | null = null;
let cachedMidMat: THREE.MeshBasicMaterial | null = null;
let cachedCoreMat: THREE.MeshBasicMaterial | null = null;

function getFlameAssets() {
  if (!cachedOuterCone) cachedOuterCone = new THREE.ConeGeometry(0.3, 0.72, 7);
  if (!cachedSideConeA) cachedSideConeA = new THREE.ConeGeometry(0.2, 0.56, 6);
  if (!cachedSideConeB) cachedSideConeB = new THREE.ConeGeometry(0.18, 0.52, 6);
  if (!cachedMidCone) cachedMidCone = new THREE.ConeGeometry(0.21, 0.54, 7);
  if (!cachedCoreOcta) cachedCoreOcta = new THREE.OctahedronGeometry(0.18, 0);
  if (!cachedSmokeDodeca) cachedSmokeDodeca = new THREE.DodecahedronGeometry(1, 0);

  if (!cachedOuterMat) cachedOuterMat = new THREE.MeshBasicMaterial({ color: '#D94A14' });
  if (!cachedSideMatA) cachedSideMatA = new THREE.MeshBasicMaterial({ color: '#F26B1D' });
  if (!cachedSideMatB) cachedSideMatB = new THREE.MeshBasicMaterial({ color: '#F57D20' });
  if (!cachedMidMat) cachedMidMat = new THREE.MeshBasicMaterial({ color: '#FFA726' });
  if (!cachedCoreMat) cachedCoreMat = new THREE.MeshBasicMaterial({ color: '#FFE07D' });

  return {
    cachedOuterCone,
    cachedSideConeA,
    cachedSideConeB,
    cachedMidCone,
    cachedCoreOcta,
    cachedSmokeDodeca,
    cachedOuterMat,
    cachedSideMatA,
    cachedSideMatB,
    cachedMidMat,
    cachedCoreMat,
  };
}

/**
 * Stylized Multi-Layer Documentary Flame with cached shared geometries & materials.
 * Combines 3 animated cel-shaded flame tongues, additive radial glow halo, and rising smoke puffs.
 */
export const StylizedFlameCluster: React.FC<{
  timeSec: number;
  scale?: number;
  withSmoke?: boolean;
  seedOffset?: number;
}> = ({ timeSec, scale = 1, withSmoke = true, seedOffset = 0 }) => {
  const haloTex = useMemo(() => getGlowHaloTexture(), []);
  const assets = useMemo(() => getFlameAssets(), []);

  const t = timeSec + seedOffset;
  const swayA = Math.sin(t * 9.5) * 0.14;
  const swayB = Math.cos(t * 13.0) * 0.16;
  const pulse = 1 + Math.sin(t * 14) * 0.1;
  const tallPulse = 1 + Math.cos(t * 18.5) * 0.16;

  return (
    <group scale={[scale, scale, scale]}>
      <mesh
        geometry={assets.cachedOuterCone}
        material={assets.cachedOuterMat}
        position={[0, 0.34, 0]}
        rotation={[swayA * 0.5, t * 0.8, swayB * 0.5]}
        scale={[pulse, tallPulse, pulse]}
      />
      <mesh
        geometry={assets.cachedSideConeA}
        material={assets.cachedSideMatA}
        position={[-0.12, 0.28, 0.06]}
        rotation={[0.18 + swayB * 0.4, 0.4, 0.22 + swayA * 0.4]}
        scale={[pulse * 0.72, tallPulse * 0.84, pulse * 0.72]}
      />
      <mesh
        geometry={assets.cachedSideConeB}
        material={assets.cachedSideMatB}
        position={[0.11, 0.26, -0.05]}
        rotation={[-0.14 + swayA * 0.4, -0.5, -0.2 + swayB * 0.4]}
        scale={[pulse * 0.68, tallPulse * 0.78, pulse * 0.68]}
      />
      <mesh
        geometry={assets.cachedMidCone}
        material={assets.cachedMidMat}
        position={[0.01, 0.29, 0.01]}
        rotation={[-swayB * 0.35, -t * 0.6, swayA * 0.35]}
        scale={[pulse * 0.72, tallPulse * 0.85, pulse * 0.72]}
      />
      <mesh
        geometry={assets.cachedCoreOcta}
        material={assets.cachedCoreMat}
        position={[0, 0.22, 0]}
        scale={[pulse * 0.52, tallPulse * 0.62, pulse * 0.52]}
      />

      {haloTex ? (
        <sprite position={[0, 0.42, 0]} scale={[1.65 * pulse, 1.65 * pulse, 1]}>
          <spriteMaterial
            map={haloTex}
            transparent
            opacity={0.52}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </sprite>
      ) : null}

      {withSmoke
        ? [0, 1, 2, 3].map((i) => {
            const life = (t * 0.55 + i * 0.25) % 1;
            const sy = 0.72 + life * 1.45;
            const sx = Math.sin(t * 1.6 + i * 2.1) * 0.22 * life;
            const sz = Math.cos(t * 1.3 + i * 1.7) * 0.18 * life;
            const puffScale = (0.1 + life * 0.28) * (1 - life * 0.35);
            const opacity = Math.sin(life * Math.PI) * 0.24;
            return (
              <mesh
                key={i}
                geometry={assets.cachedSmokeDodeca}
                position={[sx, sy, sz]}
                scale={[puffScale, puffScale * 0.85, puffScale]}
              >
                <meshBasicMaterial color="#3A3134" transparent opacity={opacity} depthWrite={false} />
              </mesh>
            );
          })
        : null}
    </group>
  );
};

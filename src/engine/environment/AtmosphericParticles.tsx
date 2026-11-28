import type React from 'react';
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { createRng, range } from '../core/prng';

/**
 * Deterministic 3D Atmospheric Dust Motes & Rising Embers v3:
 * Uses smooth rounded soft motes (sphereGeometry) inside 1 single GPU InstancedMesh
 * so particles read as organic glowing embers or soft sunlit dust rather than boxy cubes.
 */
export const AtmosphericParticles3D: React.FC<{
  timeSec: number;
  mode: 'dust' | 'embers';
  count?: number;
  seed?: number;
}> = ({ timeSec, mode, count = 72, seed = 4201 }) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const particles = useMemo(() => {
    const rng = createRng(seed);
    return Array.from({ length: count }, () => ({
      x: range(rng, -6.5, 6.5),
      y: range(rng, 0.35, 5.0),
      z: range(rng, -6.5, 2.0),
      speedY: mode === 'embers' ? range(rng, 0.4, 1.05) : range(rng, 0.04, 0.13),
      speedX: range(rng, -0.22, 0.22),
      phase: range(rng, 0, Math.PI * 2),
      size: mode === 'embers' ? range(rng, 0.015, 0.028) : range(rng, 0.015, 0.03),
      spin: range(rng, 0.5, 1.8),
    }));
  }, [count, mode, seed]);

  useLayoutEffect(() => {
    const inst = meshRef.current;
    if (!inst) return;

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const cycleY = ((p.y + timeSec * p.speedY) % 5.4) + 0.25;
      const lifeNorm = (cycleY - 0.25) / 5.4;
      const x = p.x + Math.sin(timeSec * 1.35 + p.phase) * 0.36 + timeSec * p.speedX * 0.22;
      const z = p.z + Math.cos(timeSec * 1.1 + p.phase) * 0.26;

      const fadeScale =
        mode === 'embers'
          ? Math.sin(lifeNorm * Math.PI) * p.size
          : p.size * (0.72 + Math.sin(timeSec * 1.8 + p.phase) * 0.28);

      dummy.position.set(x, cycleY, z);
      dummy.rotation.set(timeSec * p.spin, p.phase, 0);
      dummy.scale.set(
        fadeScale,
        mode === 'embers' ? fadeScale * 1.75 : fadeScale,
        fadeScale
      );
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }

    inst.instanceMatrix.needsUpdate = true;
  }, [particles, timeSec, mode, dummy]);

  const color = mode === 'embers' ? '#FFB547' : '#F2E4C8';

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]} frustumCulled={false}>
      <sphereGeometry args={[1, 8, 6]} />
      <meshBasicMaterial
        color={color}
        transparent
        opacity={mode === 'embers' ? 0.82 : 0.34}
        depthWrite={false}
      />
    </instancedMesh>
  );
};

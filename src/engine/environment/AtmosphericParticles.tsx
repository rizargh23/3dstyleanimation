import type React from 'react';
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { createRng, range } from '../core/prng';

/**
 * Deterministic 3D Atmospheric Dust Motes & Rising Campfire Embers
 * Powered by a single GPU InstancedMesh (1 draw call for 80+ particles)
 * driven deterministically via timeSec inside useLayoutEffect.
 */
export const AtmosphericParticles3D: React.FC<{
  timeSec: number;
  mode: 'dust' | 'embers';
  count?: number;
  seed?: number;
}> = ({ timeSec, mode, count = 84, seed = 4201 }) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const particles = useMemo(() => {
    const rng = createRng(seed);
    return Array.from({ length: count }, () => ({
      x: range(rng, -6.5, 6.5),
      y: range(rng, 0.35, 5.0),
      z: range(rng, -6.5, 2.2),
      speedY: mode === 'embers' ? range(rng, 0.42, 1.1) : range(rng, 0.05, 0.14),
      speedX: range(rng, -0.24, 0.24),
      phase: range(rng, 0, Math.PI * 2),
      size: mode === 'embers' ? range(rng, 0.016, 0.032) : range(rng, 0.016, 0.034),
      spin: range(rng, 0.6, 2.2),
    }));
  }, [count, mode, seed]);

  useLayoutEffect(() => {
    const inst = meshRef.current;
    if (!inst) return;

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const cycleY = ((p.y + timeSec * p.speedY) % 5.4) + 0.25;
      const lifeNorm = (cycleY - 0.25) / 5.4;
      const x = p.x + Math.sin(timeSec * 1.45 + p.phase) * 0.38 + timeSec * p.speedX * 0.24;
      const z = p.z + Math.cos(timeSec * 1.15 + p.phase) * 0.28;

      const fadeScale =
        mode === 'embers'
          ? Math.sin(lifeNorm * Math.PI) * p.size
          : p.size * (0.75 + Math.sin(timeSec * 2 + p.phase) * 0.25);

      dummy.position.set(x, cycleY, z);
      dummy.rotation.set(timeSec * p.spin, p.phase + timeSec * p.spin * 0.6, 0);
      dummy.scale.set(
        fadeScale,
        mode === 'embers' ? fadeScale * 1.85 : fadeScale,
        fadeScale
      );
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }

    inst.instanceMatrix.needsUpdate = true;
  }, [particles, timeSec, mode, dummy]);

  const color = mode === 'embers' ? '#FFB547' : '#EAD0A2';

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]} frustumCulled={false}>
      <octahedronGeometry args={[1, 0]} />
      <meshBasicMaterial
        color={color}
        transparent
        opacity={mode === 'embers' ? 0.88 : 0.42}
        depthWrite={false}
      />
    </instancedMesh>
  );
};

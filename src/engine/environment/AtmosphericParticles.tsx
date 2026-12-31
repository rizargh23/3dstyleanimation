import type React from 'react';
import { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { createRng, range } from '../core/prng';

export type AtmosphericParticleMode = 'dust' | 'embers' | 'snow' | 'rain';

function wrapRange(val: number, min: number, max: number): number {
  const span = max - min;
  return ((((val - min) % span) + span) % span) + min;
}

/**
 * Deterministic 3D Atmospheric Particles v3.5 (Dust, Embers, Alpine Snow & Rain):
 * Uses smooth motes/streaks inside 1 single GPU InstancedMesh driven strictly by `timeSec`
 * and `createRng(seed)` (zero `useFrame()`, zero `Math.random()`).
 */
export const AtmosphericParticles3D: React.FC<{
  timeSec: number;
  mode: AtmosphericParticleMode;
  count?: number;
  seed?: number;
  windStrength?: number;
}> = ({ timeSec, mode, count = 72, seed = 4201, windStrength = 0.4 }) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const particles = useMemo(() => {
    const rng = createRng(seed);
    return Array.from({ length: count }, () => ({
      x: range(rng, -6.5, 6.5),
      y: range(rng, 0.25, 5.4),
      z: range(rng, -6.5, 2.4),
      speedY:
        mode === 'embers'
          ? range(rng, 0.4, 1.05)
          : mode === 'snow'
            ? range(rng, 0.55, 1.35)
            : mode === 'rain'
              ? range(rng, 5.4, 8.8)
              : range(rng, 0.04, 0.13),
      speedX:
        mode === 'snow'
          ? range(rng, 0.35, 1.05)
          : mode === 'rain'
            ? range(rng, 0.2, 0.55)
            : range(rng, -0.22, 0.22),
      phase: range(rng, 0, Math.PI * 2),
      size:
        mode === 'embers'
          ? range(rng, 0.015, 0.028)
          : mode === 'snow'
            ? range(rng, 0.016, 0.036)
            : mode === 'rain'
              ? range(rng, 0.012, 0.02)
              : range(rng, 0.015, 0.03),
      spin: range(rng, 0.5, 1.8),
    }));
  }, [count, mode, seed]);

  useLayoutEffect(() => {
    const inst = meshRef.current;
    if (!inst) return;

    const wind = Math.max(0, windStrength);

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];

      if (mode === 'snow') {
        const cycleY = wrapRange(p.y - timeSec * p.speedY, 0.12, 5.75);
        const driftX =
          p.x +
          timeSec * (p.speedX * (0.45 + wind * 2.15)) +
          Math.sin(timeSec * (1.8 + wind * 1.1) + p.phase) * (0.28 + wind * 0.24);
        const x = wrapRange(driftX, -7.0, 7.0);
        const z = wrapRange(
          p.z + Math.cos(timeSec * 1.45 + p.phase) * (0.24 + wind * 0.18),
          -6.8,
          2.6
        );
        const lifeNorm = (cycleY - 0.12) / (5.75 - 0.12);
        const edgeFade = Math.min(1, lifeNorm * 5, (1 - lifeNorm) * 5);
        const s = p.size * (0.72 + Math.sin(timeSec * 2.4 + p.phase) * 0.28) * edgeFade;

        dummy.position.set(x, cycleY, z);
        dummy.rotation.set(timeSec * p.spin, p.phase + timeSec * 0.8, 0);
        dummy.scale.set(s * (1 + wind * 0.35), s * 0.85, s);
      } else if (mode === 'rain') {
        const cycleY = wrapRange(p.y - timeSec * p.speedY, 0.05, 6.2);
        const windTilt = 0.06 + wind * 0.26;
        const driftX = p.x + timeSec * (p.speedY * Math.tan(windTilt) + p.speedX * wind);
        const x = wrapRange(driftX, -7.0, 7.0);
        const z = p.z;

        dummy.position.set(x, cycleY, z);
        dummy.rotation.set(0, 0, windTilt);
        dummy.scale.set(p.size * 0.35, p.size * 12, p.size * 0.35);
      } else {
        const cycleY = ((p.y + timeSec * p.speedY) % 5.4) + 0.25;
        const lifeNorm = (cycleY - 0.25) / 5.4;
        const x = wrapRange(
          p.x +
            Math.sin(timeSec * 1.35 + p.phase) * 0.36 +
            timeSec * (p.speedX * 0.22 + wind * 0.35),
          -7.0,
          7.0
        );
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
      }

      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }

    inst.instanceMatrix.needsUpdate = true;
  }, [particles, timeSec, mode, windStrength, dummy]);

  const color =
    mode === 'embers'
      ? '#FFB547'
      : mode === 'snow'
        ? '#EEF5FF'
        : mode === 'rain'
          ? '#CFE2F6'
          : '#F2E4C8';

  const opacity =
    mode === 'embers'
      ? 0.82
      : mode === 'snow'
        ? 0.78
        : mode === 'rain'
          ? 0.48
          : 0.34;

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]} frustumCulled={false}>
      <sphereGeometry args={[1, 8, 6]} />
      <meshBasicMaterial
        color={color}
        transparent
        opacity={opacity}
        depthWrite={false}
      />
    </instancedMesh>
  );
};

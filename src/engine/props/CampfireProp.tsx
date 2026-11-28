import type React from 'react';
import { useMemo } from 'react';
import { ContactShadowDisc, OutlinedCylinder, OutlinedRoundedBox } from '../core/materials';
import { StylizedFlameCluster } from '../environment/FireEffects';

/**
 * Animated Documentary Campfire v3 (configurable pointLight shadow for 10–15 min budget)
 */
export const CampfireProp: React.FC<{
  position: [number, number, number];
  timeSec: number;
  castShadow?: boolean;
}> = ({ position, timeSec, castShadow = false }) => {
  const stones = useMemo(() => {
    const arr: Array<[number, number, number]> = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      arr.push([Math.cos(a) * 0.56, 0.1, Math.sin(a) * 0.56]);
    }
    return arr;
  }, []);

  return (
    <group position={position}>
      <ContactShadowDisc position={[0, 0.02, 0]} radiusX={0.82} radiusZ={0.82} opacity={0.65} />

      {stones.map((p, idx) => (
        <OutlinedRoundedBox
          key={idx}
          args={[0.26, 0.2, 0.24]}
          radius={0.06}
          color="#55473F"
          surfaceTexture="stone"
          position={p}
          rotation={[0, idx * 0.7, 0]}
          outlineLayer="prop"
          outlineThickness={0.014}
        />
      ))}

      <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.42, 12]} />
        <meshBasicMaterial color="#8F2A0C" />
      </mesh>

      <OutlinedCylinder args={[0.07, 0.08, 0.85, 8]} color="#3A2318" surfaceTexture="wood" position={[0, 0.16, 0]} rotation={[0.3, 0.4, 1.25]} outlineLayer="prop" outlineThickness={0.012} />
      <OutlinedCylinder args={[0.07, 0.08, 0.85, 8]} color="#3A2318" surfaceTexture="wood" position={[0, 0.16, 0]} rotation={[-0.3, 1.7, 1.25]} outlineLayer="prop" outlineThickness={0.012} />
      <OutlinedCylinder args={[0.07, 0.08, 0.85, 8]} color="#2F1C14" surfaceTexture="wood" position={[0, 0.18, 0]} rotation={[0.2, -0.9, 1.3]} outlineLayer="prop" outlineThickness={0.012} />

      <group position={[0, 0.14, 0]}>
        <StylizedFlameCluster timeSec={timeSec} scale={1.0} withSmoke />
      </group>

      <pointLight
        position={[0, 1.05, 0]}
        color="#FF9738"
        intensity={11.0 + Math.sin(timeSec * 16) * 1.4}
        distance={14.5}
        decay={1.8}
        castShadow={castShadow}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0006}
        shadow-normalBias={0.05}
      />
    </group>
  );
};

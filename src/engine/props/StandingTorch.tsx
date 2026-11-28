import type React from 'react';
import { ContactShadowDisc, OutlinedCylinder } from '../core/materials';
import { StylizedFlameCluster } from '../environment/FireEffects';

/**
 * Standing Torch Brazier Pole (multi-layer stylized flame + glow halo)
 */
export const StandingTorch: React.FC<{
  position: [number, number, number];
  timeSec: number;
}> = ({ position, timeSec }) => {
  return (
    <group position={position}>
      <ContactShadowDisc position={[0, 0.02, 0]} radiusX={0.28} radiusZ={0.28} opacity={0.5} />
      <OutlinedCylinder
        args={[0.05, 0.065, 2.05, 8]}
        color="#4B301E"
        surfaceTexture="wood"
        position={[0, 1.02, 0]}
        outlineThickness={0.013}
      />
      <OutlinedCylinder
        args={[0.16, 0.09, 0.24, 8]}
        color="#2E2623"
        surfaceTexture="metal"
        position={[0, 2.08, 0]}
        outlineThickness={0.013}
      />
      <group position={[0, 2.16, 0]}>
        <StylizedFlameCluster
          timeSec={timeSec}
          scale={0.62}
          withSmoke={false}
          seedOffset={position[0] * 1.7 + position[2]}
        />
      </group>
      <pointLight position={[0, 2.48, 0]} color="#FFA044" intensity={6.8} distance={10.5} decay={2} />
    </group>
  );
};

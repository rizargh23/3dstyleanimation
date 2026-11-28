import type React from 'react';
import { ContactShadowDisc, OutlinedCylinder, OutlinedRoundedBox } from '../core/materials';

/**
 * Modular 7th-Century Arabian Woven Wool Travel Tent
 */
export const ArabianTent: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
  fabricColor?: string;
  trimColor?: string;
  warmInteriorGlow?: boolean;
}> = ({
  position,
  rotationY = 0,
  scale = 1,
  fabricColor = '#3E2A20',
  trimColor = '#7E5436',
  warmInteriorGlow = true,
}) => {
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={[scale, scale, scale]}>
      <ContactShadowDisc position={[0, 0.02, 0]} radiusX={1.95} radiusZ={1.85} opacity={0.62} />

      <OutlinedRoundedBox
        args={[3.3, 0.16, 2.25]}
        radius={0.05}
        color={fabricColor}
        surfaceTexture="fabric"
        textureRepeat={[2, 2]}
        position={[0, 1.85, -0.78]}
        rotation={[0.46, 0, 0]}
        outlineThickness={0.02}
      />
      <OutlinedRoundedBox
        args={[3.3, 0.16, 2.25]}
        radius={0.05}
        color={fabricColor}
        surfaceTexture="fabric"
        textureRepeat={[2, 2]}
        position={[0, 1.85, 0.78]}
        rotation={[-0.46, 0, 0]}
        outlineThickness={0.02}
      />
      <OutlinedRoundedBox
        args={[3.36, 0.18, 0.26]}
        radius={0.05}
        color={trimColor}
        surfaceTexture="fabric"
        position={[0, 2.34, 0]}
        outlineThickness={0.018}
      />

      <OutlinedRoundedBox args={[0.14, 1.5, 3.2]} radius={0.04} color="#2F1F18" surfaceTexture="fabric" textureRepeat={[2, 1]} position={[-1.54, 0.78, 0]} outlineThickness={0.018} />
      <OutlinedRoundedBox args={[0.14, 1.5, 3.2]} radius={0.04} color="#2F1F18" surfaceTexture="fabric" textureRepeat={[2, 1]} position={[1.54, 0.78, 0]} outlineThickness={0.018} />
      <OutlinedRoundedBox args={[3.15, 1.5, 0.14]} radius={0.04} color="#281A14" surfaceTexture="fabric" textureRepeat={[2, 1]} position={[0, 0.78, -1.52]} outlineThickness={0.018} />

      <OutlinedCylinder args={[0.06, 0.07, 2.45, 8]} color="#5D3D26" surfaceTexture="wood" position={[-1.42, 1.22, 1.38]} outlineThickness={0.014} />
      <OutlinedCylinder args={[0.06, 0.07, 2.45, 8]} color="#5D3D26" surfaceTexture="wood" position={[1.42, 1.22, 1.38]} outlineThickness={0.014} />
      <OutlinedCylinder args={[0.07, 0.08, 2.45, 8]} color="#5D3D26" surfaceTexture="wood" position={[0, 1.22, 0]} outlineThickness={0.014} />

      {warmInteriorGlow ? (
        <pointLight position={[0, 1.1, -0.2]} color="#FF9E42" intensity={3.4} distance={7.2} decay={2} />
      ) : null}
    </group>
  );
};

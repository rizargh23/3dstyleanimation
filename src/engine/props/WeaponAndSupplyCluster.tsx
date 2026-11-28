import type React from 'react';
import { ContactShadowDisc, OutlinedCylinder, OutlinedRoundedBox } from '../core/materials';

/**
 * Period 7th-Century Weapon Rack & Stacked Supply Bundles (ideal for foreground framing)
 */
export const WeaponAndSupplyCluster: React.FC<{
  position: [number, number, number];
  rotationY?: number;
}> = ({ position, rotationY = 0 }) => {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <ContactShadowDisc position={[0, 0.02, 0]} radiusX={1.05} radiusZ={0.75} opacity={0.58} />

      <OutlinedRoundedBox args={[0.82, 0.42, 0.56]} radius={0.1} color="#8D6942" surfaceTexture="fabric" position={[0, 0.21, 0]} outlineThickness={0.016} />
      <OutlinedRoundedBox args={[0.68, 0.36, 0.48]} radius={0.09} color="#765637" surfaceTexture="fabric" position={[0.08, 0.56, -0.04]} rotation={[0, 0.24, 0]} outlineThickness={0.016} />
      <OutlinedRoundedBox args={[0.52, 0.34, 0.44]} radius={0.09} color="#9E7A50" surfaceTexture="fabric" position={[-0.68, 0.17, 0.16]} rotation={[0, -0.4, 0]} outlineThickness={0.015} />

      <OutlinedCylinder args={[0.42, 0.42, 0.06, 16]} color="#6E4A2C" surfaceTexture="leather" position={[0.62, 0.4, 0.18]} rotation={[1.32, 0.1, -0.35]} outlineThickness={0.015} />

      <group position={[-0.52, 1.2, -0.22]} rotation={[0.08, 0, -0.06]}>
        <OutlinedCylinder args={[0.03, 0.034, 2.45, 8]} color="#684329" surfaceTexture="wood" outlineThickness={0.011} />
        <OutlinedRoundedBox args={[0.09, 0.34, 0.035]} radius={0.015} color="#A2ABB3" surfaceTexture="metal" position={[0, 1.32, 0]} outlineThickness={0.011} />
      </group>
      <group position={[-0.32, 1.22, -0.26]} rotation={[-0.06, 0, 0.09]}>
        <OutlinedCylinder args={[0.03, 0.034, 2.5, 8]} color="#5C3B24" surfaceTexture="wood" outlineThickness={0.011} />
        <OutlinedRoundedBox args={[0.09, 0.34, 0.035]} radius={0.015} color="#A2ABB3" surfaceTexture="metal" position={[0, 1.35, 0]} outlineThickness={0.011} />
      </group>
    </group>
  );
};

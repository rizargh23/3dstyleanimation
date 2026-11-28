import type React from 'react';
import type { PropType } from '../../schema/rig';
import { OutlinedCylinder, OutlinedRoundedBox } from '../core/materials';

/**
 * Modular 3D Hand Prop Socket items (8 period props).
 */
export const HandPropMesh: React.FC<{ prop: PropType; timeSec: number }> = ({ prop, timeSec }) => {
  switch (prop) {
    case 'spear':
      return (
        <group position={[0.04, -0.06, 0.14]} rotation={[Math.PI * 0.46, 0, -0.08]}>
          <OutlinedCylinder args={[0.028, 0.032, 2.25, 8]} color="#6E472B" surfaceTexture="wood" outlineThickness={0.01} />
          <OutlinedRoundedBox args={[0.09, 0.32, 0.035]} radius={0.015} color="#A6AEB6" surfaceTexture="metal" position={[0, 1.24, 0]} outlineThickness={0.011} />
          <OutlinedCylinder args={[0.036, 0.036, 0.24, 8]} color="#3A2418" surfaceTexture="leather" position={[0, -0.1, 0]} outlineThickness={0.01} />
        </group>
      );

    case 'shield-round':
      return (
        <group position={[0.08, -0.04, 0.15]} rotation={[0, Math.PI * 0.5, 0]}>
          <OutlinedCylinder args={[0.38, 0.38, 0.06, 16]} color="#6E4A2C" surfaceTexture="leather" rotation={[Math.PI * 0.5, 0, 0]} outlineThickness={0.013} />
          <OutlinedCylinder args={[0.39, 0.39, 0.03, 16]} color="#402819" surfaceTexture="leather" position={[0, 0, 0.02]} rotation={[Math.PI * 0.5, 0, 0]} outlineThickness={0.01} />
          <OutlinedRoundedBox args={[0.14, 0.14, 0.08]} radius={0.05} color="#929BA3" surfaceTexture="metal" position={[0, 0, 0.04]} outlineThickness={0.01} />
        </group>
      );

    case 'sword-curved':
      return (
        <group position={[0.07, -0.04, 0.15]} rotation={[Math.PI * 0.35, 0.12, -0.28]}>
          <OutlinedCylinder args={[0.026, 0.026, 0.22, 8]} color="#3A251A" surfaceTexture="leather" outlineThickness={0.01} />
          <OutlinedRoundedBox args={[0.18, 0.04, 0.05]} radius={0.015} color="#C49A4A" surfaceTexture="metal" position={[0, 0.12, 0]} outlineThickness={0.01} />
          <OutlinedRoundedBox args={[0.058, 0.86, 0.024]} radius={0.01} color="#B8C1C9" surfaceTexture="metal" position={[0, 0.56, 0]} outlineThickness={0.01} />
        </group>
      );

    case 'supply-bundle':
      return (
        <group position={[0, -0.1, 0.26]}>
          <OutlinedRoundedBox args={[0.52, 0.34, 0.36]} radius={0.08} color="#9B774D" surfaceTexture="fabric" outlineThickness={0.013} />
          <OutlinedRoundedBox args={[0.54, 0.06, 0.38]} radius={0.02} color="#4B311E" surfaceTexture="leather" position={[0, 0.04, 0]} outlineThickness={0.01} />
          <OutlinedRoundedBox args={[0.08, 0.36, 0.38]} radius={0.02} color="#4B311E" surfaceTexture="leather" position={[-0.12, 0, 0]} outlineThickness={0.01} />
          <OutlinedRoundedBox args={[0.08, 0.36, 0.38]} radius={0.02} color="#4B311E" surfaceTexture="leather" position={[0.12, 0, 0]} outlineThickness={0.01} />
        </group>
      );

    case 'torch': {
      const flicker = 1 + Math.sin(timeSec * 18) * 0.12;
      const tall = 1 + Math.cos(timeSec * 23) * 0.16;
      return (
        <group position={[0.03, -0.02, 0.12]} rotation={[0.35, 0, -0.1]}>
          <OutlinedCylinder args={[0.032, 0.026, 0.65, 8]} color="#4B2F1D" surfaceTexture="wood" position={[0, 0.2, 0]} outlineThickness={0.01} />
          <mesh position={[0, 0.56, 0]} scale={[flicker, tall, flicker]}>
            <coneGeometry args={[0.11, 0.3, 6]} />
            <meshBasicMaterial color="#F26C1D" />
          </mesh>
          <mesh position={[0, 0.52, 0]} scale={[flicker * 0.65, tall * 0.72, flicker * 0.65]}>
            <octahedronGeometry args={[0.09, 0]} />
            <meshBasicMaterial color="#FFDF78" />
          </mesh>
          <pointLight position={[0, 0.65, 0]} color="#FF9A3C" intensity={4.0} distance={7.5} decay={2} />
        </group>
      );
    }

    case 'scroll':
      return (
        <group position={[0.02, -0.02, 0.14]} rotation={[0.4, 0.2, 0.4]}>
          <OutlinedCylinder args={[0.045, 0.045, 0.34, 10]} color="#E6D2AE" outlineThickness={0.01} />
          <OutlinedCylinder args={[0.052, 0.052, 0.05, 10]} color="#8C3B2B" outlineThickness={0.009} />
        </group>
      );

    case 'waterskin':
      return (
        <group position={[0, -0.14, 0.1]}>
          <OutlinedRoundedBox args={[0.24, 0.3, 0.16]} radius={0.07} color="#6C4328" surfaceTexture="leather" outlineThickness={0.012} />
          <OutlinedCylinder args={[0.03, 0.04, 0.1, 8]} color="#422616" surfaceTexture="wood" position={[0, 0.18, 0]} outlineThickness={0.009} />
        </group>
      );

    case 'staff':
      return (
        <group position={[0.03, -0.04, 0.12]} rotation={[Math.PI * 0.48, 0, -0.06]}>
          <OutlinedCylinder args={[0.03, 0.034, 1.85, 8]} color="#624028" surfaceTexture="wood" outlineThickness={0.01} />
        </group>
      );

    default:
      return null;
  }
};

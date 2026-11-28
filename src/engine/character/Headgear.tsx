import type React from 'react';
import type { FacialSpec, HeadgearType } from '../../schema/rig';
import { OutlinedRoundedBox } from '../core/materials';

/**
 * Modular 3D Beard geometry for Mode B (`facial`) historical characters.
 */
export const BeardMesh3D: React.FC<{
  beard?: FacialSpec['beard'];
  color: string;
}> = ({ beard, color }) => {
  if (!beard || beard === 'none') return null;

  if (beard === 'short') {
    return (
      <OutlinedRoundedBox
        args={[0.46, 0.15, 0.14]}
        radius={0.05}
        color={color}
        position={[0, -0.22, 0.2]}
        outlineThickness={0.012}
      />
    );
  }
  if (beard === 'trimmed') {
    return (
      <group>
        <OutlinedRoundedBox
          args={[0.5, 0.22, 0.2]}
          radius={0.06}
          color={color}
          position={[0, -0.22, 0.18]}
          outlineThickness={0.013}
        />
      </group>
    );
  }
  return (
    <group>
      <OutlinedRoundedBox
        args={[0.52, 0.34, 0.22]}
        radius={0.08}
        color={color}
        position={[0, -0.28, 0.19]}
        outlineThickness={0.014}
      />
      <OutlinedRoundedBox
        args={[0.38, 0.18, 0.16]}
        radius={0.06}
        color={color}
        position={[0, -0.44, 0.18]}
        outlineThickness={0.012}
      />
    </group>
  );
};

/**
 * 10 modular 3D historical headgear & hairstyle meshes.
 */
export const HeadgearMesh: React.FC<{
  type: HeadgearType;
  color: string;
  accentColor?: string;
}> = ({ type, color, accentColor = '#3A281D' }) => {
  switch (type) {
    case 'turban-arabian':
      return (
        <group position={[0, 0.2, 0]}>
          <OutlinedRoundedBox args={[0.66, 0.27, 0.64]} radius={0.11} color={color} surfaceTexture="fabric" outlineThickness={0.014} />
          <OutlinedRoundedBox args={[0.68, 0.11, 0.66]} radius={0.05} color={accentColor} surfaceTexture="fabric" position={[0, -0.05, 0.01]} rotation={[0, 0, 0.08]} outlineThickness={0.012} />
          <OutlinedRoundedBox args={[0.52, 0.12, 0.52]} radius={0.06} color={color} surfaceTexture="fabric" position={[0, 0.14, 0]} outlineThickness={0.012} />
          <OutlinedRoundedBox args={[0.26, 0.36, 0.08]} radius={0.03} color={color} surfaceTexture="fabric" position={[0, -0.22, -0.29]} rotation={[0.14, 0, 0]} outlineThickness={0.012} />
        </group>
      );

    case 'headwrap-desert':
      return (
        <group position={[0, 0.18, -0.02]}>
          <OutlinedRoundedBox args={[0.62, 0.2, 0.62]} radius={0.08} color={color} surfaceTexture="fabric" outlineThickness={0.014} />
          <OutlinedRoundedBox args={[0.65, 0.07, 0.65]} radius={0.03} color={accentColor} surfaceTexture="fabric" position={[0, 0.03, 0]} outlineThickness={0.012} />
          <OutlinedRoundedBox args={[0.1, 0.44, 0.42]} radius={0.03} color={color} surfaceTexture="fabric" position={[-0.29, -0.2, -0.05]} rotation={[0, 0, 0.08]} outlineThickness={0.012} />
          <OutlinedRoundedBox args={[0.1, 0.44, 0.42]} radius={0.03} color={color} surfaceTexture="fabric" position={[0.29, -0.2, -0.05]} rotation={[0, 0, -0.08]} outlineThickness={0.012} />
          <OutlinedRoundedBox args={[0.52, 0.46, 0.1]} radius={0.03} color={color} surfaceTexture="fabric" position={[0, -0.22, -0.28]} rotation={[0.1, 0, 0]} outlineThickness={0.012} />
        </group>
      );

    case 'helmet-iron-early':
      return (
        <group position={[0, 0.21, 0]}>
          <OutlinedRoundedBox args={[0.62, 0.26, 0.62]} radius={0.12} color={color} surfaceTexture="metal" outlineThickness={0.014} />
          <OutlinedRoundedBox args={[0.66, 0.07, 0.66]} radius={0.03} color={accentColor} surfaceTexture="metal" position={[0, -0.09, 0]} outlineThickness={0.012} />
          <OutlinedRoundedBox args={[0.48, 0.24, 0.1]} radius={0.03} color={accentColor} surfaceTexture="metal" position={[0, -0.2, -0.27]} outlineThickness={0.012} />
        </group>
      );

    case 'bicorne-napoleon':
      return (
        <group position={[0, 0.26, -0.02]}>
          <OutlinedRoundedBox args={[0.56, 0.14, 0.54]} radius={0.05} color="#281E19" position={[0, -0.06, -0.01]} outlineThickness={0.012} />
          <OutlinedRoundedBox args={[0.96, 0.34, 0.32]} radius={0.09} color={color} surfaceTexture="fabric" position={[0, 0.1, 0]} outlineThickness={0.015} />
          <OutlinedRoundedBox args={[0.13, 0.13, 0.06]} radius={0.05} color={accentColor} position={[0.1, 0.12, 0.16]} outlineThickness={0.011} />
        </group>
      );

    case 'hair-short-blocky':
      return (
        <group position={[0, 0.24, -0.02]}>
          <OutlinedRoundedBox args={[0.6, 0.22, 0.58]} radius={0.07} color={color} outlineThickness={0.014} />
          <OutlinedRoundedBox args={[0.58, 0.24, 0.12]} radius={0.04} color={color} position={[0, -0.14, -0.24]} outlineThickness={0.013} />
        </group>
      );

    case 'hair-parted-classic':
      return (
        <group position={[0, 0.23, -0.02]}>
          <OutlinedRoundedBox args={[0.42, 0.22, 0.58]} radius={0.06} color={color} position={[-0.1, 0.02, 0]} rotation={[0, 0, 0.08]} outlineThickness={0.013} />
          <OutlinedRoundedBox args={[0.24, 0.18, 0.56]} radius={0.06} color={color} position={[0.2, -0.01, 0]} rotation={[0, 0, -0.1]} outlineThickness={0.013} />
          <OutlinedRoundedBox args={[0.58, 0.28, 0.12]} radius={0.04} color={color} position={[0, -0.16, -0.24]} outlineThickness={0.013} />
        </group>
      );

    case 'hair-swept-back':
      return (
        <group position={[0, 0.24, -0.04]}>
          <OutlinedRoundedBox args={[0.58, 0.24, 0.62]} radius={0.08} color={color} rotation={[-0.12, 0, 0]} outlineThickness={0.014} />
          <OutlinedRoundedBox args={[0.1, 0.26, 0.24]} radius={0.03} color={color} position={[-0.27, -0.14, -0.08]} outlineThickness={0.012} />
          <OutlinedRoundedBox args={[0.1, 0.26, 0.24]} radius={0.03} color={color} position={[0.27, -0.14, -0.08]} outlineThickness={0.012} />
        </group>
      );

    case 'hair-wild-einstein':
      return (
        <group position={[0, 0.2, -0.04]}>
          <OutlinedRoundedBox args={[0.76, 0.28, 0.64]} radius={0.1} color={color} outlineThickness={0.014} />
          <OutlinedRoundedBox args={[0.2, 0.34, 0.36]} radius={0.07} color={color} position={[-0.34, -0.12, -0.04]} rotation={[0, 0, 0.18]} outlineThickness={0.013} />
          <OutlinedRoundedBox args={[0.2, 0.34, 0.36]} radius={0.07} color={color} position={[0.34, -0.12, -0.04]} rotation={[0, 0, -0.18]} outlineThickness={0.013} />
          <OutlinedRoundedBox args={[0.62, 0.34, 0.16]} radius={0.06} color={color} position={[0, -0.16, -0.26]} outlineThickness={0.013} />
        </group>
      );

    case 'scholar-cap':
      return (
        <group position={[0, 0.24, 0]}>
          <OutlinedRoundedBox args={[0.6, 0.22, 0.6]} radius={0.07} color={color} surfaceTexture="fabric" outlineThickness={0.014} />
          <OutlinedRoundedBox args={[0.68, 0.08, 0.68]} radius={0.03} color={accentColor} surfaceTexture="fabric" position={[0, -0.08, 0]} outlineThickness={0.012} />
        </group>
      );

    case 'headscarf-draped':
      return (
        <group position={[0, 0.04, -0.04]}>
          <OutlinedRoundedBox args={[0.64, 0.58, 0.58]} radius={0.12} color={color} surfaceTexture="fabric" outlineThickness={0.015} />
          <OutlinedRoundedBox args={[0.66, 0.26, 0.44]} radius={0.08} color={accentColor} surfaceTexture="fabric" position={[0, -0.32, 0.02]} outlineThickness={0.014} />
        </group>
      );

    default:
      return null;
  }
};

import type React from 'react';
import { ContactShadowDisc, OutlinedRoundedBox } from '../core/materials';
import { type MountProps, ZERO_MOUNT_POS } from './types';

/**
 * Stylized Blocky-Beveled 3D Arabian Camel with true 2-joint articulated legs,
 * lateral pacing gait, woven saddle, cargo panniers, and mounted rider socket.
 */
export const ArticulatedCamel: React.FC<MountProps> = ({
  position = ZERO_MOUNT_POS,
  rotationY = 0,
  timeSec,
  isMoving = false,
  hasCargoPacks = true,
  coatColor = '#B38554',
  saddleColor = '#7E3524',
  children,
}) => {
  const freq = 4.6;
  const phase = timeSec * freq;
  const idleHead = Math.sin(timeSec * 1.4) * 0.08;
  const bodyBob = isMoving
    ? Math.abs(Math.sin(phase)) * 0.055
    : Math.sin(timeSec * 1.8) * 0.015;
  const bodyPitch = isMoving ? Math.sin(phase) * 0.03 : 0;

  const legs: Array<{
    pos: [number, number, number];
    hipRot: number;
    kneeRot: number;
  }> = [
    {
      pos: [-0.3, 1.15, 0.54],
      hipRot: isMoving ? Math.sin(phase) * 0.36 : 0,
      kneeRot: isMoving ? Math.max(0, Math.cos(phase)) * 0.58 : 0,
    },
    {
      pos: [0.3, 1.15, 0.54],
      hipRot: isMoving ? -Math.sin(phase) * 0.36 : 0,
      kneeRot: isMoving ? Math.max(0, -Math.cos(phase)) * 0.58 : 0,
    },
    {
      pos: [-0.3, 1.15, -0.54],
      hipRot: isMoving ? Math.sin(phase - 0.35) * 0.34 : 0,
      kneeRot: isMoving ? -Math.max(0, Math.cos(phase - 0.35)) * 0.42 : 0,
    },
    {
      pos: [0.3, 1.15, -0.54],
      hipRot: isMoving ? -Math.sin(phase - 0.35) * 0.34 : 0,
      kneeRot: isMoving ? -Math.max(0, -Math.cos(phase - 0.35)) * 0.42 : 0,
    },
  ];

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <ContactShadowDisc position={[0, 0.02, 0]} radiusX={0.82} radiusZ={1.25} opacity={0.68} />

      <group position={[0, bodyBob, 0]} rotation={[bodyPitch, 0, 0]}>
        <OutlinedRoundedBox args={[0.88, 0.78, 1.56]} radius={0.14} color={coatColor} surfaceTexture="fabric" position={[0, 1.48, 0]} outlineThickness={0.018} />
        <OutlinedRoundedBox args={[0.58, 0.44, 0.68]} radius={0.14} color={coatColor} surfaceTexture="fabric" position={[0, 1.98, -0.05]} outlineThickness={0.017} />

        <OutlinedRoundedBox args={[0.96, 0.32, 0.88]} radius={0.06} color={saddleColor} surfaceTexture="fabric" position={[0, 1.84, -0.04]} outlineThickness={0.016} />
        <OutlinedRoundedBox args={[0.98, 0.08, 0.9]} radius={0.02} color="#D6A954" surfaceTexture="fabric" position={[0, 1.72, -0.04]} outlineThickness={0.012} />

        {hasCargoPacks ? (
          <>
            <OutlinedRoundedBox args={[0.3, 0.46, 0.66]} radius={0.07} color="#6B4C32" surfaceTexture="leather" position={[-0.58, 1.54, -0.05]} outlineThickness={0.015} />
            <OutlinedRoundedBox args={[0.3, 0.46, 0.66]} radius={0.07} color="#6B4C32" surfaceTexture="leather" position={[0.58, 1.54, -0.05]} outlineThickness={0.015} />
          </>
        ) : null}

        <group position={[0, 1.42, 0.78]} rotation={[0.1 + idleHead * 0.5, idleHead * 0.8, 0]}>
          <OutlinedRoundedBox args={[0.3, 0.34, 0.56]} radius={0.08} color={coatColor} position={[0, -0.04, 0.24]} rotation={[0.32, 0, 0]} outlineThickness={0.016} />
          <group position={[0, 0.38, 0.48]} rotation={[-0.12 + idleHead, 0, 0]}>
            <OutlinedRoundedBox args={[0.28, 0.76, 0.3]} radius={0.08} color={coatColor} outlineThickness={0.016} />
            <group position={[0, 0.42, 0.14]} rotation={[0.08, 0, 0]}>
              <OutlinedRoundedBox args={[0.32, 0.28, 0.56]} radius={0.07} color={coatColor} outlineThickness={0.015} />
              <OutlinedRoundedBox args={[0.34, 0.06, 0.12]} radius={0.02} color="#3C2418" surfaceTexture="leather" position={[0, 0, 0.16]} outlineThickness={0.01} />
              <OutlinedRoundedBox args={[0.08, 0.12, 0.08]} radius={0.02} color={coatColor} position={[-0.13, 0.16, -0.14]} outlineThickness={0.01} />
              <OutlinedRoundedBox args={[0.08, 0.12, 0.08]} radius={0.02} color={coatColor} position={[0.13, 0.16, -0.14]} outlineThickness={0.01} />
            </group>
          </group>
        </group>

        <OutlinedRoundedBox args={[0.09, 0.5, 0.09]} radius={0.03} color="#876038" position={[0, 1.32, -0.82]} rotation={[0.22 + Math.sin(timeSec * 3.1) * 0.08, 0, 0]} outlineThickness={0.012} />

        {legs.map((leg, i) => (
          <group key={i} position={leg.pos} rotation={[leg.hipRot, 0, 0]}>
            <OutlinedRoundedBox args={[0.19, 0.58, 0.21]} radius={0.05} color={coatColor} position={[0, -0.28, 0]} outlineThickness={0.015} />
            <group position={[0, -0.56, 0]} rotation={[leg.kneeRot, 0, 0]}>
              <OutlinedRoundedBox args={[0.16, 0.54, 0.18]} radius={0.04} color={coatColor} position={[0, -0.26, 0]} outlineThickness={0.014} />
              <OutlinedRoundedBox args={[0.22, 0.12, 0.24]} radius={0.04} color="#533B27" position={[0, -0.54, 0.02]} outlineThickness={0.013} />
            </group>
          </group>
        ))}

        {children ? <group position={[0, 1.66, -0.04]}>{children}</group> : null}
      </group>
    </group>
  );
};

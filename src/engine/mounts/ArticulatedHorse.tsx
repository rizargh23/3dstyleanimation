import type React from 'react';
import { ContactShadowDisc, OutlinedRoundedBox } from '../core/materials';
import { type MountProps, ZERO_MOUNT_POS } from './types';

/**
 * Stylized Blocky-Beveled 3D Arabian Horse with true 2-joint articulated legs,
 * diagonal trot gait, arched neck, sculpted mane, leather saddle, and mounted rider socket.
 */
export const ArticulatedHorse: React.FC<MountProps> = ({
  position = ZERO_MOUNT_POS,
  rotationY = 0,
  timeSec,
  isMoving = false,
  coatColor = '#5E3B26',
  saddleColor = '#8B2E21',
  children,
}) => {
  const freq = 6.2;
  const phase = timeSec * freq;
  const headBob = isMoving ? Math.sin(phase) * 0.11 : Math.sin(timeSec * 1.9) * 0.06;
  const bodyBob = isMoving
    ? Math.abs(Math.sin(phase)) * 0.058
    : Math.sin(timeSec * 2.1) * 0.012;
  const bodyPitch = isMoving ? Math.cos(phase) * 0.04 : 0;

  const legs: Array<{
    pos: [number, number, number];
    hipRot: number;
    kneeRot: number;
  }> = [
    {
      pos: [-0.24, 0.96, 0.54],
      hipRot: isMoving ? Math.sin(phase) * 0.52 : 0,
      kneeRot: isMoving ? Math.max(0, Math.cos(phase)) * 0.85 : 0.05,
    },
    {
      pos: [0.24, 0.96, 0.54],
      hipRot: isMoving ? -Math.sin(phase) * 0.52 : 0,
      kneeRot: isMoving ? Math.max(0, -Math.cos(phase)) * 0.85 : 0.05,
    },
    {
      pos: [-0.24, 0.96, -0.54],
      hipRot: isMoving ? -Math.sin(phase) * 0.48 : 0,
      kneeRot: isMoving ? -Math.max(0, -Math.cos(phase)) * 0.65 : -0.06,
    },
    {
      pos: [0.24, 0.96, -0.54],
      hipRot: isMoving ? Math.sin(phase) * 0.48 : 0,
      kneeRot: isMoving ? -Math.max(0, Math.cos(phase)) * 0.65 : -0.06,
    },
  ];

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <ContactShadowDisc position={[0, 0.02, 0]} radiusX={0.72} radiusZ={1.22} opacity={0.7} />

      <group position={[0, bodyBob, 0]} rotation={[bodyPitch, 0, 0]}>
        <OutlinedRoundedBox args={[0.74, 0.68, 1.54]} radius={0.14} color={coatColor} position={[0, 1.24, 0]} outlineThickness={0.017} />

        <OutlinedRoundedBox args={[0.8, 0.22, 0.72]} radius={0.05} color={saddleColor} surfaceTexture="fabric" position={[0, 1.54, -0.06]} outlineThickness={0.015} />
        <OutlinedRoundedBox args={[0.56, 0.14, 0.56]} radius={0.05} color="#3D2418" surfaceTexture="leather" position={[0, 1.64, -0.06]} outlineThickness={0.013} />

        <group position={[0, 1.48, 0.68]} rotation={[-0.36 + headBob, Math.sin(timeSec * 1.1) * 0.07, 0]}>
          <OutlinedRoundedBox args={[0.32, 0.72, 0.36]} radius={0.08} color={coatColor} position={[0, 0.28, 0]} outlineThickness={0.016} />
          <OutlinedRoundedBox args={[0.12, 0.68, 0.14]} radius={0.04} color="#1E1410" position={[0, 0.32, -0.2]} outlineThickness={0.012} />
          <group position={[0, 0.62, 0.18]} rotation={[0.72, 0, 0]}>
            <OutlinedRoundedBox args={[0.28, 0.28, 0.56]} radius={0.07} color={coatColor} outlineThickness={0.015} />
            <OutlinedRoundedBox args={[0.3, 0.05, 0.1]} radius={0.02} color="#342016" surfaceTexture="leather" position={[0, 0, 0.16]} outlineThickness={0.01} />
            <OutlinedRoundedBox args={[0.07, 0.14, 0.08]} radius={0.02} color={coatColor} position={[-0.1, 0.18, -0.18]} outlineThickness={0.01} />
            <OutlinedRoundedBox args={[0.07, 0.14, 0.08]} radius={0.02} color={coatColor} position={[0.1, 0.18, -0.18]} outlineThickness={0.01} />
          </group>
        </group>

        <OutlinedRoundedBox args={[0.14, 0.68, 0.16]} radius={0.05} color="#1E1410" position={[0, 1.12, -0.84]} rotation={[0.28 + Math.sin(timeSec * 4.4) * 0.1, 0, 0]} outlineThickness={0.013} />

        {legs.map((leg, i) => (
          <group key={i} position={leg.pos} rotation={[leg.hipRot, 0, 0]}>
            <OutlinedRoundedBox args={[0.17, 0.48, 0.19]} radius={0.05} color={coatColor} position={[0, -0.22, 0]} outlineThickness={0.014} />
            <group position={[0, -0.44, 0]} rotation={[leg.kneeRot, 0, 0]}>
              <OutlinedRoundedBox args={[0.14, 0.46, 0.16]} radius={0.04} color={coatColor} position={[0, -0.22, 0]} outlineThickness={0.013} />
              <OutlinedRoundedBox args={[0.17, 0.12, 0.2]} radius={0.03} color="#1E1714" position={[0, -0.46, 0.02]} outlineThickness={0.012} />
            </group>
          </group>
        ))}

        {children ? <group position={[0, 1.24, -0.06]}>{children}</group> : null}
      </group>
    </group>
  );
};

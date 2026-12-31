import type React from 'react';
import { computeAnimalGaitPose } from '../animals/animalGaits';
import {
  ContactShadowDisc,
  OutlinedCapsule,
  OutlinedCylinder,
  OutlinedRoundedBox,
  OutlinedSphere,
} from '../core/materials';
import { type MountProps, ZERO_MOUNT_POS } from './types';

/**
 * Stylized Smooth Organic 3D Arabian Horse (v4.0) with capsule/sphere joints,
 * species-authentic diagonal trot gait via `computeAnimalGaitPose('horse', ...)`,
 * arched neck, sculpted mane, leather saddle, and preserved mounted rider socket.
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
  const pose = computeAnimalGaitPose('horse', isMoving ? 'trot' : 'idle', timeSec);

  const legPositions: Array<[number, number, number]> = [
    [-0.24, 0.96, 0.54],
    [0.24, 0.96, 0.54],
    [-0.24, 0.96, -0.54],
    [0.24, 0.96, -0.54],
  ];

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <ContactShadowDisc position={[0, 0.02, 0]} radiusX={0.72} radiusZ={1.22} opacity={0.7} />

      <group position={[0, pose.bodyBob, 0]} rotation={[pose.bodyPitch, 0, pose.bodyRoll]}>
        {/* Smooth organic barrel chest, torso & rump */}
        <OutlinedCapsule
          args={[0.34, 0.88, 10, 16]}
          color={coatColor}
          surfaceTexture="fabric"
          position={[0, 1.24, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          outlineThickness={0.017}
        />
        <OutlinedSphere
          args={[0.36, 14, 12]}
          color={coatColor}
          surfaceTexture="fabric"
          position={[0, 1.26, 0.44]}
          outlineThickness={0.016}
        />
        <OutlinedSphere
          args={[0.35, 14, 12]}
          color={coatColor}
          surfaceTexture="fabric"
          position={[0, 1.22, -0.44]}
          outlineThickness={0.016}
        />

        {/* Saddle & cloth */}
        <OutlinedRoundedBox
          args={[0.8, 0.22, 0.72]}
          radius={0.06}
          color={saddleColor}
          surfaceTexture="fabric"
          position={[0, 1.54, -0.06]}
          outlineThickness={0.015}
        />
        <OutlinedRoundedBox
          args={[0.56, 0.14, 0.56]}
          radius={0.05}
          color="#3D2418"
          surfaceTexture="leather"
          position={[0, 1.64, -0.06]}
          outlineThickness={0.013}
        />

        {/* Arched neck, mane & sculpted head */}
        <group position={[0, 1.48, 0.66]} rotation={[-0.36 + pose.neckPitch, pose.neckYaw, 0]}>
          <OutlinedCapsule
            args={[0.17, 0.52, 8, 14]}
            color={coatColor}
            surfaceTexture="fabric"
            position={[0, 0.3, 0.04]}
            outlineThickness={0.016}
          />
          <OutlinedRoundedBox
            args={[0.11, 0.66, 0.14]}
            radius={0.04}
            color="#1E1410"
            position={[0, 0.34, -0.18]}
            outlineThickness={0.012}
          />
          <group position={[0, 0.62, 0.18]} rotation={[0.72 + pose.headPitch, 0, 0]}>
            <OutlinedCapsule
              args={[0.14, 0.34, 8, 12]}
              color={coatColor}
              surfaceTexture="fabric"
              rotation={[Math.PI / 2, 0, 0]}
              outlineThickness={0.015}
            />
            <OutlinedRoundedBox
              args={[0.3, 0.05, 0.1]}
              radius={0.02}
              color="#342016"
              surfaceTexture="leather"
              position={[0, 0, 0.16]}
              outlineThickness={0.01}
            />
            <OutlinedCapsule
              args={[0.036, 0.12, 6, 8]}
              color={coatColor}
              position={[-0.1, 0.16, -0.18]}
              rotation={[-0.25, 0, -0.12]}
              outlineThickness={0.01}
            />
            <OutlinedCapsule
              args={[0.036, 0.12, 6, 8]}
              color={coatColor}
              position={[0.1, 0.16, -0.18]}
              rotation={[-0.25, 0, 0.12]}
              outlineThickness={0.01}
            />
          </group>
        </group>

        {/* Sweeping organic tail */}
        <group position={[0, 1.32, -0.8]} rotation={[0.28 + pose.tailSwing, pose.tailYaw, 0]}>
          <OutlinedCapsule
            args={[0.075, 0.56, 8, 10]}
            color="#1E1410"
            position={[0, -0.28, -0.05]}
            outlineThickness={0.013}
          />
        </group>

        {/* Smooth 2-joint capsule/sphere articulated legs */}
        {legPositions.map((pos, i) => {
          const leg = pose.legs[i] ?? { hip: 0, knee: 0 };
          return (
            <group key={i} position={pos} rotation={[leg.hip, 0, 0]}>
              <OutlinedSphere
                args={[0.1, 10, 8]}
                color={coatColor}
                surfaceTexture="fabric"
                outlineThickness={0.012}
              />
              <OutlinedCapsule
                args={[0.088, 0.32, 6, 12]}
                color={coatColor}
                surfaceTexture="fabric"
                position={[0, -0.22, 0]}
                outlineThickness={0.013}
              />
              <group position={[0, -0.44, 0]} rotation={[leg.knee, 0, 0]}>
                <OutlinedSphere
                  args={[0.078, 10, 8]}
                  color={coatColor}
                  surfaceTexture="fabric"
                  outlineThickness={0.011}
                />
                <OutlinedCapsule
                  args={[0.068, 0.32, 6, 12]}
                  color={coatColor}
                  surfaceTexture="fabric"
                  position={[0, -0.22, 0]}
                  outlineThickness={0.012}
                />
                <OutlinedCylinder
                  args={[0.084, 0.098, 0.11, 10]}
                  color="#1E1714"
                  position={[0, -0.46, 0.02]}
                  outlineThickness={0.012}
                />
              </group>
            </group>
          );
        })}

        {children ? <group position={[0, 1.24, -0.06]}>{children}</group> : null}
      </group>
    </group>
  );
};

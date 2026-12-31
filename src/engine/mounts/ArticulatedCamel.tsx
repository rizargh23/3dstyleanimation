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
 * Stylized Smooth Organic 3D Arabian Camel (v4.0) with capsule/sphere joints,
 * TRUE ipsilateral pacing gait via `computeAnimalGaitPose('camel', ...)`,
 * woven saddle, optional cargo panniers, and preserved mounted rider socket.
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
  const pose = computeAnimalGaitPose('camel', isMoving ? 'pace' : 'idle', timeSec);

  const legPositions: Array<[number, number, number]> = [
    [-0.3, 1.15, 0.54],
    [0.3, 1.15, 0.54],
    [-0.3, 1.15, -0.54],
    [0.3, 1.15, -0.54],
  ];

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <ContactShadowDisc position={[0, 0.02, 0]} radiusX={0.82} radiusZ={1.25} opacity={0.68} />

      <group position={[0, pose.bodyBob, 0]} rotation={[pose.bodyPitch, 0, pose.bodyRoll]}>
        {/* Smooth organic barrel torso & sculpted central hump */}
        <OutlinedCapsule
          args={[0.41, 0.84, 10, 16]}
          color={coatColor}
          surfaceTexture="fabric"
          position={[0, 1.48, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          outlineThickness={0.018}
        />
        <OutlinedSphere
          args={[0.38, 14, 12]}
          color={coatColor}
          surfaceTexture="fabric"
          position={[0, 1.96, -0.05]}
          scale={[0.88, 1.0, 1.12]}
          outlineThickness={0.017}
        />

        {/* Woven saddle & gold trim */}
        <OutlinedRoundedBox
          args={[0.96, 0.32, 0.88]}
          radius={0.07}
          color={saddleColor}
          surfaceTexture="fabric"
          position={[0, 1.84, -0.04]}
          outlineThickness={0.016}
        />
        <OutlinedRoundedBox
          args={[0.98, 0.08, 0.9]}
          radius={0.03}
          color="#D6A954"
          surfaceTexture="fabric"
          position={[0, 1.72, -0.04]}
          outlineThickness={0.012}
        />

        {hasCargoPacks ? (
          <>
            <OutlinedRoundedBox
              args={[0.3, 0.46, 0.66]}
              radius={0.08}
              color="#6B4C32"
              surfaceTexture="leather"
              position={[-0.58, 1.54, -0.05]}
              outlineThickness={0.015}
            />
            <OutlinedRoundedBox
              args={[0.3, 0.46, 0.66]}
              radius={0.08}
              color="#6B4C32"
              surfaceTexture="leather"
              position={[0.58, 1.54, -0.05]}
              outlineThickness={0.015}
            />
          </>
        ) : null}

        {/* Smooth S-curved camel neck & sculpted head */}
        <group position={[0, 1.42, 0.76]} rotation={[0.1 + pose.neckPitch * 0.5, pose.neckYaw, 0]}>
          <OutlinedCapsule
            args={[0.15, 0.44, 8, 12]}
            color={coatColor}
            surfaceTexture="fabric"
            position={[0, -0.02, 0.22]}
            rotation={[1.25, 0, 0]}
            outlineThickness={0.016}
          />
          <group position={[0, 0.38, 0.48]} rotation={[-0.12 + pose.neckPitch * 0.6, 0, 0]}>
            <OutlinedCapsule
              args={[0.14, 0.58, 8, 12]}
              color={coatColor}
              surfaceTexture="fabric"
              outlineThickness={0.016}
            />
            <group position={[0, 0.42, 0.14]} rotation={[0.08 + pose.headPitch, 0, 0]}>
              <OutlinedCapsule
                args={[0.14, 0.36, 8, 12]}
                color={coatColor}
                surfaceTexture="fabric"
                rotation={[Math.PI / 2, 0, 0]}
                outlineThickness={0.015}
              />
              <OutlinedRoundedBox
                args={[0.34, 0.06, 0.12]}
                radius={0.02}
                color="#3C2418"
                surfaceTexture="leather"
                position={[0, 0, 0.16]}
                outlineThickness={0.01}
              />
              <OutlinedSphere
                args={[0.065, 8, 8]}
                color={coatColor}
                position={[-0.13, 0.15, -0.14]}
                outlineThickness={0.01}
              />
              <OutlinedSphere
                args={[0.065, 8, 8]}
                color={coatColor}
                position={[0.13, 0.15, -0.14]}
                outlineThickness={0.01}
              />
            </group>
          </group>
        </group>

        {/* Tail */}
        <OutlinedCapsule
          args={[0.048, 0.44, 6, 8]}
          color="#876038"
          position={[0, 1.32, -0.82]}
          rotation={[0.22 + pose.tailSwing, pose.tailYaw, 0]}
          outlineThickness={0.012}
        />

        {/* Smooth 2-joint capsule/sphere ipsilateral pacing legs */}
        {legPositions.map((pos, i) => {
          const leg = pose.legs[i] ?? { hip: 0, knee: 0 };
          return (
            <group key={i} position={pos} rotation={[leg.hip, 0, 0]}>
              <OutlinedSphere
                args={[0.11, 10, 8]}
                color={coatColor}
                surfaceTexture="fabric"
                outlineThickness={0.013}
              />
              <OutlinedCapsule
                args={[0.095, 0.4, 6, 12]}
                color={coatColor}
                surfaceTexture="fabric"
                position={[0, -0.28, 0]}
                outlineThickness={0.014}
              />
              <group position={[0, -0.56, 0]} rotation={[leg.knee, 0, 0]}>
                <OutlinedSphere
                  args={[0.09, 10, 8]}
                  color={coatColor}
                  surfaceTexture="fabric"
                  outlineThickness={0.012}
                />
                <OutlinedCapsule
                  args={[0.078, 0.38, 6, 12]}
                  color={coatColor}
                  surfaceTexture="fabric"
                  position={[0, -0.26, 0]}
                  outlineThickness={0.013}
                />
                <OutlinedCylinder
                  args={[0.11, 0.13, 0.1, 12]}
                  color="#533B27"
                  position={[0, -0.54, 0.02]}
                  outlineThickness={0.013}
                />
              </group>
            </group>
          );
        })}

        {children ? <group position={[0, 1.66, -0.04]}>{children}</group> : null}
      </group>
    </group>
  );
};

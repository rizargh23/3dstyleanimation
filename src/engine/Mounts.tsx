import React from 'react';
import { ContactShadowDisc, OutlinedRoundedBox } from './materials';

export interface MountProps {
  position?: [number, number, number];
  rotationY?: number;
  timeSec: number;
  isMoving?: boolean;
  hasCargoPacks?: boolean;
  coatColor?: string;
  saddleColor?: string;
  children?: React.ReactNode; // Optional mounted rider in saddle socket!
}

/**
 * Stylized Blocky-Beveled 3D Arabian Camel v2 with true 2-joint articulated legs
 * (upper leg + bending knee/hock + hoof), pacing lateral gait, neck sway, woven saddle,
 * cargo panniers, and grounded contact shadow.
 */
export const ArticulatedCamel: React.FC<MountProps> = ({
  position = [0, 0, 0],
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

  // Camels walk with a lateral pacing gait (left pair moves together, right pair opposite)
  const legs: Array<{
    pos: [number, number, number];
    hipRot: number;
    kneeRot: number;
  }> = [
    // Front Left
    {
      pos: [-0.3, 1.15, 0.54],
      hipRot: isMoving ? Math.sin(phase) * 0.36 : 0,
      kneeRot: isMoving ? Math.max(0, Math.cos(phase)) * 0.58 : 0,
    },
    // Front Right
    {
      pos: [0.3, 1.15, 0.54],
      hipRot: isMoving ? -Math.sin(phase) * 0.36 : 0,
      kneeRot: isMoving ? Math.max(0, -Math.cos(phase)) * 0.58 : 0,
    },
    // Hind Left (pairs with Front Left, subtle lag)
    {
      pos: [-0.3, 1.15, -0.54],
      hipRot: isMoving ? Math.sin(phase - 0.35) * 0.34 : 0,
      kneeRot: isMoving ? -Math.max(0, Math.cos(phase - 0.35)) * 0.42 : 0,
    },
    // Hind Right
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
        {/* Main Barrel Torso */}
        <OutlinedRoundedBox
          args={[0.88, 0.78, 1.56]}
          radius={0.14}
          color={coatColor}
          surfaceTexture="fabric"
          position={[0, 1.48, 0]}
          outlineThickness={0.018}
        />

        {/* Sculpted Hump */}
        <OutlinedRoundedBox
          args={[0.58, 0.44, 0.68]}
          radius={0.14}
          color={coatColor}
          surfaceTexture="fabric"
          position={[0, 1.98, -0.05]}
          outlineThickness={0.017}
        />

        {/* Woven Saddle Blanket & Wooden Frame */}
        <OutlinedRoundedBox
          args={[0.96, 0.32, 0.88]}
          radius={0.06}
          color={saddleColor}
          surfaceTexture="fabric"
          position={[0, 1.84, -0.04]}
          outlineThickness={0.016}
        />
        <OutlinedRoundedBox
          args={[0.98, 0.08, 0.9]}
          radius={0.02}
          color="#D6A954"
          surfaceTexture="fabric"
          position={[0, 1.72, -0.04]}
          outlineThickness={0.012}
        />

        {/* Dual Cargo Pannier Packs */}
        {hasCargoPacks ? (
          <>
            <OutlinedRoundedBox
              args={[0.3, 0.46, 0.66]}
              radius={0.07}
              color="#6B4C32"
              surfaceTexture="leather"
              position={[-0.58, 1.54, -0.05]}
              outlineThickness={0.015}
            />
            <OutlinedRoundedBox
              args={[0.3, 0.46, 0.66]}
              radius={0.07}
              color="#6B4C32"
              surfaceTexture="leather"
              position={[0.58, 1.54, -0.05]}
              outlineThickness={0.015}
            />
          </>
        ) : null}

        {/* Articulated Curved Camel Neck & Head */}
        <group position={[0, 1.42, 0.78]} rotation={[0.1 + idleHead * 0.5, idleHead * 0.8, 0]}>
          <OutlinedRoundedBox
            args={[0.3, 0.34, 0.56]}
            radius={0.08}
            color={coatColor}
            position={[0, -0.04, 0.24]}
            rotation={[0.32, 0, 0]}
            outlineThickness={0.016}
          />
          <group position={[0, 0.38, 0.48]} rotation={[-0.12 + idleHead, 0, 0]}>
            <OutlinedRoundedBox
              args={[0.28, 0.76, 0.3]}
              radius={0.08}
              color={coatColor}
              outlineThickness={0.016}
            />
            {/* Head & Snout */}
            <group position={[0, 0.42, 0.14]} rotation={[0.08, 0, 0]}>
              <OutlinedRoundedBox
                args={[0.32, 0.28, 0.56]}
                radius={0.07}
                color={coatColor}
                outlineThickness={0.015}
              />
              {/* Bridle Strap */}
              <OutlinedRoundedBox
                args={[0.34, 0.06, 0.12]}
                radius={0.02}
                color="#3C2418"
                surfaceTexture="leather"
                position={[0, 0, 0.16]}
                outlineThickness={0.01}
              />
              {/* Ears */}
              <OutlinedRoundedBox args={[0.08, 0.12, 0.08]} radius={0.02} color={coatColor} position={[-0.13, 0.16, -0.14]} outlineThickness={0.01} />
              <OutlinedRoundedBox args={[0.08, 0.12, 0.08]} radius={0.02} color={coatColor} position={[0.13, 0.16, -0.14]} outlineThickness={0.01} />
            </group>
          </group>
        </group>

        {/* Tail */}
        <OutlinedRoundedBox
          args={[0.09, 0.5, 0.09]}
          radius={0.03}
          color="#876038"
          position={[0, 1.32, -0.82]}
          rotation={[0.22 + Math.sin(timeSec * 3.1) * 0.08, 0, 0]}
          outlineThickness={0.012}
        />

        {/* 4 True Two-Joint Articulated Legs (Hip/Shoulder + Knee/Hock) */}
        {legs.map((leg, i) => (
          <group key={i} position={leg.pos} rotation={[leg.hipRot, 0, 0]}>
            <OutlinedRoundedBox args={[0.19, 0.58, 0.21]} radius={0.05} color={coatColor} position={[0, -0.28, 0]} outlineThickness={0.015} />
            <group position={[0, -0.56, 0]} rotation={[leg.kneeRot, 0, 0]}>
              <OutlinedRoundedBox args={[0.16, 0.54, 0.18]} radius={0.04} color={coatColor} position={[0, -0.26, 0]} outlineThickness={0.014} />
              <OutlinedRoundedBox args={[0.22, 0.12, 0.24]} radius={0.04} color="#533B27" position={[0, -0.54, 0.02]} outlineThickness={0.013} />
            </group>
          </group>
        ))}

        {/* Optional Mounted Rider Socket (aligned cleanly above saddle blanket) */}
        {children ? <group position={[0, 1.66, -0.04]}>{children}</group> : null}
      </group>
    </group>
  );
};

/**
 * Stylized Blocky-Beveled 3D Arabian Horse v2 with true 2-joint articulated legs
 * (front knees + rear hocks), diagonal trot gait, arched neck, sculpted mane, leather saddle,
 * grounded contact shadow, and cleanly aligned mounted rider socket.
 */
export const ArticulatedHorse: React.FC<MountProps> = ({
  position = [0, 0, 0],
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

  // Authentic diagonal horse trot: (Front Left + Hind Right) opposite (Front Right + Hind Left)
  const legs: Array<{
    pos: [number, number, number];
    hipRot: number;
    kneeRot: number;
  }> = [
    // Front Left
    {
      pos: [-0.24, 0.96, 0.54],
      hipRot: isMoving ? Math.sin(phase) * 0.52 : 0,
      kneeRot: isMoving ? Math.max(0, Math.cos(phase)) * 0.85 : 0.05,
    },
    // Front Right
    {
      pos: [0.24, 0.96, 0.54],
      hipRot: isMoving ? -Math.sin(phase) * 0.52 : 0,
      kneeRot: isMoving ? Math.max(0, -Math.cos(phase)) * 0.85 : 0.05,
    },
    // Hind Left
    {
      pos: [-0.24, 0.96, -0.54],
      hipRot: isMoving ? -Math.sin(phase) * 0.48 : 0,
      kneeRot: isMoving ? -Math.max(0, -Math.cos(phase)) * 0.65 : -0.06,
    },
    // Hind Right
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
        {/* Sleek Chest & Barrel */}
        <OutlinedRoundedBox
          args={[0.74, 0.68, 1.54]}
          radius={0.14}
          color={coatColor}
          position={[0, 1.24, 0]}
          outlineThickness={0.017}
        />

        {/* Saddle Blanket & Leather Saddle */}
        <OutlinedRoundedBox
          args={[0.8, 0.22, 0.72]}
          radius={0.05}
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

        {/* Arched Neck, Mane & Head */}
        <group position={[0, 1.48, 0.68]} rotation={[-0.36 + headBob, Math.sin(timeSec * 1.1) * 0.07, 0]}>
          <OutlinedRoundedBox args={[0.32, 0.72, 0.36]} radius={0.08} color={coatColor} position={[0, 0.28, 0]} outlineThickness={0.016} />
          {/* Sculpted Dark Mane */}
          <OutlinedRoundedBox args={[0.12, 0.68, 0.14]} radius={0.04} color="#1E1410" position={[0, 0.32, -0.2]} outlineThickness={0.012} />
          {/* Head */}
          <group position={[0, 0.62, 0.18]} rotation={[0.72, 0, 0]}>
            <OutlinedRoundedBox args={[0.28, 0.28, 0.56]} radius={0.07} color={coatColor} outlineThickness={0.015} />
            <OutlinedRoundedBox args={[0.3, 0.05, 0.1]} radius={0.02} color="#342016" surfaceTexture="leather" position={[0, 0, 0.16]} outlineThickness={0.01} />
            <OutlinedRoundedBox args={[0.07, 0.14, 0.08]} radius={0.02} color={coatColor} position={[-0.1, 0.18, -0.18]} outlineThickness={0.01} />
            <OutlinedRoundedBox args={[0.07, 0.14, 0.08]} radius={0.02} color={coatColor} position={[0.1, 0.18, -0.18]} outlineThickness={0.01} />
          </group>
        </group>

        {/* Flowing Tail */}
        <OutlinedRoundedBox
          args={[0.14, 0.68, 0.16]}
          radius={0.05}
          color="#1E1410"
          position={[0, 1.12, -0.84]}
          rotation={[0.28 + Math.sin(timeSec * 4.4) * 0.1, 0, 0]}
          outlineThickness={0.013}
        />

        {/* 4 True Two-Joint Articulated Horse Legs (Shoulder/Hip + Bending Knee/Hock) */}
        {legs.map((leg, i) => (
          <group key={i} position={leg.pos} rotation={[leg.hipRot, 0, 0]}>
            <OutlinedRoundedBox args={[0.17, 0.48, 0.19]} radius={0.05} color={coatColor} position={[0, -0.22, 0]} outlineThickness={0.014} />
            <group position={[0, -0.44, 0]} rotation={[leg.kneeRot, 0, 0]}>
              <OutlinedRoundedBox args={[0.14, 0.46, 0.16]} radius={0.04} color={coatColor} position={[0, -0.22, 0]} outlineThickness={0.013} />
              <OutlinedRoundedBox args={[0.17, 0.12, 0.2]} radius={0.03} color="#1E1714" position={[0, -0.46, 0.02]} outlineThickness={0.012} />
            </group>
          </group>
        ))}

        {/* Mounted Rider Socket (raised cleanly so straddled legs sit outside barrel) */}
        {children ? <group position={[0, 1.24, -0.06]}>{children}</group> : null}
      </group>
    </group>
  );
};

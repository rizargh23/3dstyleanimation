import React from 'react';
import { OutlinedRoundedBox } from './materials';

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
 * Stylized Blocky-Beveled 3D Arabian Camel with articulated legs, neck, head,
 * hump, woven saddle blanket, and dual cargo panniers.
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
  const gait = isMoving ? Math.sin(timeSec * 5.2) : 0;
  const idleHead = Math.sin(timeSec * 1.4) * 0.08;
  const bodyBob = isMoving ? Math.abs(Math.sin(timeSec * 5.2)) * 0.05 : Math.sin(timeSec * 1.8) * 0.015;

  return (
    <group position={[position[0], position[1] + bodyBob, position[2]]} rotation={[0, rotationY, 0]}>
      {/* Main Barrel Torso */}
      <OutlinedRoundedBox
        args={[0.88, 0.78, 1.56]}
        radius={0.14}
        color={coatColor}
        position={[0, 1.48, 0]}
        outlineThickness={0.026}
      />

      {/* Sculpted Hump */}
      <OutlinedRoundedBox
        args={[0.58, 0.44, 0.68]}
        radius={0.14}
        color={coatColor}
        position={[0, 1.98, -0.05]}
        outlineThickness={0.024}
      />

      {/* Woven Saddle Blanket & Wooden Frame */}
      <OutlinedRoundedBox
        args={[0.96, 0.32, 0.88]}
        radius={0.06}
        color={saddleColor}
        position={[0, 1.84, -0.04]}
        outlineThickness={0.022}
      />
      <OutlinedRoundedBox
        args={[0.98, 0.08, 0.9]}
        radius={0.02}
        color="#D6A954"
        position={[0, 1.72, -0.04]}
        outlineThickness={0.014}
      />

      {/* Dual Cargo Pannier Packs */}
      {hasCargoPacks ? (
        <>
          <OutlinedRoundedBox
            args={[0.3, 0.46, 0.66]}
            radius={0.07}
            color="#6B4C32"
            position={[-0.58, 1.54, -0.05]}
            outlineThickness={0.02}
          />
          <OutlinedRoundedBox
            args={[0.3, 0.46, 0.66]}
            radius={0.07}
            color="#6B4C32"
            position={[0.58, 1.54, -0.05]}
            outlineThickness={0.02}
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
          outlineThickness={0.022}
        />
        <group position={[0, 0.38, 0.48]} rotation={[-0.12 + idleHead, 0, 0]}>
          <OutlinedRoundedBox
            args={[0.28, 0.76, 0.3]}
            radius={0.08}
            color={coatColor}
            outlineThickness={0.022}
          />
          {/* Head & Snout */}
          <group position={[0, 0.42, 0.14]} rotation={[0.08, 0, 0]}>
            <OutlinedRoundedBox
              args={[0.32, 0.28, 0.56]}
              radius={0.07}
              color={coatColor}
              outlineThickness={0.022}
            />
            {/* Bridle Strap */}
            <OutlinedRoundedBox
              args={[0.34, 0.06, 0.12]}
              radius={0.02}
              color="#3C2418"
              position={[0, 0, 0.16]}
              outlineThickness={0.012}
            />
            {/* Ears */}
            <OutlinedRoundedBox args={[0.08, 0.12, 0.08]} radius={0.02} color={coatColor} position={[-0.13, 0.16, -0.14]} outlineThickness={0.012} />
            <OutlinedRoundedBox args={[0.08, 0.12, 0.08]} radius={0.02} color={coatColor} position={[0.13, 0.16, -0.14]} outlineThickness={0.012} />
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
        outlineThickness={0.014}
      />

      {/* 4 Articulated Legs */}
      {[
        { pos: [-0.3, 1.15, 0.54] as [number, number, number], rot: gait * 0.36 },
        { pos: [0.3, 1.15, 0.54] as [number, number, number], rot: -gait * 0.36 },
        { pos: [-0.3, 1.15, -0.54] as [number, number, number], rot: -gait * 0.36 },
        { pos: [0.3, 1.15, -0.54] as [number, number, number], rot: gait * 0.36 },
      ].map((leg, i) => (
        <group key={i} position={leg.pos} rotation={[leg.rot, 0, 0]}>
          <OutlinedRoundedBox args={[0.19, 0.62, 0.21]} radius={0.05} color={coatColor} position={[0, -0.3, 0]} outlineThickness={0.02} />
          <OutlinedRoundedBox args={[0.16, 0.58, 0.18]} radius={0.04} color={coatColor} position={[0, -0.84, 0]} outlineThickness={0.018} />
          <OutlinedRoundedBox args={[0.22, 0.12, 0.24]} radius={0.04} color="#533B27" position={[0, -1.1, 0.02]} outlineThickness={0.016} />
        </group>
      ))}

      {/* Optional Mounted Rider Socket */}
      {children ? <group position={[0, 1.56, -0.04]}>{children}</group> : null}
    </group>
  );
};

/**
 * Stylized Blocky-Beveled 3D Arabian Horse with articulated trotting/idle gait,
 * arched neck, sculpted mane, saddle, and mounted rider socket.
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
  const trot = isMoving ? Math.sin(timeSec * 6.2) : 0;
  const headBob = isMoving ? Math.sin(timeSec * 6.2) * 0.1 : Math.sin(timeSec * 1.9) * 0.06;
  const bodyBob = isMoving ? Math.abs(Math.sin(timeSec * 6.2)) * 0.055 : Math.sin(timeSec * 2.1) * 0.012;

  return (
    <group position={[position[0], position[1] + bodyBob, position[2]]} rotation={[0, rotationY, 0]}>
      {/* Sleek Chest & Barrel */}
      <OutlinedRoundedBox
        args={[0.74, 0.68, 1.54]}
        radius={0.14}
        color={coatColor}
        position={[0, 1.24, 0]}
        outlineThickness={0.024}
      />

      {/* Saddle Blanket & Leather Saddle */}
      <OutlinedRoundedBox
        args={[0.8, 0.22, 0.72]}
        radius={0.05}
        color={saddleColor}
        position={[0, 1.54, -0.06]}
        outlineThickness={0.02}
      />
      <OutlinedRoundedBox
        args={[0.56, 0.14, 0.56]}
        radius={0.05}
        color="#3D2418"
        position={[0, 1.64, -0.06]}
        outlineThickness={0.016}
      />

      {/* Arched Neck, Mane & Head */}
      <group position={[0, 1.48, 0.68]} rotation={[-0.36 + headBob, Math.sin(timeSec * 1.1) * 0.07, 0]}>
        <OutlinedRoundedBox args={[0.32, 0.72, 0.36]} radius={0.08} color={coatColor} position={[0, 0.28, 0]} outlineThickness={0.022} />
        {/* Sculpted Dark Mane */}
        <OutlinedRoundedBox args={[0.12, 0.68, 0.14]} radius={0.04} color="#1E1410" position={[0, 0.32, -0.2]} outlineThickness={0.014} />
        {/* Head */}
        <group position={[0, 0.62, 0.18]} rotation={[0.72, 0, 0]}>
          <OutlinedRoundedBox args={[0.28, 0.28, 0.56]} radius={0.07} color={coatColor} outlineThickness={0.022} />
          <OutlinedRoundedBox args={[0.3, 0.05, 0.1]} radius={0.02} color="#342016" position={[0, 0, 0.16]} outlineThickness={0.012} />
          <OutlinedRoundedBox args={[0.07, 0.14, 0.08]} radius={0.02} color={coatColor} position={[-0.1, 0.18, -0.18]} outlineThickness={0.012} />
          <OutlinedRoundedBox args={[0.07, 0.14, 0.08]} radius={0.02} color={coatColor} position={[0.1, 0.18, -0.18]} outlineThickness={0.012} />
        </group>
      </group>

      {/* Flowing Tail */}
      <OutlinedRoundedBox
        args={[0.14, 0.68, 0.16]}
        radius={0.05}
        color="#1E1410"
        position={[0, 1.12, -0.84]}
        rotation={[0.28 + Math.sin(timeSec * 4.4) * 0.1, 0, 0]}
        outlineThickness={0.016}
      />

      {/* 4 Articulated Horse Legs */}
      {[
        { pos: [-0.24, 0.96, 0.54] as [number, number, number], rot: trot * 0.5 },
        { pos: [0.24, 0.96, 0.54] as [number, number, number], rot: -trot * 0.5 },
        { pos: [-0.24, 0.96, -0.54] as [number, number, number], rot: -trot * 0.5 },
        { pos: [0.24, 0.96, -0.54] as [number, number, number], rot: trot * 0.5 },
      ].map((leg, i) => (
        <group key={i} position={leg.pos} rotation={[leg.rot, 0, 0]}>
          <OutlinedRoundedBox args={[0.17, 0.52, 0.19]} radius={0.05} color={coatColor} position={[0, -0.24, 0]} outlineThickness={0.018} />
          <OutlinedRoundedBox args={[0.14, 0.48, 0.16]} radius={0.04} color={coatColor} position={[0, -0.68, 0]} outlineThickness={0.016} />
          <OutlinedRoundedBox args={[0.17, 0.12, 0.2]} radius={0.03} color="#1E1714" position={[0, -0.92, 0.02]} outlineThickness={0.014} />
        </group>
      ))}

      {/* Mounted Rider Socket */}
      {children ? <group position={[0, 1.18, -0.06]}>{children}</group> : null}
    </group>
  );
};

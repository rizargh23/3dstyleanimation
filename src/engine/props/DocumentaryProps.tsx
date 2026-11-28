import type React from 'react';
import { useMemo } from 'react';
import * as THREE from 'three';
import {
  ContactShadowDisc,
  getDistanceOutlineMaterial,
  getStylizedToonMaterial,
  OutlinedCylinder,
  OutlinedRoundedBox,
  useLightingMood,
} from '../core/materials';
import { VolumetricLightCone } from '../environment/VolumetricLightCone';

let cachedValveTorusGeo: THREE.TorusGeometry | null = null;
let cachedElbowTorusGeo: THREE.TorusGeometry | null = null;

function getHighSegValveTorus(): THREE.TorusGeometry {
  if (!cachedValveTorusGeo) {
    // 32 tubular segments for silky-smooth silhouette in close-up shots!
    cachedValveTorusGeo = new THREE.TorusGeometry(0.31, 0.036, 12, 32);
  }
  return cachedValveTorusGeo;
}

function getHighSegElbowTorus(): THREE.TorusGeometry {
  if (!cachedElbowTorusGeo) {
    cachedElbowTorusGeo = new THREE.TorusGeometry(0.22, 0.105, 12, 24, Math.PI / 2);
  }
  return cachedElbowTorusGeo;
}

/**
 * High-Detail Composite Industrial Valve & Pipe Assembly (Hero Prop):
 * - Vertical & horizontal flanged pipes with elbow bend (24-seg)
 * - Bolt rings, wall mounting brackets, analog pressure gauge with needle
 * - Crisp 32-segment red valve wheel with 4 spokes (deterministic rotation via timeSec)
 */
export const ValveWheelPipe: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
  pipeColor?: string;
  wheelColor?: string;
  wheelSpinSpeed?: number;
  timeSec: number;
}> = ({
  position,
  rotationY = 0,
  scale = 1,
  pipeColor = '#566470',
  wheelColor = '#C43A2B',
  wheelSpinSpeed = 0.8,
  timeSec,
}) => {
  const mood = useLightingMood();
  const torusGeo = useMemo(() => getHighSegValveTorus(), []);
  const elbowGeo = useMemo(() => getHighSegElbowTorus(), []);

  const wheelMat = useMemo(
    () =>
      getStylizedToonMaterial({
        color: wheelColor,
        surfaceTexture: 'metal',
        mood,
      }),
    [wheelColor, mood]
  );

  const pipeMat = useMemo(
    () =>
      getStylizedToonMaterial({
        color: pipeColor,
        surfaceTexture: 'rust-metal',
        mood,
      }),
    [pipeColor, mood]
  );

  const heroOutlineMat = useMemo(
    () =>
      getDistanceOutlineMaterial(0.013, mood.outlineColor, mood.fogColor, mood.fogNear, mood.fogFar),
    [mood]
  );

  const wheelSpin = Math.sin(timeSec * 2.8) * 0.65 + timeSec * wheelSpinSpeed;
  const gaugeNeedleRot = -0.7 + Math.sin(timeSec * 3.4) * 0.35;

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={[scale, scale, scale]}>
      <ContactShadowDisc position={[0, 0.02, 0]} radiusX={0.55} radiusZ={0.45} opacity={0.55} />

      {/* Main vertical steel riser pipe (24 segments) */}
      <OutlinedCylinder args={[0.105, 0.105, 2.35, 24]} color={pipeColor} surfaceTexture="rust-metal" position={[0, 1.18, 0]} outlineLayer="hero" outlineThickness={0.013} />

      {/* Floor base flange + mid joint flange + top flange */}
      {[0.06, 0.92, 1.58, 2.18].map((fy, i) => (
        <group key={i} position={[0, fy, 0]}>
          <OutlinedCylinder args={[0.165, 0.165, 0.055, 24]} color="#3F4B56" surfaceTexture="metal" outlineLayer="hero" outlineThickness={0.011} />
          {/* 4 perimeter flange bolts */}
          {[0, 1, 2, 3].map((b) => {
            const ang = (b / 4) * Math.PI * 2 + Math.PI / 4;
            return (
              <OutlinedCylinder
                key={b}
                args={[0.018, 0.018, 0.08, 6]}
                color="#8A96A2"
                position={[Math.cos(ang) * 0.138, 0, Math.sin(ang) * 0.138]}
                outlineLayer="none"
              />
            );
          })}
        </group>
      ))}

      {/* Curved pipe elbow & horizontal branch */}
      <group position={[0.22, 2.35, 0]} rotation={[0, 0, Math.PI / 2]}>
        <mesh geometry={elbowGeo} material={pipeMat} castShadow receiveShadow />
        <mesh geometry={elbowGeo} material={heroOutlineMat} />
      </group>
      <OutlinedCylinder
        args={[0.105, 0.105, 1.1, 24]}
        color={pipeColor}
        surfaceTexture="rust-metal"
        position={[0.76, 2.57, 0]}
        rotation={[0, 0, Math.PI / 2]}
        outlineLayer="prop"
        outlineThickness={0.012}
      />

      {/* Heavy steel mounting bracket */}
      <OutlinedRoundedBox args={[0.36, 0.08, 0.28]} radius={0.01} color="#343D46" surfaceTexture="metal" position={[0, 0.55, -0.14]} outlineLayer="prop" outlineThickness={0.01} />

      {/* Analog Pressure Gauge */}
      <group position={[0.21, 1.72, 0.04]} rotation={[0, 0, -0.25]}>
        <OutlinedCylinder args={[0.024, 0.024, 0.16, 12]} color="#7D8892" rotation={[0, 0, Math.PI / 2]} position={[-0.08, 0, 0]} outlineLayer="prop" outlineThickness={0.008} />
        <OutlinedCylinder args={[0.12, 0.12, 0.055, 24]} color="#2E3640" surfaceTexture="metal" rotation={[Math.PI / 2, 0, 0]} position={[0.02, 0.05, 0]} outlineLayer="hero" outlineThickness={0.01} />
        <mesh position={[0.02, 0.05, 0.032]}>
          <circleGeometry args={[0.098, 24]} />
          <meshBasicMaterial color="#F3EFE4" />
        </mesh>
        {/* Red danger zone arc & moving needle */}
        <mesh position={[0.02, 0.05, 0.035]} rotation={[0, 0, gaugeNeedleRot]}>
          <planeGeometry args={[0.014, 0.082]} />
          <meshBasicMaterial color="#C83426" />
        </mesh>
      </group>

      {/* High-Segment Hero Valve Wheel Assembly (chest height y = 1.24 for character interaction!) */}
      <group position={[0, 1.24, 0.24]}>
        {/* Valve stem */}
        <OutlinedCylinder args={[0.044, 0.044, 0.26, 16]} color="#8C97A2" surfaceTexture="metal" rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.1]} outlineLayer="hero" outlineThickness={0.01} />
        {/* Rotating 32-seg wheel + 4 spokes + center hub */}
        <group rotation={[0, 0, wheelSpin]}>
          <mesh geometry={torusGeo} material={wheelMat} castShadow receiveShadow />
          <mesh geometry={torusGeo} material={heroOutlineMat} />
          <OutlinedCylinder args={[0.02, 0.02, 0.6, 12]} color={wheelColor} surfaceTexture="metal" outlineLayer="hero" outlineThickness={0.009} />
          <OutlinedCylinder args={[0.02, 0.02, 0.6, 12]} color={wheelColor} surfaceTexture="metal" rotation={[0, 0, Math.PI / 2]} outlineLayer="hero" outlineThickness={0.009} />
          <OutlinedCylinder args={[0.065, 0.065, 0.06, 16]} color="#2D343D" surfaceTexture="metal" rotation={[Math.PI / 2, 0, 0]} outlineLayer="hero" outlineThickness={0.01} />
        </group>
      </group>
    </group>
  );
};

/**
 * Sharp Composite Documentary Control Panel Console:
 * Slanted housing, recessed backlit readout screen, status indicator lights, toggle switches & lever.
 */
export const ControlPanelProp: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
  alertMode?: 'normal' | 'warning' | 'critical';
  timeSec: number;
}> = ({ position, rotationY = 0, scale = 1, alertMode = 'normal', timeSec }) => {
  const pulse = 0.72 + Math.sin(timeSec * 8) * 0.28;
  const ledColor =
    alertMode === 'critical' ? '#FF4632' : alertMode === 'warning' ? '#F5A623' : '#4AD496';
  const screenColor =
    alertMode === 'critical' ? '#3B181A' : alertMode === 'warning' ? '#2F2716' : '#16323B';

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={[scale, scale, scale]}>
      <ContactShadowDisc position={[0, 0.02, 0]} radiusX={0.68} radiusZ={0.5} opacity={0.55} />

      {/* Lower steel cabinet pedestal */}
      <OutlinedRoundedBox args={[1.08, 0.96, 0.62]} radius={0.022} color="#3D4752" surfaceTexture="metal" position={[0, 0.48, 0]} outlineLayer="hero" outlineThickness={0.014} />
      {/* Base kickplate */}
      <OutlinedRoundedBox args={[1.12, 0.1, 0.66]} radius={0.012} color="#262D35" position={[0, 0.05, 0]} outlineLayer="prop" outlineThickness={0.01} />

      {/* Slanted upper instrument console */}
      <group position={[0, 1.08, 0.04]} rotation={[0.42, 0, 0]}>
        <OutlinedRoundedBox args={[1.04, 0.24, 0.56]} radius={0.02} color="#4B5764" surfaceTexture="metal" outlineLayer="hero" outlineThickness={0.013} />
        {/* Recessed monitor bezel */}
        <OutlinedRoundedBox args={[0.48, 0.06, 0.34]} radius={0.01} color="#1E242B" position={[-0.22, 0.12, -0.02]} outlineLayer="prop" outlineThickness={0.008} />
        <mesh position={[-0.22, 0.153, -0.02]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.41, 0.27]} />
          <meshBasicMaterial color={screenColor} />
        </mesh>
        {/* Crisp waveform / bar readout lines on screen */}
        {[-0.08, 0, 0.08].map((bx, idx) => (
          <mesh key={idx} position={[-0.22 + bx, 0.156, -0.02]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.045, 0.08 + Math.abs(Math.sin(timeSec * 3 + idx * 1.4)) * 0.12]} />
            <meshBasicMaterial color={ledColor} />
          </mesh>
        ))}

        {/* Status LEDs & physical toggle switches */}
        {[0.14, 0.26, 0.38].map((sx, idx) => (
          <group key={idx} position={[sx, 0.13, -0.08]}>
            <mesh position={[0, 0.01, 0]}>
              <cylinderGeometry args={[0.024, 0.024, 0.02, 12]} />
              <meshBasicMaterial color={idx === 0 ? ledColor : idx === 1 ? '#F2B84B' : '#58B9D6'} />
            </mesh>
            <OutlinedCylinder
              args={[0.012, 0.014, 0.075, 10]}
              color="#B7C2CC"
              position={[0, 0.02, 0.16]}
              rotation={[idx === 1 ? -0.35 : 0.35, 0, 0]}
              outlineLayer="none"
            />
          </group>
        ))}

        {/* Heavy side control lever */}
        <group position={[0.42, 0.12, 0.14]} rotation={[Math.sin(timeSec * 1.8) * 0.25 - 0.2, 0, 0]}>
          <OutlinedCylinder args={[0.014, 0.014, 0.2, 10]} color="#9BA6B0" position={[0, 0.1, 0]} outlineLayer="none" />
          <OutlinedRoundedBox args={[0.055, 0.055, 0.055]} radius={0.02} color="#C93B2B" position={[0, 0.21, 0]} outlineLayer="hero" outlineThickness={0.008} />
        </group>
      </group>

      {/* Subtle practical console glow */}
      <pointLight position={[0, 1.38, 0.22]} color={ledColor} intensity={1.8 * pulse} distance={4.5} decay={2} />
    </group>
  );
};

/**
 * Mounted/Hanging Practical Documentary Lamp with Fake Volumetric Light Cone.
 */
export const PracticalLampProp: React.FC<{
  position: [number, number, number];
  rotation?: [number, number, number];
  color?: string;
  coneLength?: number;
  coneRadius?: number;
}> = ({
  position,
  rotation = [0, 0, 0],
  color = '#FFE0A6',
  coneLength = 3.2,
  coneRadius = 1.15,
}) => {
  return (
    <group position={position} rotation={rotation}>
      <OutlinedCylinder args={[0.03, 0.03, 0.45, 10]} color="#2A313A" position={[0, 0.22, 0]} outlineLayer="prop" outlineThickness={0.009} />
      <OutlinedCylinder args={[0.08, 0.24, 0.16, 18]} color="#3A4450" surfaceTexture="metal" position={[0, 0, 0]} outlineLayer="prop" outlineThickness={0.011} />
      <mesh position={[0, -0.08, 0]}>
        <sphereGeometry args={[0.075, 12, 10]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <VolumetricLightCone
        position={[0, -0.06, 0]}
        length={coneLength}
        radius={coneRadius}
        color={color}
      />
      <pointLight position={[0, -0.22, 0]} color={color} intensity={5.2} distance={9.5} decay={2} />
    </group>
  );
};

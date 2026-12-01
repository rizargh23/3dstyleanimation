import type React from 'react';
import { useMemo } from 'react';
import * as THREE from 'three';

/**
 * Stylized Cel-Shaded Pulsing Afterburner Cone (blue Mach shock core + warm amber outer flame).
 * 100% deterministic via `timeSec`.
 */
export const AfterburnerVfx: React.FC<{
  timeSec: number;
  position?: [number, number, number];
  scale?: number;
  color?: string;
  secondaryColor?: string;
  dualSpacing?: number;
}> = ({
  timeSec,
  position = [0, 0, 2.3],
  scale = 1,
  color = '#52C7FF',
  secondaryColor = '#FF8C36',
  dualSpacing = 0.25,
}) => {
  const outerGeo = useMemo(() => {
    const g = new THREE.ConeGeometry(0.18, 1.35, 12, 1, true);
    g.rotateX(Math.PI / 2);
    g.translate(0, 0, 0.68);
    return g;
  }, []);
  const coreGeo = useMemo(() => {
    const g = new THREE.ConeGeometry(0.1, 0.85, 10);
    g.rotateX(Math.PI / 2);
    g.translate(0, 0, 0.42);
    return g;
  }, []);

  const pulse = 1 + Math.sin(timeSec * 36) * 0.14 + Math.cos(timeSec * 53) * 0.06;
  const offsets = dualSpacing > 0 ? [-dualSpacing, dualSpacing] : [0];

  return (
    <group position={position} scale={scale}>
      {offsets.map((x, idx) => (
        <group key={idx} position={[x, 0, 0]} scale={[1, 1, pulse]}>
          <mesh geometry={outerGeo}>
            <meshBasicMaterial
              color={secondaryColor}
              transparent
              opacity={0.62}
              side={THREE.DoubleSide}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
          <mesh geometry={coreGeo}>
            <meshBasicMaterial
              color={color}
              transparent
              opacity={0.92}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/**
 * Stylized High-Altitude Contrails & Wingtip Vortices Ribbons trailing behind aircraft (`+Z`).
 */
export const ContrailsVfx: React.FC<{
  timeSec: number;
  wingSpanHalf?: number;
  length?: number;
  position?: [number, number, number];
  color?: string;
}> = ({
  timeSec,
  wingSpanHalf = 1.75,
  length = 11.5,
  position = [0, 0, 1.15],
  color = '#EEF6FC',
}) => {
  const ribbonGeo = useMemo(() => {
    const g = new THREE.PlaneGeometry(0.12, length, 1, 16);
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0, length * 0.5);
    return g;
  }, [length]);

  const shimmer = 0.52 + Math.sin(timeSec * 4.5) * 0.08;

  return (
    <group position={position}>
      {[-wingSpanHalf, wingSpanHalf].map((x, idx) => (
        <group key={idx} position={[x, 0, 0]}>
          <mesh geometry={ribbonGeo}>
            <meshBasicMaterial
              color={color}
              transparent
              opacity={shimmer}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
          <mesh geometry={ribbonGeo} rotation={[0, 0, Math.PI / 2]}>
            <meshBasicMaterial
              color={color}
              transparent
              opacity={shimmer * 0.85}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/**
 * Stylized Prandtl-Glauert Mach / Transonic Vapor Cone around fuselage.
 */
export const MachVaporConeVfx: React.FC<{
  timeSec: number;
  position?: [number, number, number];
  scale?: number;
}> = ({ timeSec, position = [0, 0, 0.35], scale = 1 }) => {
  const coneGeo = useMemo(() => {
    const g = new THREE.ConeGeometry(1.55, 1.15, 24, 1, true);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  const pulse = 1 + Math.sin(timeSec * 18) * 0.04;

  return (
    <mesh geometry={coneGeo} position={position} scale={[scale * pulse, scale * pulse, scale]}>
      <meshBasicMaterial
        color="#F2F8FF"
        transparent
        opacity={0.46}
        side={THREE.DoubleSide}
        depthWrite={false}
      />
    </mesh>
  );
};

/**
 * Stylized Missile Launch & Smoke Trail from an internal weapons bay.
 */
export const MissileLaunchVfx: React.FC<{
  timeSec: number;
  startSec?: number;
  position?: [number, number, number];
}> = ({ timeSec, startSec = 0, position = [0, -0.42, 0.2] }) => {
  const elapsed = Math.max(0, timeSec - startSec);
  if (elapsed <= 0.01) return null;

  const bodyGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.036, 0.042, 0.95, 10);
    g.rotateX(Math.PI / 2);
    return g;
  }, []);
  const trailLen = Math.min(6.5, elapsed * 5.2);
  const travelZ = -elapsed * 5.8;
  const dropY = -Math.min(0.45, elapsed * 0.65);

  return (
    <group position={[position[0], position[1] + dropY, position[2] + travelZ]}>
      <mesh geometry={bodyGeo}>
        <meshBasicMaterial color="#F2F5F8" />
      </mesh>
      <mesh position={[0, 0, 0.48 + trailLen * 0.5]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.045, 0.14, trailLen, 8]} />
        <meshBasicMaterial color="#FFE1A8" transparent opacity={0.62} depthWrite={false} />
      </mesh>
    </group>
  );
};

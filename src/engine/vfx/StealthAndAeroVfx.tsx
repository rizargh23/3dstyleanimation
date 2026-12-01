import type React from 'react';
import { useMemo } from 'react';
import * as THREE from 'three';

/**
 * Stylized Stealth / Radar Pulse & Ray Deflection Visualization (v3.2):
 * - Expanding concentric emerald/cyan radar waves approaching the aircraft
 * - In `stealthMode: 'stealth'`: incoming beams cleanly DEFLECT AWAY at sawtooth stealth angles (B-2 / F-22)
 * - In `stealthMode: 'conventional'`: incoming beams BOUNCE DIRECTLY BACK in red alert pulses!
 */
export const RadarStealthVfx: React.FC<{
  timeSec: number;
  position?: [number, number, number];
  stealthMode?: 'stealth' | 'conventional';
  scale?: number;
  color?: string;
}> = ({
  timeSec,
  position = [0, 0.1, 0],
  stealthMode = 'stealth',
  scale = 1,
  color = '#38E0A8',
}) => {
  const ringGeo = useMemo(() => {
    const g = new THREE.RingGeometry(0.92, 1.0, 36);
    g.rotateX(-Math.PI / 2);
    return g;
  }, []);
  const rayGeo = useMemo(() => new THREE.BoxGeometry(0.055, 0.055, 2.6), []);

  const phase = (timeSec * 0.65) % 1;
  const isStealth = stealthMode === 'stealth';

  return (
    <group position={position} scale={scale}>
      {/* Expanding Concentric Radar Pulse Rings */}
      {[0, 0.33, 0.66].map((offset, idx) => {
        const p = (phase + offset) % 1;
        const radius = 0.8 + p * 5.2;
        const opacity = (1 - p) * 0.68;
        return (
          <mesh key={idx} geometry={ringGeo} scale={[radius, 1, radius]}>
            <meshBasicMaterial
              color={color}
              transparent
              opacity={opacity}
              side={THREE.DoubleSide}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        );
      })}

      {/* Incoming Radar Rays from front (-Z) */}
      {[-0.85, 0, 0.85].map((rx, idx) => {
        const travel = -4.2 + phase * 3.1;
        return (
          <mesh key={`in-${idx}`} geometry={rayGeo} position={[rx, 0.08, travel]}>
            <meshBasicMaterial
              color={color}
              transparent
              opacity={0.82}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        );
      })}

      {/* Deflected Stealth Rays (scatter sideways away from radar receiver!) vs Red Bounce-Back */}
      {isStealth
        ? [
            { x: -1.65, z: 0.35, ry: 0.92 },
            { x: 1.65, z: 0.35, ry: -0.92 },
            { x: -2.15, z: 0.95, ry: 1.15 },
            { x: 2.15, z: 0.95, ry: -1.15 },
          ].map((ray, idx) => {
            const p = (phase + idx * 0.14) % 1;
            const outDist = p * 2.4;
            return (
              <mesh
                key={`def-${idx}`}
                geometry={rayGeo}
                position={[
                  ray.x + Math.sin(ray.ry) * outDist,
                  0.14 + p * 0.45,
                  ray.z + Math.cos(ray.ry) * outDist * 0.4,
                ]}
                rotation={[0, ray.ry, 0]}
              >
                <meshBasicMaterial
                  color="#48C8FF"
                  transparent
                  opacity={(1 - p) * 0.85}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                />
              </mesh>
            );
          })
        : [-0.45, 0, 0.45].map((rx, idx) => {
            const bounceZ = -0.8 - phase * 3.6;
            return (
              <mesh key={`ret-${idx}`} geometry={rayGeo} position={[rx, 0.14, bounceZ]}>
                <meshBasicMaterial
                  color="#FF4738"
                  transparent
                  opacity={(1 - phase) * 0.95}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                />
              </mesh>
            );
          })}
    </group>
  );
};

/**
 * Color-Coded Aerodynamic Airflow Streamlines (cool blue intake -> warm amber exhaust/high pressure).
 */
export const AirflowStreamlinesVfx: React.FC<{
  timeSec: number;
  position?: [number, number, number];
  scale?: number;
}> = ({ timeSec, position = [0, 0, 0], scale = 1 }) => {
  const segGeo = useMemo(() => new THREE.BoxGeometry(0.045, 0.045, 0.72), []);
  const tracks = [-0.85, -0.42, 0.42, 0.85];

  return (
    <group position={position} scale={scale}>
      {tracks.map((yOff, tIdx) =>
        [0, 0.25, 0.5, 0.75].map((phaseOff, pIdx) => {
          const p = (timeSec * 0.95 + phaseOff + tIdx * 0.11) % 1;
          const z = -2.8 + p * 5.6;
          // Blue cool intake air -> transitions to warm orange after combustion zone (z > 0.2)
          const isHot = z > 0.25;
          const curveY = yOff * (1 - Math.exp(-Math.abs(z) * 0.7) * 0.32);
          return (
            <mesh key={`${tIdx}-${pIdx}`} geometry={segGeo} position={[0.18, curveY, z]}>
              <meshBasicMaterial
                color={isHot ? '#FF8B38' : '#4CC8FF'}
                transparent
                opacity={0.78}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
          );
        })
      )}
    </group>
  );
};

/**
 * Fighter Jet Flare Countermeasures (expanding bright decoy arcs trailing aft & downward).
 */
export const FlareCountermeasuresVfx: React.FC<{
  timeSec: number;
  position?: [number, number, number];
}> = ({ timeSec, position = [0, -0.2, 1.4] }) => {
  const flareGeo = useMemo(() => new THREE.SphereGeometry(0.11, 10, 8), []);

  return (
    <group position={position}>
      {[0, 1, 2, 3, 4, 5].map((idx) => {
        const side = idx % 2 === 0 ? -1 : 1;
        const p = (timeSec * 0.9 + idx * 0.16) % 1;
        const x = side * (0.4 + p * 2.2);
        const y = -p * p * 1.9;
        const z = p * 4.5;
        return (
          <mesh key={idx} geometry={flareGeo} position={[x, y, z]} scale={1.15 - p * 0.65}>
            <meshBasicMaterial
              color="#FFF0A8"
              transparent
              opacity={Math.max(0.08, 1 - p)}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        );
      })}
    </group>
  );
};

/**
 * Stylized Muzzle Flash Starburst for Tank / Naval Turret Firing.
 */
export const MuzzleFlashVfx: React.FC<{
  timeSec: number;
  startSec?: number;
  position?: [number, number, number];
  scale?: number;
}> = ({ timeSec, startSec = 0, position = [0, 0, 0], scale = 1 }) => {
  const elapsed = timeSec - startSec;
  if (elapsed < 0 || elapsed > 0.25) return null;
  const fade = 1 - elapsed / 0.25;
  const burstScale = scale * (0.65 + fade * 0.85);

  return (
    <group position={position} scale={burstScale}>
      <mesh>
        <octahedronGeometry args={[0.38, 0]} />
        <meshBasicMaterial
          color="#FFD66B"
          transparent
          opacity={fade * 0.92}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
};

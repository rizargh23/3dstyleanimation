import React, { useMemo } from 'react';
import { getToonGradientMap, OutlinedCylinder, OutlinedRoundedBox } from './materials';
import { createRng, range } from './prng';

/**
 * Modular 7th-Century Arabian Woven Wool Travel Tent (Diorama Kit)
 */
export const ArabianTent: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
  fabricColor?: string;
  trimColor?: string;
  warmInteriorGlow?: boolean;
}> = ({
  position,
  rotationY = 0,
  scale = 1,
  fabricColor = '#3E2A20',
  trimColor = '#7E5436',
  warmInteriorGlow = true,
}) => {
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={[scale, scale, scale]}>
      {/* Main pitched tent roof slabs (blocky-beveled diorama feel) */}
      <OutlinedRoundedBox
        args={[3.3, 0.16, 2.25]}
        radius={0.05}
        color={fabricColor}
        position={[0, 1.85, -0.78]}
        rotation={[0.46, 0, 0]}
        outlineThickness={0.03}
      />
      <OutlinedRoundedBox
        args={[3.3, 0.16, 2.25]}
        radius={0.05}
        color={fabricColor}
        position={[0, 1.85, 0.78]}
        rotation={[-0.46, 0, 0]}
        outlineThickness={0.03}
      />
      {/* Woven ridge beam & patterned trim stripe */}
      <OutlinedRoundedBox
        args={[3.36, 0.18, 0.26]}
        radius={0.05}
        color={trimColor}
        position={[0, 2.34, 0]}
        outlineThickness={0.024}
      />

      {/* Side & Back woven wool walls */}
      <OutlinedRoundedBox args={[0.14, 1.5, 3.2]} radius={0.04} color="#2F1F18" position={[-1.54, 0.78, 0]} outlineThickness={0.025} />
      <OutlinedRoundedBox args={[0.14, 1.5, 3.2]} radius={0.04} color="#2F1F18" position={[1.54, 0.78, 0]} outlineThickness={0.025} />
      <OutlinedRoundedBox args={[3.15, 1.5, 0.14]} radius={0.04} color="#281A14" position={[0, 0.78, -1.52]} outlineThickness={0.025} />

      {/* Support Wooden Poles */}
      <OutlinedCylinder args={[0.06, 0.07, 2.45, 8]} color="#5D3D26" position={[-1.42, 1.22, 1.38]} outlineThickness={0.016} />
      <OutlinedCylinder args={[0.06, 0.07, 2.45, 8]} color="#5D3D26" position={[1.42, 1.22, 1.38]} outlineThickness={0.016} />
      <OutlinedCylinder args={[0.07, 0.08, 2.45, 8]} color="#5D3D26" position={[0, 1.22, 0]} outlineThickness={0.016} />

      {/* Warm interior lantern/hearth glow */}
      {warmInteriorGlow ? (
        <pointLight position={[0, 1.1, -0.2]} color="#FF9E42" intensity={3.2} distance={6.5} decay={2} />
      ) : null}
    </group>
  );
};

/**
 * Animated Documentary Campfire (Deterministic flicker driven by timeSec)
 */
export const CampfireProp: React.FC<{
  position: [number, number, number];
  timeSec: number;
}> = ({ position, timeSec }) => {
  const gradientMap = useMemo(() => getToonGradientMap(), []);
  const pulse = 1 + Math.sin(timeSec * 14) * 0.12;
  const tallPulse = 1 + Math.cos(timeSec * 19) * 0.18;

  const stones = useMemo(() => {
    const arr: Array<[number, number, number]> = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      arr.push([Math.cos(a) * 0.56, 0.1, Math.sin(a) * 0.56]);
    }
    return arr;
  }, []);

  return (
    <group position={position}>
      {/* Stone ring */}
      {stones.map((p, idx) => (
        <OutlinedRoundedBox
          key={idx}
          args={[0.26, 0.2, 0.24]}
          radius={0.06}
          color="#4A3E38"
          position={p}
          rotation={[0, idx * 0.7, 0]}
          outlineThickness={0.016}
        />
      ))}

      {/* Crossed charred logs */}
      <OutlinedCylinder args={[0.07, 0.08, 0.85, 8]} color="#3A2318" position={[0, 0.16, 0]} rotation={[0.3, 0.4, 1.25]} outlineThickness={0.014} />
      <OutlinedCylinder args={[0.07, 0.08, 0.85, 8]} color="#3A2318" position={[0, 0.16, 0]} rotation={[-0.3, 1.7, 1.25]} outlineThickness={0.014} />
      <OutlinedCylinder args={[0.07, 0.08, 0.85, 8]} color="#2F1C14" position={[0, 0.18, 0]} rotation={[0.2, -0.9, 1.3]} outlineThickness={0.014} />

      {/* Layered stylized cel-shaded flame */}
      <mesh position={[0, 0.42, 0]} scale={[pulse, tallPulse, pulse]}>
        <coneGeometry args={[0.28, 0.68, 6]} />
        <meshToonMaterial color="#FF7A1C" emissive="#FF5E0E" emissiveIntensity={1.65} gradientMap={gradientMap} />
      </mesh>
      <mesh position={[0.04, 0.36, 0.02]} scale={[pulse * 0.65, tallPulse * 0.8, pulse * 0.65]}>
        <coneGeometry args={[0.18, 0.48, 6]} />
        <meshToonMaterial color="#FFD55A" emissive="#FFB82E" emissiveIntensity={1.9} gradientMap={gradientMap} />
      </mesh>

      {/* Warm Campfire Key PointLight */}
      <pointLight
        position={[0, 0.95, 0]}
        color="#FF9738"
        intensity={10.5 + Math.sin(timeSec * 16) * 1.4}
        distance={14}
        decay={1.8}
        castShadow
        shadow-bias={-0.0008}
        shadow-normalBias={0.06}
      />
    </group>
  );
};

/**
 * Period 7th-Century Weapon Rack & Stacked Supply Bundles (great for Foreground Framing!)
 */
export const WeaponAndSupplyCluster: React.FC<{
  position: [number, number, number];
  rotationY?: number;
}> = ({ position, rotationY = 0 }) => {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Stacked woven cloth supply sacks */}
      <OutlinedRoundedBox args={[0.82, 0.42, 0.56]} radius={0.1} color="#8D6942" position={[0, 0.21, 0]} outlineThickness={0.022} />
      <OutlinedRoundedBox args={[0.68, 0.36, 0.48]} radius={0.09} color="#765637" position={[0.08, 0.56, -0.04]} rotation={[0, 0.24, 0]} outlineThickness={0.02} />
      <OutlinedRoundedBox args={[0.52, 0.34, 0.44]} radius={0.09} color="#9E7A50" position={[-0.68, 0.17, 0.16]} rotation={[0, -0.4, 0]} outlineThickness={0.02} />

      {/* Resting 7th-century circular leather shield */}
      <OutlinedCylinder
        args={[0.42, 0.42, 0.06, 16]}
        color="#6E4A2C"
        position={[0.62, 0.4, 0.18]}
        rotation={[1.32, 0.1, -0.35]}
        outlineThickness={0.02}
      />

      {/* Planted Upright Spears (adds dramatic vertical depth for foreground framing) */}
      <group position={[-0.52, 1.2, -0.22]} rotation={[0.08, 0, -0.06]}>
        <OutlinedCylinder args={[0.03, 0.034, 2.45, 8]} color="#684329" outlineThickness={0.014} />
        <OutlinedRoundedBox args={[0.09, 0.34, 0.035]} radius={0.015} color="#A2ABB3" position={[0, 1.32, 0]} outlineThickness={0.014} />
      </group>
      <group position={[-0.32, 1.22, -0.26]} rotation={[-0.06, 0, 0.09]}>
        <OutlinedCylinder args={[0.03, 0.034, 2.5, 8]} color="#5C3B24" outlineThickness={0.014} />
        <OutlinedRoundedBox args={[0.09, 0.34, 0.035]} radius={0.015} color="#A2ABB3" position={[0, 1.35, 0]} outlineThickness={0.014} />
      </group>
    </group>
  );
};

/**
 * Standing Torch Brazier Pole
 */
export const StandingTorch: React.FC<{
  position: [number, number, number];
  timeSec: number;
}> = ({ position, timeSec }) => {
  const gradientMap = useMemo(() => getToonGradientMap(), []);
  const flicker = 1 + Math.sin(timeSec * 17 + position[0]) * 0.14;
  return (
    <group position={position}>
      <OutlinedCylinder args={[0.05, 0.065, 2.05, 8]} color="#4B301E" position={[0, 1.02, 0]} outlineThickness={0.016} />
      <OutlinedCylinder args={[0.16, 0.09, 0.24, 8]} color="#2E2623" position={[0, 2.08, 0]} outlineThickness={0.016} />
      <mesh position={[0, 2.34, 0]} scale={[flicker, 1 + Math.cos(timeSec * 21) * 0.16, flicker]}>
        <coneGeometry args={[0.15, 0.42, 6]} />
        <meshToonMaterial color="#FF9024" emissive="#FF6B14" emissiveIntensity={1.7} gradientMap={gradientMap} />
      </mesh>
      <pointLight position={[0, 2.45, 0]} color="#FFA044" intensity={6.5} distance={10} decay={2} />
    </group>
  );
};

/**
 * Modular Desert Camp Terrain & Hijaz Sandstone Ridges (Stylized Blocky Diorama)
 */
export const DesertCampTerrain: React.FC<{
  groundColor?: string;
  ridgeColor?: string;
}> = ({ groundColor = '#8E6440', ridgeColor = '#5E3E29' }) => {
  const gradientMap = useMemo(() => getToonGradientMap(), []);

  return (
    <group>
      {/* Main desert sand floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[90, 90]} />
        <meshToonMaterial color={groundColor} gradientMap={gradientMap} />
      </mesh>

      {/* Subtle compacted camp clearing pad */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]} receiveShadow>
        <circleGeometry args={[7.8, 28]} />
        <meshToonMaterial color="#7C5637" gradientMap={gradientMap} />
      </mesh>

      {/* Sculpted blocky-beveled Hijaz sandstone hills ringing the horizon */}
      <OutlinedRoundedBox args={[14, 4.6, 5.5]} radius={0.7} color={ridgeColor} position={[-11, 1.9, -15]} rotation={[0, 0.28, 0]} outlineThickness={0.06} />
      <OutlinedRoundedBox args={[16, 6.2, 6.2]} radius={0.85} color="#4E3424" position={[3, 2.6, -18]} rotation={[0, -0.14, 0]} outlineThickness={0.06} />
      <OutlinedRoundedBox args={[14, 5.0, 5.5]} radius={0.75} color={ridgeColor} position={[14, 2.1, -13]} rotation={[0, -0.45, 0]} outlineThickness={0.06} />
      <OutlinedRoundedBox args={[10, 2.4, 4.2]} radius={0.5} color="#6F4C31" position={[-12, 0.9, -4]} rotation={[0, 0.65, 0]} outlineThickness={0.05} />
      <OutlinedRoundedBox args={[9, 2.2, 4.0]} radius={0.5} color="#6B482F" position={[13, 0.85, -2]} rotation={[0, -0.5, 0]} outlineThickness={0.05} />

      {/* Ground boulders for diorama scale */}
      <OutlinedRoundedBox args={[1.4, 0.72, 1.1]} radius={0.22} color="#5C4435" position={[-5.2, 0.3, 3.6]} rotation={[0, 0.5, 0]} outlineThickness={0.025} />
      <OutlinedRoundedBox args={[0.9, 0.52, 0.85]} radius={0.18} color="#4F3A2D" position={[5.6, 0.24, 3.2]} rotation={[0, -0.7, 0]} outlineThickness={0.022} />
      <OutlinedRoundedBox args={[1.2, 0.6, 0.95]} radius={0.2} color="#594031" position={[4.5, 0.25, -6.5]} rotation={[0, 0.3, 0]} outlineThickness={0.024} />
    </group>
  );
};

/**
 * Deterministic 3D Atmospheric Dust Motes & Rising Campfire Embers
 */
export const AtmosphericParticles3D: React.FC<{
  timeSec: number;
  mode: 'dust' | 'embers';
  count?: number;
  seed?: number;
}> = ({ timeSec, mode, count = 36, seed = 4201 }) => {
  const particles = useMemo(() => {
    const rng = createRng(seed);
    return Array.from({ length: count }, () => ({
      x: range(rng, -7, 7),
      y: range(rng, 0.4, 5.2),
      z: range(rng, -7, 6),
      speedY: mode === 'embers' ? range(rng, 0.45, 1.1) : range(rng, 0.06, 0.16),
      speedX: range(rng, -0.25, 0.25),
      phase: range(rng, 0, Math.PI * 2),
      size: mode === 'embers' ? range(rng, 0.032, 0.058) : range(rng, 0.03, 0.065),
    }));
  }, [count, mode, seed]);

  const color = mode === 'embers' ? '#FFB14A' : '#E7C998';

  return (
    <group>
      {particles.map((p, i) => {
        const y = ((p.y + timeSec * p.speedY) % 5.2) + 0.35;
        const x = p.x + Math.sin(timeSec * 1.4 + p.phase) * 0.35 + timeSec * p.speedX * 0.25;
        const z = p.z + Math.cos(timeSec * 1.1 + p.phase) * 0.25;
        return (
          <mesh key={i} position={[x, y, z]}>
            <boxGeometry args={[p.size, p.size, p.size]} />
            <meshBasicMaterial color={color} transparent opacity={mode === 'embers' ? 0.85 : 0.45} />
          </mesh>
        );
      })}
    </group>
  );
};

import React, { useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import {
  ContactShadowDisc,
  getStylizedToonMaterial,
  OutlinedCylinder,
  OutlinedRoundedBox,
  useLightingMood,
} from './materials';
import { createRng, fbm2D, range, smoothstepRange } from './prng';
import { getGlowHaloTexture } from './textures';

/**
 * Modular 7th-Century Arabian Woven Wool Travel Tent (Diorama Kit v2)
 * Features procedural woven fabric texture, structural ridge trim, and grounded contact shadow.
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
      <ContactShadowDisc position={[0, 0.02, 0]} radiusX={1.95} radiusZ={1.85} opacity={0.62} />

      {/* Main pitched tent roof slabs with woven wool texture */}
      <OutlinedRoundedBox
        args={[3.3, 0.16, 2.25]}
        radius={0.05}
        color={fabricColor}
        surfaceTexture="fabric"
        textureRepeat={[2, 2]}
        position={[0, 1.85, -0.78]}
        rotation={[0.46, 0, 0]}
        outlineThickness={0.02}
      />
      <OutlinedRoundedBox
        args={[3.3, 0.16, 2.25]}
        radius={0.05}
        color={fabricColor}
        surfaceTexture="fabric"
        textureRepeat={[2, 2]}
        position={[0, 1.85, 0.78]}
        rotation={[-0.46, 0, 0]}
        outlineThickness={0.02}
      />
      {/* Woven ridge beam & patterned trim stripe */}
      <OutlinedRoundedBox
        args={[3.36, 0.18, 0.26]}
        radius={0.05}
        color={trimColor}
        surfaceTexture="fabric"
        position={[0, 2.34, 0]}
        outlineThickness={0.018}
      />

      {/* Side & Back woven wool walls */}
      <OutlinedRoundedBox
        args={[0.14, 1.5, 3.2]}
        radius={0.04}
        color="#2F1F18"
        surfaceTexture="fabric"
        textureRepeat={[2, 1]}
        position={[-1.54, 0.78, 0]}
        outlineThickness={0.018}
      />
      <OutlinedRoundedBox
        args={[0.14, 1.5, 3.2]}
        radius={0.04}
        color="#2F1F18"
        surfaceTexture="fabric"
        textureRepeat={[2, 1]}
        position={[1.54, 0.78, 0]}
        outlineThickness={0.018}
      />
      <OutlinedRoundedBox
        args={[3.15, 1.5, 0.14]}
        radius={0.04}
        color="#281A14"
        surfaceTexture="fabric"
        textureRepeat={[2, 1]}
        position={[0, 0.78, -1.52]}
        outlineThickness={0.018}
      />

      {/* Support Wooden Poles */}
      <OutlinedCylinder
        args={[0.06, 0.07, 2.45, 8]}
        color="#5D3D26"
        surfaceTexture="wood"
        position={[-1.42, 1.22, 1.38]}
        outlineThickness={0.014}
      />
      <OutlinedCylinder
        args={[0.06, 0.07, 2.45, 8]}
        color="#5D3D26"
        surfaceTexture="wood"
        position={[1.42, 1.22, 1.38]}
        outlineThickness={0.014}
      />
      <OutlinedCylinder
        args={[0.07, 0.08, 2.45, 8]}
        color="#5D3D26"
        surfaceTexture="wood"
        position={[0, 1.22, 0]}
        outlineThickness={0.014}
      />

      {/* Warm interior lantern/hearth glow */}
      {warmInteriorGlow ? (
        <pointLight position={[0, 1.1, -0.2]} color="#FF9E42" intensity={3.4} distance={7.2} decay={2} />
      ) : null}
    </group>
  );
};

/**
 * Stylized Multi-Layer Documentary Flame (avoids flat white clipped cones!)
 * Combines 3 animated cel-shaded flame tongues, glowing ember bed, radial halo, and rising smoke puffs.
 */
const StylizedFlameCluster: React.FC<{
  timeSec: number;
  scale?: number;
  withSmoke?: boolean;
  seedOffset?: number;
}> = ({ timeSec, scale = 1, withSmoke = true, seedOffset = 0 }) => {
  const haloTex = useMemo(() => getGlowHaloTexture(), []);
  const t = timeSec + seedOffset;
  const swayA = Math.sin(t * 9.5) * 0.14;
  const swayB = Math.cos(t * 13.0) * 0.16;
  const pulse = 1 + Math.sin(t * 14) * 0.1;
  const tallPulse = 1 + Math.cos(t * 18.5) * 0.16;

  return (
    <group scale={[scale, scale, scale]}>
      {/* Deep red-orange outer licking tongues */}
      <mesh position={[0, 0.34, 0]} rotation={[swayA * 0.5, t * 0.8, swayB * 0.5]} scale={[pulse, tallPulse, pulse]}>
        <coneGeometry args={[0.3, 0.72, 7]} />
        <meshBasicMaterial color="#D94A14" />
      </mesh>
      <mesh
        position={[-0.12, 0.28, 0.06]}
        rotation={[0.18 + swayB * 0.4, 0.4, 0.22 + swayA * 0.4]}
        scale={[pulse * 0.72, tallPulse * 0.84, pulse * 0.72]}
      >
        <coneGeometry args={[0.2, 0.56, 6]} />
        <meshBasicMaterial color="#F26B1D" />
      </mesh>
      <mesh
        position={[0.11, 0.26, -0.05]}
        rotation={[-0.14 + swayA * 0.4, -0.5, -0.2 + swayB * 0.4]}
        scale={[pulse * 0.68, tallPulse * 0.78, pulse * 0.68]}
      >
        <coneGeometry args={[0.18, 0.52, 6]} />
        <meshBasicMaterial color="#F57D20" />
      </mesh>

      {/* Warm amber mid-flame */}
      <mesh
        position={[0.01, 0.29, 0.01]}
        rotation={[-swayB * 0.35, -t * 0.6, swayA * 0.35]}
        scale={[pulse * 0.72, tallPulse * 0.85, pulse * 0.72]}
      >
        <coneGeometry args={[0.21, 0.54, 7]} />
        <meshBasicMaterial color="#FFA726" />
      </mesh>

      {/* Bright golden core (never blows out to raw flat white) */}
      <mesh position={[0, 0.22, 0]} scale={[pulse * 0.52, tallPulse * 0.62, pulse * 0.52]}>
        <octahedronGeometry args={[0.18, 0]} />
        <meshBasicMaterial color="#FFE07D" />
      </mesh>

      {/* Soft additive warm fire glow halo */}
      {haloTex ? (
        <sprite position={[0, 0.42, 0]} scale={[1.65 * pulse, 1.65 * pulse, 1]}>
          <spriteMaterial
            map={haloTex}
            transparent
            opacity={0.52}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </sprite>
      ) : null}

      {/* Deterministic stylized rising smoke puffs */}
      {withSmoke
        ? [0, 1, 2, 3].map((i) => {
            const life = (t * 0.55 + i * 0.25) % 1;
            const sy = 0.72 + life * 1.45;
            const sx = Math.sin(t * 1.6 + i * 2.1) * 0.22 * life;
            const sz = Math.cos(t * 1.3 + i * 1.7) * 0.18 * life;
            const puffScale = (0.1 + life * 0.28) * (1 - life * 0.35);
            const opacity = Math.sin(life * Math.PI) * 0.24;
            return (
              <mesh key={i} position={[sx, sy, sz]} scale={[puffScale, puffScale * 0.85, puffScale]}>
                <dodecahedronGeometry args={[1, 0]} />
                <meshBasicMaterial color="#3A3134" transparent opacity={opacity} depthWrite={false} />
              </mesh>
            );
          })
        : null}
    </group>
  );
};

/**
 * Animated Documentary Campfire v2 (Deterministic multi-layer flame + glowing coals + 1024 shadow pointLight)
 */
export const CampfireProp: React.FC<{
  position: [number, number, number];
  timeSec: number;
}> = ({ position, timeSec }) => {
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
      <ContactShadowDisc position={[0, 0.02, 0]} radiusX={0.82} radiusZ={0.82} opacity={0.65} />

      {/* Stone ring with sandstone texture */}
      {stones.map((p, idx) => (
        <OutlinedRoundedBox
          key={idx}
          args={[0.26, 0.2, 0.24]}
          radius={0.06}
          color="#55473F"
          surfaceTexture="stone"
          position={p}
          rotation={[0, idx * 0.7, 0]}
          outlineThickness={0.014}
        />
      ))}

      {/* Glowing charcoal ember bed */}
      <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.42, 12]} />
        <meshBasicMaterial color="#8F2A0C" />
      </mesh>

      {/* Crossed charred logs */}
      <OutlinedCylinder
        args={[0.07, 0.08, 0.85, 8]}
        color="#3A2318"
        surfaceTexture="wood"
        position={[0, 0.16, 0]}
        rotation={[0.3, 0.4, 1.25]}
        outlineThickness={0.012}
      />
      <OutlinedCylinder
        args={[0.07, 0.08, 0.85, 8]}
        color="#3A2318"
        surfaceTexture="wood"
        position={[0, 0.16, 0]}
        rotation={[-0.3, 1.7, 1.25]}
        outlineThickness={0.012}
      />
      <OutlinedCylinder
        args={[0.07, 0.08, 0.85, 8]}
        color="#2F1C14"
        surfaceTexture="wood"
        position={[0, 0.18, 0]}
        rotation={[0.2, -0.9, 1.3]}
        outlineThickness={0.012}
      />

      {/* Multi-layered stylized flame + subtle rising smoke */}
      <group position={[0, 0.14, 0]}>
        <StylizedFlameCluster timeSec={timeSec} scale={1.0} withSmoke />
      </group>

      {/* Warm Campfire Key PointLight with higher-res shadow map */}
      <pointLight
        position={[0, 1.05, 0]}
        color="#FF9738"
        intensity={11.0 + Math.sin(timeSec * 16) * 1.4}
        distance={14.5}
        decay={1.8}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0006}
        shadow-normalBias={0.05}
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
      <ContactShadowDisc position={[0, 0.02, 0]} radiusX={1.05} radiusZ={0.75} opacity={0.58} />

      {/* Stacked woven cloth supply sacks */}
      <OutlinedRoundedBox
        args={[0.82, 0.42, 0.56]}
        radius={0.1}
        color="#8D6942"
        surfaceTexture="fabric"
        position={[0, 0.21, 0]}
        outlineThickness={0.016}
      />
      <OutlinedRoundedBox
        args={[0.68, 0.36, 0.48]}
        radius={0.09}
        color="#765637"
        surfaceTexture="fabric"
        position={[0.08, 0.56, -0.04]}
        rotation={[0, 0.24, 0]}
        outlineThickness={0.016}
      />
      <OutlinedRoundedBox
        args={[0.52, 0.34, 0.44]}
        radius={0.09}
        color="#9E7A50"
        surfaceTexture="fabric"
        position={[-0.68, 0.17, 0.16]}
        rotation={[0, -0.4, 0]}
        outlineThickness={0.015}
      />

      {/* Resting 7th-century circular leather shield */}
      <OutlinedCylinder
        args={[0.42, 0.42, 0.06, 16]}
        color="#6E4A2C"
        surfaceTexture="leather"
        position={[0.62, 0.4, 0.18]}
        rotation={[1.32, 0.1, -0.35]}
        outlineThickness={0.015}
      />

      {/* Planted Upright Spears (adds dramatic vertical depth for foreground framing) */}
      <group position={[-0.52, 1.2, -0.22]} rotation={[0.08, 0, -0.06]}>
        <OutlinedCylinder
          args={[0.03, 0.034, 2.45, 8]}
          color="#684329"
          surfaceTexture="wood"
          outlineThickness={0.011}
        />
        <OutlinedRoundedBox
          args={[0.09, 0.34, 0.035]}
          radius={0.015}
          color="#A2ABB3"
          surfaceTexture="metal"
          position={[0, 1.32, 0]}
          outlineThickness={0.011}
        />
      </group>
      <group position={[-0.32, 1.22, -0.26]} rotation={[-0.06, 0, 0.09]}>
        <OutlinedCylinder
          args={[0.03, 0.034, 2.5, 8]}
          color="#5C3B24"
          surfaceTexture="wood"
          outlineThickness={0.011}
        />
        <OutlinedRoundedBox
          args={[0.09, 0.34, 0.035]}
          radius={0.015}
          color="#A2ABB3"
          surfaceTexture="metal"
          position={[0, 1.35, 0]}
          outlineThickness={0.011}
        />
      </group>
    </group>
  );
};

/**
 * Standing Torch Brazier Pole v2 (multi-layer stylized flame + glow halo)
 */
export const StandingTorch: React.FC<{
  position: [number, number, number];
  timeSec: number;
}> = ({ position, timeSec }) => {
  return (
    <group position={position}>
      <ContactShadowDisc position={[0, 0.02, 0]} radiusX={0.28} radiusZ={0.28} opacity={0.5} />
      <OutlinedCylinder
        args={[0.05, 0.065, 2.05, 8]}
        color="#4B301E"
        surfaceTexture="wood"
        position={[0, 1.02, 0]}
        outlineThickness={0.013}
      />
      <OutlinedCylinder
        args={[0.16, 0.09, 0.24, 8]}
        color="#2E2623"
        surfaceTexture="metal"
        position={[0, 2.08, 0]}
        outlineThickness={0.013}
      />
      <group position={[0, 2.16, 0]}>
        <StylizedFlameCluster
          timeSec={timeSec}
          scale={0.62}
          withSmoke={false}
          seedOffset={position[0] * 1.7 + position[2]}
        />
      </group>
      <pointLight position={[0, 2.48, 0]} color="#FFA044" intensity={6.8} distance={10.5} decay={2} />
    </group>
  );
};

/**
 * Shared deterministically displaced desert terrain geometry.
 * Keeps a flat central staging clearing (r <= 5.8) so characters/mounts always plant cleanly at y = 0,
 * then smoothly rises into undulating Hijaz desert dunes toward the horizon.
 */
let cachedDesertTerrainGeo: THREE.PlaneGeometry | null = null;

function getDisplacedDesertGeometry(): THREE.PlaneGeometry {
  if (cachedDesertTerrainGeo) return cachedDesertTerrainGeo;

  const geo = new THREE.PlaneGeometry(88, 88, 58, 58);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const dist = Math.hypot(x, z);

    // Keep staging zone completely level for crisp foot contact
    const duneBlend = smoothstepRange(5.8, 15.5, dist);
    const macroDune = fbm2D(x * 0.065, z * 0.065, 3, 7309) * 2.15;
    const ripple = Math.sin(x * 0.35 + z * 0.22) * 0.14;
    const backSlope = z < -10 ? smoothstepRange(-10, -34, z) * 3.8 : 0;

    const y = (macroDune + ripple) * duneBlend + backSlope * duneBlend;
    pos.setY(i, Math.max(-0.15, y));
  }

  geo.computeVertexNormals();
  cachedDesertTerrainGeo = geo;
  return geo;
}

/**
 * Modular Desert Camp Terrain & Multi-Tiered Hijaz Sandstone Mesas (Stylized Blocky Diorama v2)
 */
export const DesertCampTerrain: React.FC<{
  groundColor?: string;
  ridgeColor?: string;
}> = ({ groundColor = '#8E6440', ridgeColor = '#5E3E29' }) => {
  const mood = useLightingMood();

  const terrainGeo = useMemo(() => getDisplacedDesertGeometry(), []);
  const groundMat = useMemo(
    () =>
      getStylizedToonMaterial({
        color: groundColor,
        surfaceTexture: 'sand',
        textureRepeat: [12, 12],
        mood: { ...mood, rimIntensity: mood.rimIntensity * 0.25 },
      }),
    [groundColor, mood]
  );

  const clearingMat = useMemo(
    () =>
      getStylizedToonMaterial({
        color: '#7A5436',
        surfaceTexture: 'sand',
        textureRepeat: [4, 4],
        mood: { ...mood, rimIntensity: mood.rimIntensity * 0.18 },
      }),
    [mood]
  );

  const scrubTufts = useMemo(() => {
    const rng = createRng(8842);
    const items: Array<{ x: number; z: number; rot: number; scale: number }> = [];
    for (let i = 0; i < 14; i++) {
      const angle = range(rng, 0, Math.PI * 2);
      const r = range(rng, 5.0, 9.8);
      items.push({
        x: Math.cos(angle) * r,
        z: Math.sin(angle) * r,
        rot: range(rng, 0, Math.PI),
        scale: range(rng, 0.7, 1.3),
      });
    }
    return items;
  }, []);

  return (
    <group>
      {/* Undulating wind-rippled desert sand floor */}
      <mesh geometry={terrainGeo} material={groundMat} receiveShadow />

      {/* Subtle compacted camp clearing pad */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} material={clearingMat} receiveShadow>
        <circleGeometry args={[6.4, 28]} />
      </mesh>

      {/* Multi-tiered sculpted Hijaz sandstone mesas ringing the horizon (with sandstone strata texture) */}
      <group position={[-11.5, 0, -15.5]} rotation={[0, 0.28, 0]}>
        <OutlinedRoundedBox args={[14.5, 3.2, 6.2]} radius={0.65} color={ridgeColor} surfaceTexture="stone" textureRepeat={[3, 1]} position={[0, 1.3, 0]} outlineThickness={0.025} />
        <OutlinedRoundedBox args={[9.4, 2.8, 4.4]} radius={0.55} color="#523726" surfaceTexture="stone" textureRepeat={[2, 1]} position={[-1.2, 3.6, -0.4]} outlineThickness={0.024} />
      </group>

      <group position={[3.2, 0, -18.5]} rotation={[0, -0.14, 0]}>
        <OutlinedRoundedBox args={[16.5, 3.8, 6.6]} radius={0.75} color="#4E3424" surfaceTexture="stone" textureRepeat={[3, 1]} position={[0, 1.6, 0]} outlineThickness={0.026} />
        <OutlinedRoundedBox args={[11.2, 3.2, 4.6]} radius={0.6} color="#442D20" surfaceTexture="stone" textureRepeat={[2, 1]} position={[1.4, 4.4, -0.5]} outlineThickness={0.024} />
        <OutlinedRoundedBox args={[5.8, 1.9, 3.2]} radius={0.45} color="#5D3E2B" surfaceTexture="stone" position={[-3.2, 4.1, 0.6]} outlineThickness={0.022} />
      </group>

      <group position={[14.2, 0, -13.2]} rotation={[0, -0.45, 0]}>
        <OutlinedRoundedBox args={[13.8, 3.4, 5.6]} radius={0.65} color={ridgeColor} surfaceTexture="stone" textureRepeat={[3, 1]} position={[0, 1.4, 0]} outlineThickness={0.025} />
        <OutlinedRoundedBox args={[7.8, 2.5, 3.8]} radius={0.5} color="#4A3222" surfaceTexture="stone" position={[1.2, 3.7, -0.3]} outlineThickness={0.022} />
      </group>

      {/* Midground flanking sandstone outcrops */}
      <OutlinedRoundedBox args={[9.5, 2.1, 4.0]} radius={0.48} color="#6D4A30" surfaceTexture="stone" textureRepeat={[2, 1]} position={[-12.2, 0.85, -4.2]} rotation={[0, 0.65, 0]} outlineThickness={0.022} />
      <OutlinedRoundedBox args={[8.8, 1.95, 3.8]} radius={0.45} color="#69462E" surfaceTexture="stone" textureRepeat={[2, 1]} position={[13.0, 0.78, -2.2]} rotation={[0, -0.5, 0]} outlineThickness={0.022} />

      {/* Ground boulders & layered rocks for diorama scale */}
      <group position={[-5.2, 0, 3.6]} rotation={[0, 0.5, 0]}>
        <ContactShadowDisc position={[0, 0.02, 0]} radiusX={0.95} radiusZ={0.78} opacity={0.5} />
        <OutlinedRoundedBox args={[1.4, 0.68, 1.1]} radius={0.22} color="#5C4435" surfaceTexture="stone" position={[0, 0.28, 0]} outlineThickness={0.015} />
        <OutlinedRoundedBox args={[0.72, 0.42, 0.68]} radius={0.16} color="#4E392C" surfaceTexture="stone" position={[0.45, 0.18, 0.32]} rotation={[0, 0.4, 0]} outlineThickness={0.014} />
      </group>
      <group position={[5.6, 0, 3.2]} rotation={[0, -0.7, 0]}>
        <ContactShadowDisc position={[0, 0.02, 0]} radiusX={0.68} radiusZ={0.62} opacity={0.48} />
        <OutlinedRoundedBox args={[0.92, 0.5, 0.85]} radius={0.18} color="#4F3A2D" surfaceTexture="stone" position={[0, 0.22, 0]} outlineThickness={0.014} />
      </group>
      <group position={[4.5, 0, -6.5]} rotation={[0, 0.3, 0]}>
        <OutlinedRoundedBox args={[1.2, 0.58, 0.95]} radius={0.2} color="#594031" surfaceTexture="stone" position={[0, 0.24, 0]} outlineThickness={0.015} />
      </group>

      {/* Stylized dry desert scrub tufts along perimeter */}
      {scrubTufts.map((tuft, idx) => (
        <group key={idx} position={[tuft.x, 0.14, tuft.z]} rotation={[0, tuft.rot, 0]} scale={[tuft.scale, tuft.scale, tuft.scale]}>
          <OutlinedRoundedBox args={[0.14, 0.28, 0.14]} radius={0.05} color="#4D4A31" rotation={[0.25, 0, 0.2]} outlineThickness={0.01} />
          <OutlinedRoundedBox args={[0.12, 0.24, 0.12]} radius={0.04} color="#5B5436" position={[0.1, -0.02, 0.06]} rotation={[-0.2, 0.5, -0.25]} outlineThickness={0.01} />
        </group>
      ))}
    </group>
  );
};

/**
 * Deterministic 3D Atmospheric Dust Motes & Rising Campfire Embers v2
 * Powered by a single GPU InstancedMesh (1 draw call for 90+ particles!)
 * driven deterministically via timeSec inside useLayoutEffect.
 */
export const AtmosphericParticles3D: React.FC<{
  timeSec: number;
  mode: 'dust' | 'embers';
  count?: number;
  seed?: number;
}> = ({ timeSec, mode, count = 84, seed = 4201 }) => {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const particles = useMemo(() => {
    const rng = createRng(seed);
    return Array.from({ length: count }, () => ({
      x: range(rng, -6.5, 6.5),
      y: range(rng, 0.35, 5.0),
      z: range(rng, -6.5, 2.2),
      speedY: mode === 'embers' ? range(rng, 0.42, 1.1) : range(rng, 0.05, 0.14),
      speedX: range(rng, -0.24, 0.24),
      phase: range(rng, 0, Math.PI * 2),
      size: mode === 'embers' ? range(rng, 0.016, 0.032) : range(rng, 0.016, 0.034),
      spin: range(rng, 0.6, 2.2),
    }));
  }, [count, mode, seed]);

  useLayoutEffect(() => {
    const inst = meshRef.current;
    if (!inst) return;

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const cycleY = ((p.y + timeSec * p.speedY) % 5.4) + 0.25;
      const lifeNorm = (cycleY - 0.25) / 5.4;
      const x = p.x + Math.sin(timeSec * 1.45 + p.phase) * 0.38 + timeSec * p.speedX * 0.24;
      const z = p.z + Math.cos(timeSec * 1.15 + p.phase) * 0.28;

      const fadeScale =
        mode === 'embers'
          ? Math.sin(lifeNorm * Math.PI) * p.size
          : p.size * (0.75 + Math.sin(timeSec * 2 + p.phase) * 0.25);

      dummy.position.set(x, cycleY, z);
      dummy.rotation.set(timeSec * p.spin, p.phase + timeSec * p.spin * 0.6, 0);
      // Embers stretch slightly vertically like rising sparks
      dummy.scale.set(
        fadeScale,
        mode === 'embers' ? fadeScale * 1.85 : fadeScale,
        fadeScale
      );
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
    }

    inst.instanceMatrix.needsUpdate = true;
  }, [particles, timeSec, mode, dummy]);

  const color = mode === 'embers' ? '#FFB547' : '#EAD0A2';

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]} frustumCulled={false}>
      <octahedronGeometry args={[1, 0]} />
      <meshBasicMaterial
        color={color}
        transparent
        opacity={mode === 'embers' ? 0.88 : 0.42}
        depthWrite={false}
      />
    </instancedMesh>
  );
};

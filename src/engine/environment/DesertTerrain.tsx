import type React from 'react';
import { useMemo } from 'react';
import * as THREE from 'three';
import {
  ContactShadowDisc,
  getStylizedToonMaterial,
  OutlinedRoundedBox,
  useLightingMood,
} from '../core/materials';
import { createRng, fbm2D, range, smoothstepRange } from '../core/prng';

let cachedDesertTerrainGeo: THREE.PlaneGeometry | null = null;
let cachedClearingGeo: THREE.CircleGeometry | null = null;

function getDisplacedDesertGeometry(): THREE.PlaneGeometry {
  if (cachedDesertTerrainGeo) return cachedDesertTerrainGeo;

  const geo = new THREE.PlaneGeometry(88, 88, 58, 58);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const dist = Math.hypot(x, z);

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

function getClearingGeometry(): THREE.CircleGeometry {
  if (!cachedClearingGeo) {
    cachedClearingGeo = new THREE.CircleGeometry(6.4, 28);
  }
  return cachedClearingGeo;
}

/**
 * Modular Desert Camp Terrain & Multi-Tiered Sandstone Mesas (Stylized Blocky Diorama)
 */
export const DesertCampTerrain: React.FC<{
  groundColor?: string;
  ridgeColor?: string;
}> = ({ groundColor = '#8E6440', ridgeColor = '#5E3E29' }) => {
  const mood = useLightingMood();

  const terrainGeo = useMemo(() => getDisplacedDesertGeometry(), []);
  const clearingGeo = useMemo(() => getClearingGeometry(), []);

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
      <mesh geometry={terrainGeo} material={groundMat} receiveShadow />

      <mesh
        geometry={clearingGeo}
        material={clearingMat}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.012, 0]}
        receiveShadow
      />

      {/* Multi-tiered sculpted sandstone mesas ringing the horizon */}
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

      {/* Ground boulders */}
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

import type React from 'react';
import { useMemo } from 'react';
import * as THREE from 'three';
import type { TechEnvironmentOptions } from '../../schema/tech';
import { HardSurfaceMesh, OutlinedRoundedBox } from '../core/materials';
import { createRng } from '../core/prng';
import { StylizedOceanSurface } from '../vehicles/maritime/StylizedOcean';

/**
 * 1. HIGH-ALTITUDE SKY ENVIRONMENT (`high-altitude-sky`):
 * Layered cel-shaded stylized clouds scrolling beneath/around flying aircraft
 * to deliver strong speed parallax in both daylight & night-stealth ops.
 */
export const HighAltitudeSkyStage: React.FC<{
  timeSec: number;
  options?: TechEnvironmentOptions;
}> = ({ timeSec, options }) => {
  const isNight = options?.moodVariant === 'night-stealth';
  const speed = options?.motionSpeed ?? 7.5;
  const cloudColor = isNight ? '#2B4058' : '#EBF3FA';
  const cloudUnderside = isNight ? '#1B2A3C' : '#B5CEE3';

  const clouds = useMemo(() => {
    const rng = createRng(7331);
    return Array.from({ length: 22 }).map((_, idx) => ({
      id: idx,
      x: (rng() - 0.5) * 48,
      y: -5.4 - rng() * 5.4,
      z: (rng() - 0.5) * 72,
      sx: 3.4 + rng() * 5.6,
      sy: 0.75 + rng() * 0.85,
      sz: 2.6 + rng() * 4.2,
    }));
  }, []);

  const cloudGeo = useMemo(() => new THREE.SphereGeometry(1, 18, 12), []);

  return (
    <group>
      {clouds.map((c) => {
        // Scroll smoothly along +Z so `-Z` flying aircraft feels fast!
        const wrappedZ = ((((c.z + timeSec * speed + 36) % 72) + 72) % 72) - 36;
        return (
          <group key={c.id} position={[c.x, c.y, wrappedZ]}>
            <HardSurfaceMesh
              geometry={cloudGeo}
              color={cloudColor}
              scale={[c.sx, c.sy, c.sz]}
              outlineLayer="none"
              creaseThresholdDeg={0}
              castShadow={false}
              receiveShadow={false}
            />
            <HardSurfaceMesh
              geometry={cloudGeo}
              color={cloudUnderside}
              position={[0, -c.sy * 0.35, 0]}
              scale={[c.sx * 0.82, c.sy * 0.52, c.sz * 0.82]}
              outlineLayer="none"
              creaseThresholdDeg={0}
              castShadow={false}
              receiveShadow={false}
            />
          </group>
        );
      })}
    </group>
  );
};

/**
 * 2. STUDIO BLUEPRINT ENVIRONMENT (`studio-blueprint`):
 * Deep obsidian-navy floor with crisp glowing architectural/engineering technical grid,
 * ideal for exploded views, stealth radar cutaways, and scale comparison rigs.
 */
export const StudioBlueprintStage: React.FC<{
  options?: TechEnvironmentOptions;
  groundColor?: string;
}> = ({ options, groundColor = '#0D1829' }) => {
  const gridColor = options?.gridColor ?? '#286094';
  const subGridColor = '#183656';

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[120, 120]} />
        <meshStandardMaterial color={groundColor} roughness={0.92} metalness={0.08} />
      </mesh>
      <gridHelper args={[72, 36, gridColor, subGridColor]} position={[0, 0.0, 0]} />
    </group>
  );
};

/**
 * 3. HANGAR / TARMAC / CARRIER DECK ENVIRONMENT (`hangar-tarmac`):
 * Runway asphalt tarmac with centerline stripes, edge taxi lights, and optional hangar arches.
 */
export const HangarTarmacStage: React.FC<{
  options?: TechEnvironmentOptions;
  groundColor?: string;
}> = ({ options, groundColor = '#323A44' }) => {
  const isCarrier = Boolean(options?.carrierDeck);
  const stripeGeo = useMemo(() => new THREE.BoxGeometry(0.24, 0.02, 2.2), []);
  const lightGeo = useMemo(() => new THREE.SphereGeometry(0.11, 8, 8), []);

  return (
    <group>
      <OutlinedRoundedBox
        args={[76, 0.16, 88]}
        radius={0.02}
        color={groundColor}
        surfaceTexture="tarmac-asphalt"
        textureRepeat={[8, 10]}
        position={[0, -0.08, 0]}
        outlineLayer="none"
        castShadow={false}
        receiveShadow
      />

      {/* Runway / Carrier Centerline & Threshold Stripes */}
      {[-16, -11, -6, -1, 4, 9, 14].map((z) => (
        <HardSurfaceMesh
          key={z}
          geometry={stripeGeo}
          color={isCarrier ? '#E8B84A' : '#E8EDF2'}
          position={[0, 0.015, z]}
          outlineLayer="none"
          castShadow={false}
        />
      ))}

      {/* Glowing Amber/Blue Edge Taxiway Lights */}
      {[-14, -7, 0, 7, 14].map((z) =>
        [-6.5, 6.5].map((x) => (
          <mesh key={`${x}_${z}`} geometry={lightGeo} position={[x, 0.12, z]}>
            <meshBasicMaterial color={x < 0 ? '#52C4FF' : '#FFB84D'} />
          </mesh>
        ))
      )}
    </group>
  );
};

/**
 * 4. OPEN OCEAN ENVIRONMENT (`open-ocean`):
 * Procedural cel-shaded wave surface adapted to dawn/dusk/storm maritime history lighting.
 */
export const OpenOceanStage: React.FC<{
  timeSec: number;
  options?: TechEnvironmentOptions;
}> = ({ timeSec, options }) => {
  const variant = options?.moodVariant ?? 'dusk';
  const palette =
    variant === 'storm'
      ? { deep: '#112230', mid: '#1E394C', crest: '#7FA3B8', fog: '#384D5E', waveH: 0.32 }
      : variant === 'dawn'
        ? { deep: '#173754', mid: '#265882', crest: '#AED4E6', fog: '#7A94A8', waveH: 0.2 }
        : { deep: '#1A4366', mid: '#286492', crest: '#AEDDF0', fog: '#5E7C94', waveH: 0.24 };

  return (
    <StylizedOceanSurface
      timeSec={timeSec}
      deepColor={palette.deep}
      midColor={palette.mid}
      crestColor={palette.crest}
      fogColor={palette.fog}
      waveHeight={palette.waveH}
      scrollSpeed={options?.motionSpeed ?? 1.5}
    />
  );
};

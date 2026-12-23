import type React from 'react';
import { useMemo } from 'react';
import * as THREE from 'three';
import type { StageSetDressingSpec } from '../../schema/storyboard';
import {
  getStylizedToonMaterial,
  OutlinedCylinder,
  OutlinedRoundedBox,
  useLightingMood,
} from '../core/materials';
import { InteriorRoomKit } from './InteriorRoomKit';

let cachedFlatFloorGeo: THREE.PlaneGeometry | null = null;
function getFlatFloorGeo(): THREE.PlaneGeometry {
  if (!cachedFlatFloorGeo) {
    cachedFlatFloorGeo = new THREE.PlaneGeometry(60, 60);
    cachedFlatFloorGeo.rotateX(-Math.PI / 2);
  }
  return cachedFlatFloorGeo;
}

/**
 * Clean Concrete Industrial Floor or Editorial Bright Studio Floor
 * so modern/documentary/pastel stories aren't limited to desert sand.
 */
export const StylizedFlatFloor: React.FC<{
  kind: 'industrial-floor' | 'clean-studio';
  groundColor?: string;
}> = ({ kind, groundColor }) => {
  const mood = useLightingMood();
  const geo = useMemo(() => getFlatFloorGeo(), []);
  const color =
    groundColor ?? (kind === 'industrial-floor' ? '#58626B' : '#DCE2E8');

  const mat = useMemo(
    () =>
      getStylizedToonMaterial({
        color,
        surfaceTexture: kind === 'industrial-floor' ? 'concrete' : 'none',
        textureRepeat: [12, 12],
        mood,
        rimIntensityScale: 0.12,
      }),
    [color, kind, mood]
  );

  return <mesh geometry={geo} material={mat} receiveShadow />;
};

/**
 * 3-Layer Set Dressing System:
 * 1) Background: Modular concrete/stone wall panels with vertical seams, vents, conduits, fusebox
 * 2) Midground: Floor grating walkway & optional semi-transparent water surface with deterministic ripples
 * 3) Foreground: Subtle dark silhouette pipes framing the left/right edges
 */
export const StageSetDressing: React.FC<{
  spec: StageSetDressingSpec;
  timeSec: number;
}> = ({ spec, timeSec }) => {
  const mood = useLightingMood();

  const waterMat = useMemo(() => {
    const col = spec.waterSurface?.color ?? '#2D6073';
    return new THREE.MeshToonMaterial({
      color: col,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    });
  }, [spec.waterSurface?.color]);

  const wall = spec.wallBackdrop;
  const grating = spec.floorGrating;
  const water = spec.waterSurface;
  const fg = spec.foregroundPipes;
  const interior = spec.interiorRoom;

  return (
    <group>
      {/* v3.4 MODULAR INTERIOR DOCUMENTARY ROOM */}
      {interior ? <InteriorRoomKit spec={interior} /> : null}

      {/* LAYER 1 — BACKGROUND MODULAR ARCHITECTURAL WALL */}
      {wall ? (
        <group position={wall.position}>
          {/* Main precast concrete wall slab (zero/thin outline per Sable hierarchy) */}
          <OutlinedRoundedBox
            args={[wall.width ?? 14, wall.height ?? 5.6, 0.35]}
            radius={0.03}
            color={wall.wallColor ?? '#6E7985'}
            surfaceTexture="concrete"
            textureRepeat={[5, 2]}
            position={[0, (wall.height ?? 5.6) * 0.5, 0]}
            outlineLayer="none"
          />

          {/* Horizontal accent dado stripe */}
          <OutlinedRoundedBox
            args={[wall.width ?? 14, 0.16, 0.38]}
            radius={0.01}
            color={wall.accentColor ?? '#C77A38'}
            position={[0, 1.35, 0.02]}
            outlineLayer="none"
          />

          {/* Vertical architectural pilasters / seams */}
          {[-4.2, -1.4, 1.4, 4.2].map((px) => (
            <OutlinedRoundedBox
              key={px}
              args={[0.24, wall.height ?? 5.6, 0.44]}
              radius={0.02}
              color="#55606B"
              surfaceTexture="concrete"
              position={[px, (wall.height ?? 5.6) * 0.5, 0.06]}
              outlineLayer="environment"
              outlineThickness={0.012}
            />
          ))}

          {/* Upper horizontal utility conduit pipes */}
          <OutlinedCylinder
            args={[0.055, 0.055, wall.width ?? 14, 12]}
            color="#3B4550"
            surfaceTexture="metal"
            position={[0, 3.65, 0.25]}
            rotation={[0, 0, Math.PI / 2]}
            outlineLayer="environment"
            outlineThickness={0.01}
          />
          <OutlinedCylinder
            args={[0.038, 0.038, wall.width ?? 14, 12]}
            color="#7B4834"
            surfaceTexture="rust-metal"
            position={[0, 3.42, 0.23]}
            rotation={[0, 0, Math.PI / 2]}
            outlineLayer="environment"
            outlineThickness={0.009}
          />

          {/* Louvered ventilation grille */}
          {wall.withVents !== false ? (
            <group position={[-2.8, 2.55, 0.22]}>
              <OutlinedRoundedBox args={[1.15, 0.68, 0.08]} radius={0.015} color="#343D46" surfaceTexture="metal" outlineLayer="environment" outlineThickness={0.01} />
              {[-0.18, -0.06, 0.06, 0.18].map((ly, i) => (
                <OutlinedRoundedBox key={i} args={[0.98, 0.045, 0.09]} radius={0.005} color="#1E252C" position={[0, ly, 0.02]} rotation={[0.35, 0, 0]} outlineLayer="none" />
              ))}
            </group>
          ) : null}

          {/* Wall-mounted electrical fusebox + warning badge */}
          {wall.withFuseBox !== false ? (
            <group position={[2.8, 1.92, 0.26]}>
              <OutlinedRoundedBox args={[0.72, 0.92, 0.22]} radius={0.02} color="#4A5560" surfaceTexture="metal" outlineLayer="prop" outlineThickness={0.011} />
              <OutlinedRoundedBox args={[0.24, 0.18, 0.02]} radius={0.005} color="#E6AE3C" position={[0, 0.16, 0.115]} outlineLayer="none" />
              <OutlinedRoundedBox args={[0.05, 0.18, 0.04]} radius={0.008} color="#232A30" position={[0.26, 0, 0.12]} outlineLayer="none" />
            </group>
          ) : null}
        </group>
      ) : null}

      {/* LAYER 2A — MIDGROUND FLOOR GRATING DECK */}
      {grating ? (
        <group position={grating.position}>
          <OutlinedRoundedBox
            args={[grating.width ?? 6.4, 0.08, grating.depth ?? 2.6]}
            radius={0.012}
            color="#68737E"
            surfaceTexture="grating"
            textureRepeat={[4, 2]}
            position={[0, 0.04, 0]}
            outlineLayer="environment"
            outlineThickness={0.011}
          />
          <OutlinedRoundedBox
            args={[grating.width ?? 6.4, 0.09, 0.12]}
            radius={0.01}
            color="#36404A"
            position={[0, 0.05, (grating.depth ?? 2.6) * 0.5]}
            outlineLayer="none"
          />
        </group>
      ) : null}

      {/* LAYER 2B — MIDGROUND SEMI-TRANSPARENT WATER SURFACE + DETERMINISTIC RIPPLES */}
      {water ? (
        <group position={water.position}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} material={waterMat} receiveShadow>
            <planeGeometry args={[water.width ?? 12, water.depth ?? 8]} />
          </mesh>
          {[0, 1, 2].map((i) => {
            const prog = (timeSec * 0.55 + i / 3) % 1;
            const rInner = 0.18 + prog * 1.65;
            const opacity = Math.sin(prog * Math.PI) * 0.36;
            return (
              <mesh
                key={i}
                position={[water.rippleCenter?.[0] ?? 0, 0.012, water.rippleCenter?.[1] ?? 0]}
                rotation={[-Math.PI / 2, 0, 0]}
              >
                <ringGeometry args={[rInner, rInner + 0.05, 32]} />
                <meshBasicMaterial
                  color={mood.rimColor}
                  transparent
                  opacity={opacity}
                  depthWrite={false}
                />
              </mesh>
            );
          })}
        </group>
      ) : null}

      {/* LAYER 3 — OPTIONAL FOREGROUND FRAMING PIPES */}
      {fg ? (
        <group>
          {fg.leftX !== undefined ? (
            <group position={[fg.leftX, 0, fg.z ?? 2.6]}>
              <OutlinedCylinder args={[0.09, 0.09, 4.4, 16]} color={fg.color ?? '#222A32'} position={[0, 2.2, 0]} outlineLayer="none" />
              <OutlinedCylinder args={[0.14, 0.14, 0.07, 16]} color="#192027" position={[0, 1.5, 0]} outlineLayer="none" />
            </group>
          ) : null}
          {fg.rightX !== undefined ? (
            <group position={[fg.rightX, 0, fg.z ?? 2.6]}>
              <OutlinedCylinder args={[0.09, 0.09, 4.4, 16]} color={fg.color ?? '#222A32'} position={[0, 2.2, 0]} outlineLayer="none" />
              <OutlinedCylinder args={[0.14, 0.14, 0.07, 16]} color="#192027" position={[0, 2.1, 0]} outlineLayer="none" />
            </group>
          ) : null}
        </group>
      ) : null}
    </group>
  );
};

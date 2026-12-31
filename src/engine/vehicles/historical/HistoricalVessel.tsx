import type React from 'react';
import { useMemo } from 'react';
import * as THREE from 'three';
import type { HistoricalVehicleKind, HistoricalVehicleSpec } from '../../../schema/historical';
import type { OutlineLayer } from '../../../schema/theme';
import {
  OutlinedCylinder,
  OutlinedRoundedBox,
  OutlinedSphere,
  getDistanceOutlineMaterial,
  getStylizedToonMaterial,
  useLightingMood,
} from '../../core/materials';
import type { SurfaceTextureKind } from '../../core/textures';
import { computeOarStroke, computeSailBillow, computeVesselWaveMotion } from './vehiclePhysics';

export type HistoricalVesselKind = Extract<
  HistoricalVehicleKind,
  'sailing-dhow' | 'sailing-caravel' | 'sailing-junk' | 'rowing-boat'
>;

export interface HistoricalVesselProps {
  spec: HistoricalVehicleSpec;
  position?: [number, number, number];
  rotationY?: number;
  speed?: number;
  timeSec?: number;
  phaseOffset?: number;
  children?: React.ReactNode;
}

const OUTLINE_SCALE: Record<OutlineLayer, number> = {
  hero: 1.0,
  prop: 0.68,
  environment: 0.34,
  none: 0,
};

const sailGeoCache = new Map<string, THREE.BufferGeometry>();

function getCachedHullGeometry(length: number, beam: number, depth: number, bowRake: number) {
  const key = `hull_${length.toFixed(2)}_${beam.toFixed(2)}_${depth.toFixed(2)}_${bowRake.toFixed(2)}`;
  let geo = sailGeoCache.get(key);
  if (!geo) {
    const hl = length * 0.5;
    const hb = beam * 0.5;
    const shape = new THREE.Shape();
    shape.moveTo(0, hl + bowRake);
    shape.quadraticCurveTo(hb, hl * 0.4, hb * 0.96, -hl * 0.52);
    shape.quadraticCurveTo(hb * 0.72, -hl, 0, -hl);
    shape.quadraticCurveTo(-hb * 0.72, -hl, -hb * 0.96, -hl * 0.52);
    shape.quadraticCurveTo(-hb, hl * 0.4, 0, hl + bowRake);
    shape.closePath();

    const extruded = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 2,
    });
    extruded.rotateX(Math.PI / 2);
    extruded.translate(0, depth * 0.45, 0);
    extruded.computeVertexNormals();
    sailGeoCache.set(key, extruded);
    geo = extruded;
  }
  return geo;
}

function getCachedLateenSailGeometry(width: number, height: number) {
  const key = `lateen_${width.toFixed(2)}_${height.toFixed(2)}`;
  let geo = sailGeoCache.get(key);
  if (!geo) {
    const shape = new THREE.Shape();
    shape.moveTo(-width * 0.45, 0);
    shape.lineTo(width * 0.55, height * 0.25);
    shape.lineTo(-width * 0.28, height);
    shape.closePath();

    const shaped = new THREE.ShapeGeometry(shape, 8);
    // Gentle built-in belly curve so sail reads volumetric from side & 3/4 angles
    const pos = shaped.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const ny = py / height;
      const belly = Math.sin(Math.max(0, Math.min(1, ny)) * Math.PI) * 0.34;
      const edge = 1 - Math.min(1, Math.abs(px) / (width * 0.55));
      pos.setZ(i, belly * (0.45 + 0.55 * edge));
    }
    shaped.computeVertexNormals();
    sailGeoCache.set(key, shaped);
    geo = shaped;
  }
  return geo;
}

function getCachedSquareSailGeometry(width: number, height: number) {
  const key = `sqsail_${width.toFixed(2)}_${height.toFixed(2)}`;
  let geo = sailGeoCache.get(key);
  if (!geo) {
    const plane = new THREE.PlaneGeometry(width, height, 6, 8);
    const pos = plane.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const py = pos.getY(i) / (height * 0.5);
      const px = pos.getX(i) / (width * 0.5);
      const belly = (1 - py * py * 0.72) * (1 - px * px * 0.28) * 0.42;
      pos.setZ(i, belly);
    }
    plane.computeVertexNormals();
    sailGeoCache.set(key, plane);
    geo = plane;
  }
  return geo;
}

function getCachedWakeRingGeometry(rx: number, rz: number) {
  const key = `wake_${rx.toFixed(2)}_${rz.toFixed(2)}`;
  let geo = sailGeoCache.get(key);
  if (!geo) {
    const ring = new THREE.RingGeometry(0.9, 1.18, 28);
    ring.scale(rx, rz, 1);
    ring.rotateX(-Math.PI / 2);
    sailGeoCache.set(key, ring);
    geo = ring;
  }
  return geo;
}

const ToonVesselMesh: React.FC<{
  geometry: THREE.BufferGeometry;
  color: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number];
  surfaceTexture?: SurfaceTextureKind;
  outlineLayer?: OutlineLayer;
  outlineThickness?: number;
  doubleSided?: boolean;
}> = ({
  geometry,
  color,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = [1, 1, 1],
  surfaceTexture = 'none',
  outlineLayer = 'prop',
  outlineThickness = 0.015,
  doubleSided = false,
}) => {
  const mood = useLightingMood();
  const mat = useMemo(
    () =>
      getStylizedToonMaterial({
        color,
        surfaceTexture,
        mood,
        outlineLayer,
        doubleSided,
      }),
    [color, surfaceTexture, mood, outlineLayer, doubleSided]
  );
  const effThickness = outlineThickness * OUTLINE_SCALE[outlineLayer];
  const outlineMat = useMemo(
    () =>
      effThickness > 0.0005
        ? getDistanceOutlineMaterial(
            effThickness,
            mood.outlineColor,
            mood.fogColor,
            mood.fogNear,
            mood.fogFar
          )
        : null,
    [effThickness, mood.outlineColor, mood.fogColor, mood.fogNear, mood.fogFar]
  );

  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh geometry={geometry} material={mat} castShadow receiveShadow />
      {outlineMat ? <mesh geometry={geometry} material={outlineMat} /> : null}
    </group>
  );
};

let cachedWakeMat: THREE.MeshBasicMaterial | null = null;

function getSharedWakeMaterial(): THREE.MeshBasicMaterial {
  if (!cachedWakeMat) {
    cachedWakeMat = new THREE.MeshBasicMaterial({
      color: '#EAF3F7',
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
  }
  return cachedWakeMat;
}

const WakeCollar: React.FC<{ rx: number; rz: number; timeSec: number }> = ({
  rx,
  rz,
  timeSec,
}) => {
  const geo = useMemo(() => getCachedWakeRingGeometry(rx, rz), [rx, rz]);
  const mat = useMemo(() => getSharedWakeMaterial(), []);
  const pulse = 1 + Math.sin(timeSec * 1.8) * 0.035;
  return (
    <mesh
      geometry={geo}
      material={mat}
      position={[0, 0.03, 0]}
      scale={[pulse, 1, pulse]}
      renderOrder={1}
    />
  );
};

const DhowBody: React.FC<{
  primary: string;
  secondary: string;
  accent: string;
  billow: { scaleZ: number; skewX: number };
}> = ({ primary, secondary, accent, billow }) => {
  const hullGeo = useMemo(() => getCachedHullGeometry(5.6, 1.95, 1.02, 0.85), []);
  const sailGeo = useMemo(() => getCachedLateenSailGeometry(4.1, 3.85), []);
  return (
    <>
      <ToonVesselMesh
        geometry={hullGeo}
        color={primary}
        position={[0, 0.06, 0]}
        surfaceTexture="wood"
      />
      {/* Raised stern poop deck & rail */}
      <OutlinedRoundedBox
        args={[1.66, 0.42, 1.55]}
        radius={0.05}
        color={primary}
        position={[0, 0.68, -1.95]}
        surfaceTexture="wood"
        outlineLayer="prop"
      />
      <OutlinedRoundedBox
        args={[1.68, 0.14, 0.08]}
        radius={0.02}
        color={accent}
        position={[0, 0.94, -2.68]}
        surfaceTexture="wood"
        outlineLayer="prop"
      />
      {/* Forward-raked mast */}
      <OutlinedCylinder
        args={[0.07, 0.1, 4.6, 10]}
        color="#543822"
        position={[0, 2.55, 0.28]}
        rotation={[0.14, 0, 0]}
        surfaceTexture="wood"
        outlineLayer="prop"
      />
      {/* Diagonal lateen yard spar */}
      <OutlinedCylinder
        args={[0.045, 0.052, 5.2, 8]}
        color="#5C3C24"
        position={[0.04, 3.1, 0.48]}
        rotation={[0.68, 0, 0]}
        surfaceTexture="wood"
        outlineLayer="prop"
      />
      {/* Triangular lateen sail */}
      <ToonVesselMesh
        geometry={sailGeo}
        color={secondary}
        position={[0.06, 1.25, 0.35]}
        rotation={[0, Math.PI * 0.5 + billow.skewX, 0]}
        scale={[1, 1, billow.scaleZ]}
        surfaceTexture="fabric"
        doubleSided
        outlineThickness={0.011}
      />
      {/* Deck cargo barrel & rope coil */}
      <OutlinedCylinder
        args={[0.24, 0.22, 0.48, 12]}
        color="#7A5434"
        position={[-0.42, 0.72, -0.58]}
        surfaceTexture="wood"
        outlineLayer="prop"
      />
    </>
  );
};

const CaravelBody: React.FC<{
  primary: string;
  secondary: string;
  accent: string;
  billow: { scaleZ: number; skewX: number };
}> = ({ primary, secondary, accent, billow }) => {
  const hullGeo = useMemo(() => getCachedHullGeometry(6.4, 2.45, 1.25, 0.6), []);
  const mainSailGeo = useMemo(() => getCachedSquareSailGeometry(2.85, 2.55), []);
  const mizzenSailGeo = useMemo(() => getCachedLateenSailGeometry(2.4, 2.3), []);
  return (
    <>
      <ToonVesselMesh
        geometry={hullGeo}
        color={primary}
        position={[0, 0.08, 0]}
        surfaceTexture="wood"
      />
      {/* Raised stern castle */}
      <OutlinedRoundedBox
        args={[2.08, 1.05, 1.85]}
        radius={0.06}
        color={primary}
        position={[0, 1.06, -2.18]}
        surfaceTexture="wood"
        outlineLayer="prop"
      />
      <OutlinedRoundedBox
        args={[2.16, 0.14, 1.9]}
        radius={0.03}
        color={accent}
        position={[0, 1.62, -2.18]}
        surfaceTexture="wood"
        outlineLayer="prop"
      />
      {/* Forecastle */}
      <OutlinedRoundedBox
        args={[1.64, 0.56, 1.35]}
        radius={0.05}
        color={primary}
        position={[0, 0.84, 2.15]}
        surfaceTexture="wood"
        outlineLayer="prop"
      />
      {/* Bowsprit */}
      <OutlinedCylinder
        args={[0.045, 0.072, 1.85, 8]}
        color="#5C3C24"
        position={[0, 1.15, 3.25]}
        rotation={[1.22, 0, 0]}
        surfaceTexture="wood"
        outlineLayer="prop"
      />
      {/* Main mast + square sail */}
      <OutlinedCylinder
        args={[0.075, 0.11, 5.2, 10]}
        color="#50351F"
        position={[0, 2.9, 0.32]}
        surfaceTexture="wood"
        outlineLayer="prop"
      />
      <OutlinedCylinder
        args={[0.045, 0.045, 3.15, 8]}
        color="#5C3C24"
        position={[0, 3.92, 0.44]}
        rotation={[0, 0, Math.PI / 2]}
        surfaceTexture="wood"
        outlineLayer="prop"
      />
      <ToonVesselMesh
        geometry={mainSailGeo}
        color={secondary}
        position={[0, 2.68, 0.48]}
        rotation={[0, billow.skewX * 0.6, 0]}
        scale={[1, 1, billow.scaleZ]}
        surfaceTexture="fabric"
        doubleSided
        outlineThickness={0.01}
      />
      {/* Subtle cross/emblem stripe on sail */}
      <OutlinedRoundedBox
        args={[0.24, 1.25, 0.04]}
        radius={0.01}
        color={accent}
        position={[0, 2.7, 0.48 + 0.43 * billow.scaleZ]}
        outlineLayer="none"
      />
      <OutlinedRoundedBox
        args={[0.88, 0.2, 0.04]}
        radius={0.01}
        color={accent}
        position={[0, 2.76, 0.48 + 0.43 * billow.scaleZ]}
        outlineLayer="none"
      />
      {/* Crow's nest */}
      <OutlinedCylinder
        args={[0.32, 0.24, 0.34, 10]}
        color={primary}
        position={[0, 4.45, 0.32]}
        surfaceTexture="wood"
        outlineLayer="prop"
      />
      {/* Mizzen mast + lateen sail */}
      <OutlinedCylinder
        args={[0.055, 0.08, 3.7, 8]}
        color="#50351F"
        position={[0, 2.5, -1.85]}
        surfaceTexture="wood"
        outlineLayer="prop"
      />
      <ToonVesselMesh
        geometry={mizzenSailGeo}
        color={secondary}
        position={[0.05, 1.85, -1.78]}
        rotation={[0, Math.PI * 0.5 + billow.skewX, 0]}
        scale={[1, 1, billow.scaleZ]}
        surfaceTexture="fabric"
        doubleSided
        outlineThickness={0.01}
      />
      {/* Stern lantern */}
      <OutlinedCylinder
        args={[0.1, 0.08, 0.26, 6]}
        color="#FFD584"
        position={[0, 1.9, -3.12]}
        outlineLayer="none"
      />
    </>
  );
};

const JunkBody: React.FC<{
  primary: string;
  secondary: string;
  accent: string;
  billow: { scaleZ: number; skewX: number };
}> = ({ primary, secondary, accent, billow }) => {
  const hullGeo = useMemo(() => getCachedHullGeometry(6.2, 2.55, 1.18, 0.15), []);
  const mainSailGeo = useMemo(() => getCachedSquareSailGeometry(2.75, 3.25), []);
  const foreSailGeo = useMemo(() => getCachedSquareSailGeometry(2.05, 2.35), []);
  const battens = [-1.15, -0.58, 0, 0.58, 1.15];
  return (
    <>
      <ToonVesselMesh
        geometry={hullGeo}
        color={primary}
        position={[0, 0.08, 0]}
        surfaceTexture="wood"
      />
      {/* High stepped stern gallery */}
      <OutlinedRoundedBox
        args={[2.22, 1.18, 1.72]}
        radius={0.05}
        color={primary}
        position={[0, 1.1, -2.1]}
        surfaceTexture="wood"
        outlineLayer="prop"
      />
      <OutlinedRoundedBox
        args={[2.4, 0.16, 1.86]}
        radius={0.03}
        color={accent}
        position={[0, 1.72, -2.1]}
        surfaceTexture="wood"
        outlineLayer="prop"
      />
      {/* Flat upturned bow & painted bow eyes */}
      <OutlinedRoundedBox
        args={[1.82, 0.68, 0.42]}
        radius={0.05}
        color={primary}
        position={[0, 0.92, 2.75]}
        surfaceTexture="wood"
        outlineLayer="prop"
      />
      {[-0.62, 0.62].map((sx) => (
        <OutlinedSphere
          key={sx}
          args={[0.1, 10, 8]}
          color="#F4F0E6"
          position={[sx, 0.88, 2.98]}
          outlineLayer="none"
        />
      ))}
      {/* Main ribbed battened sail */}
      <OutlinedCylinder
        args={[0.078, 0.11, 5.1, 10]}
        color="#4B311E"
        position={[0, 2.95, 0.08]}
        surfaceTexture="wood"
        outlineLayer="prop"
      />
      <ToonVesselMesh
        geometry={mainSailGeo}
        color={secondary}
        position={[0, 2.95, 0.16]}
        rotation={[0, billow.skewX * 0.7, 0]}
        scale={[1, 1, billow.scaleZ]}
        surfaceTexture="fabric"
        doubleSided
        outlineThickness={0.011}
      />
      {battens.map((by) => (
        <OutlinedCylinder
          key={by}
          args={[0.025, 0.025, 2.86, 6]}
          color="#5C3D25"
          position={[0, 2.95 + by, 0.24]}
          rotation={[0, 0, Math.PI / 2]}
          outlineLayer="none"
        />
      ))}
      {/* Foremast battened sail */}
      <OutlinedCylinder
        args={[0.055, 0.085, 3.85, 8]}
        color="#4B311E"
        position={[0, 2.4, 1.85]}
        rotation={[0.08, 0, 0]}
        surfaceTexture="wood"
        outlineLayer="prop"
      />
      <ToonVesselMesh
        geometry={foreSailGeo}
        color={secondary}
        position={[0, 2.48, 1.98]}
        rotation={[0, billow.skewX * 0.7, 0]}
        scale={[1, 1, billow.scaleZ]}
        surfaceTexture="fabric"
        doubleSided
        outlineThickness={0.01}
      />
      {/* Steering rudder */}
      <OutlinedRoundedBox
        args={[0.14, 1.32, 0.78]}
        radius={0.02}
        color="#4A321F"
        position={[0, 0.26, -3.18]}
        surfaceTexture="wood"
        outlineLayer="prop"
      />
      {/* Stern hanging lantern */}
      <OutlinedSphere
        args={[0.14, 10, 8]}
        color="#F08A4B"
        position={[0, 2.02, -3.0]}
        outlineLayer="none"
      />
    </>
  );
};

const RowingBoatBody: React.FC<{
  primary: string;
  secondary: string;
  accent: string;
  timeSec: number;
  speed: number;
}> = ({ primary, secondary, accent, timeSec, speed }) => {
  const hullGeo = useMemo(() => getCachedHullGeometry(4.1, 1.35, 0.56, 0.36), []);
  const stroke = computeOarStroke(timeSec, speed);
  const oarPositions: Array<[number, number, number]> = [
    [-0.68, 0.38, 0.55],
    [0.68, 0.38, 0.55],
    [-0.66, 0.38, -0.55],
    [0.66, 0.38, -0.55],
  ];

  return (
    <>
      <ToonVesselMesh
        geometry={hullGeo}
        color={primary}
        position={[0, 0.06, 0]}
        surfaceTexture="wood"
      />
      {/* Inner dark floorboard well */}
      <OutlinedRoundedBox
        args={[0.92, 0.14, 2.85]}
        radius={0.04}
        color="#472E1B"
        position={[0, 0.24, 0]}
        surfaceTexture="wood"
        outlineLayer="none"
      />
      {/* 3 wooden thwart benches */}
      {[-1.05, 0, 1.02].map((z) => (
        <OutlinedRoundedBox
          key={z}
          args={[1.08, 0.07, 0.28]}
          radius={0.015}
          color={secondary}
          position={[0, 0.36, z]}
          surfaceTexture="wood"
          outlineLayer="prop"
        />
      ))}
      {/* Brass bow rope ring */}
      <OutlinedCylinder
        args={[0.09, 0.09, 0.04, 12]}
        color={accent}
        position={[0, 0.38, 2.38]}
        rotation={[Math.PI / 2, 0, 0]}
        surfaceTexture="metal"
        outlineLayer="none"
      />
      {/* Animated side oars */}
      {oarPositions.map(([ox, oy, oz], idx) => {
        const side = ox < 0 ? -1 : 1;
        return (
          <group
            key={idx}
            position={[ox, oy, oz]}
            rotation={[0, side * stroke.sweepY, side * (0.28 + stroke.dipX)]}
          >
            <OutlinedCylinder
              args={[0.025, 0.025, 1.95, 6]}
              color={secondary}
              position={[side * 0.85, -0.1, 0]}
              rotation={[0, 0, Math.PI / 2]}
              surfaceTexture="wood"
              outlineLayer="prop"
            />
            <OutlinedRoundedBox
              args={[0.48, 0.032, 0.16]}
              radius={0.01}
              color={secondary}
              position={[side * 1.72, -0.22, 0]}
              rotation={[0.45, 0, side * -0.15]}
              surfaceTexture="wood"
              outlineLayer="prop"
            />
          </group>
        );
      })}
    </>
  );
};

const DEFAULT_VESSEL_COLORS: Record<
  HistoricalVesselKind,
  { primary: string; secondary: string; accent: string }
> = {
  'sailing-dhow': { primary: '#6E4528', secondary: '#EFE4CE', accent: '#4C2E1B' },
  'sailing-caravel': { primary: '#5E3B23', secondary: '#EDE5D4', accent: '#9B382C' },
  'sailing-junk': { primary: '#593722', secondary: '#9E3E2E', accent: '#C69742' },
  'rowing-boat': { primary: '#7A5232', secondary: '#A57C4F', accent: '#A8894B' },
};

const WAKE_RADII: Record<HistoricalVesselKind, [number, number]> = {
  'sailing-dhow': [1.35, 3.6],
  'sailing-caravel': [1.62, 3.9],
  'sailing-junk': [1.7, 3.85],
  'rowing-boat': [0.95, 2.65],
};

const CREW_SOCKET: Record<HistoricalVesselKind, [number, number, number]> = {
  'sailing-dhow': [0, 0.92, -1.55],
  'sailing-caravel': [0, 1.62, -1.92],
  'sailing-junk': [0, 1.72, -1.85],
  'rowing-boat': [0, 0.36, 0],
};

/**
 * Modular period-authentic historical sailing & rowing vessel component (v4.0).
 * Applies deterministic wave motion, billowing cloth sails, rowing oars, and waterline wake.
 */
export const HistoricalVessel: React.FC<HistoricalVesselProps> = ({
  spec,
  position,
  rotationY,
  speed = 1.0,
  timeSec = 0,
  phaseOffset = 0,
  children,
}) => {
  const kind = (spec.kind in DEFAULT_VESSEL_COLORS
    ? spec.kind
    : 'sailing-dhow') as HistoricalVesselKind;
  const palette = DEFAULT_VESSEL_COLORS[kind];
  const primary = spec.primaryColor ?? palette.primary;
  const secondary = spec.secondaryColor ?? palette.secondary;
  const accent = spec.accentColor ?? palette.accent;
  const windScale = spec.sailWindScale ?? 0.7;

  const wave = computeVesselWaveMotion(timeSec, 0.14 + windScale * 0.12, phaseOffset);
  const billow = computeSailBillow(timeSec + phaseOffset, windScale);

  const resolvedPos = position ?? spec.startPosition;
  const resolvedRotY = rotationY ?? spec.rotationY;
  const [wakeRx, wakeRz] = WAKE_RADII[kind];
  const crewSocket = CREW_SOCKET[kind];

  return (
    <group position={resolvedPos} rotation={[0, resolvedRotY, 0]} scale={spec.scale ?? 1}>
      <WakeCollar rx={wakeRx} rz={wakeRz} timeSec={timeSec + phaseOffset} />
      <group position={[0, wave.bobY, 0]} rotation={[wave.pitch, 0, wave.roll]}>
        {kind === 'sailing-dhow' ? (
          <DhowBody primary={primary} secondary={secondary} accent={accent} billow={billow} />
        ) : kind === 'sailing-caravel' ? (
          <CaravelBody primary={primary} secondary={secondary} accent={accent} billow={billow} />
        ) : kind === 'sailing-junk' ? (
          <JunkBody primary={primary} secondary={secondary} accent={accent} billow={billow} />
        ) : (
          <RowingBoatBody
            primary={primary}
            secondary={secondary}
            accent={accent}
            timeSec={timeSec + phaseOffset}
            speed={speed}
          />
        )}
        {children ? <group position={crewSocket}>{children}</group> : null}
      </group>
    </group>
  );
};

import type React from 'react';
import { useMemo } from 'react';
import * as THREE from 'three';
import type { HistoricalVehicleKind, HistoricalVehicleSpec } from '../../../schema/historical';
import type { OutlineLayer } from '../../../schema/theme';
import {
  ContactShadowDisc,
  OutlinedCylinder,
  OutlinedRoundedBox,
  OutlinedSphere,
  getDistanceOutlineMaterial,
  getStylizedToonMaterial,
  useLightingMood,
} from '../../core/materials';
import type { SurfaceTextureKind } from '../../core/textures';
import { computeSuspensionBounce, computeWheelRotation } from './vehiclePhysics';

export type HistoricalLandVehicleKind = Extract<
  HistoricalVehicleKind,
  'horse-cart' | 'supply-wagon' | 'royal-carriage' | 'war-chariot' | 'vintage-truck'
>;

export interface SpokedWheelProps {
  radius: number;
  width?: number;
  spokes?: number;
  rotationX?: number;
  color?: string;
  rimColor?: string;
  position?: [number, number, number];
  outlineLayer?: OutlineLayer;
}

export interface HistoricalLandVehicleProps {
  spec: HistoricalVehicleSpec;
  position?: [number, number, number];
  rotationY?: number;
  distanceTraveled?: number;
  speed?: number;
  timeSec?: number;
  hitchedAnimalsNode?: React.ReactNode;
  children?: React.ReactNode;
}

const OUTLINE_SCALE: Record<OutlineLayer, number> = {
  hero: 1.0,
  prop: 0.68,
  environment: 0.34,
  none: 0,
};

const torusGeoCache = new Map<string, THREE.TorusGeometry>();
const archGeoCache = new Map<string, THREE.ExtrudeGeometry>();

function getCachedTorusGeometry(radius: number, tube: number, radialSeg = 10, tubularSeg = 22) {
  const key = `${radius.toFixed(3)}_${tube.toFixed(3)}_${radialSeg}_${tubularSeg}`;
  let geo = torusGeoCache.get(key);
  if (!geo) {
    geo = new THREE.TorusGeometry(radius, tube, radialSeg, tubularSeg);
    torusGeoCache.set(key, geo);
  }
  return geo;
}

function getCachedCanopyArchGeometry(
  halfWidth: number,
  archHeight: number,
  length: number,
  thickness: number
) {
  const key = `${halfWidth.toFixed(3)}_${archHeight.toFixed(3)}_${length.toFixed(3)}_${thickness.toFixed(3)}`;
  let geo = archGeoCache.get(key);
  if (!geo) {
    const shape = new THREE.Shape();
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI;
      const x = Math.cos(a) * halfWidth;
      const y = Math.sin(a) * archHeight;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    const innerW = Math.max(0.05, halfWidth - thickness);
    const innerH = Math.max(0.05, archHeight - thickness);
    for (let i = steps; i >= 0; i--) {
      const a = (i / steps) * Math.PI;
      shape.lineTo(Math.cos(a) * innerW, Math.sin(a) * innerH);
    }
    shape.closePath();

    geo = new THREE.ExtrudeGeometry(shape, {
      depth: length,
      bevelEnabled: false,
      curveSegments: 12,
    });
    geo.translate(0, 0, -length * 0.5);
    geo.computeVertexNormals();
    archGeoCache.set(key, geo);
  }
  return geo;
}

function getCachedCarriageCabGeometry(width: number, height: number, length: number) {
  const key = `cab_${width.toFixed(2)}_${height.toFixed(2)}_${length.toFixed(2)}`;
  let geo = archGeoCache.get(key);
  if (!geo) {
    const hl = length * 0.5;
    const shape = new THREE.Shape();
    shape.moveTo(-hl * 0.78, 0);
    shape.quadraticCurveTo(-hl, height * 0.35, -hl * 0.94, height * 0.84);
    shape.quadraticCurveTo(0, height * 1.08, hl * 0.94, height * 0.84);
    shape.quadraticCurveTo(hl, height * 0.35, hl * 0.78, 0);
    shape.closePath();

    geo = new THREE.ExtrudeGeometry(shape, {
      depth: width,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 2,
    });
    geo.translate(0, 0, -width * 0.5);
    geo.rotateY(Math.PI / 2);
    geo.computeVertexNormals();
    archGeoCache.set(key, geo);
  }
  return geo;
}

const ToonMesh: React.FC<{
  geometry: THREE.BufferGeometry;
  color: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  surfaceTexture?: SurfaceTextureKind;
  outlineLayer?: OutlineLayer;
  outlineThickness?: number;
  doubleSided?: boolean;
}> = ({
  geometry,
  color,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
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
    <group position={position} rotation={rotation}>
      <mesh geometry={geometry} material={mat} castShadow receiveShadow />
      {outlineMat ? <mesh geometry={geometry} material={outlineMat} /> : null}
    </group>
  );
};

function blendTowardWeather(hex: string, agingLevel = 0): string {
  const amount = Math.max(0, Math.min(1, agingLevel)) * 0.36;
  if (amount <= 0.001) return hex;
  const src = new THREE.Color(hex);
  const dust = new THREE.Color('#6F5E4D');
  src.lerp(dust, amount);
  return `#${src.getHexString()}`;
}

/**
 * Reusable stylized spoked wheel rotating cleanly around the X axis (forward motion = +Z).
 */
export const SpokedWheel: React.FC<SpokedWheelProps> = ({
  radius,
  width = 0.1,
  spokes = 8,
  rotationX = 0,
  color = '#6F492C',
  rimColor = '#3A322E',
  position = [0, 0, 0],
  outlineLayer = 'prop',
}) => {
  const rimTube = Math.max(0.032, radius * 0.088);
  const outerGeo = useMemo(
    () => getCachedTorusGeometry(radius - rimTube * 0.65, rimTube * 0.85, 8, 22),
    [radius, rimTube]
  );
  const tireGeo = useMemo(
    () => getCachedTorusGeometry(radius - rimTube * 0.32, rimTube * 0.42, 8, 22),
    [radius, rimTube]
  );
  const spokeLen = Math.max(0.1, (radius - rimTube) * 1.9);
  const spokeIndices = useMemo(() => Array.from({ length: spokes }, (_, i) => i), [spokes]);

  return (
    <group position={position} rotation={[rotationX, 0, 0]}>
      {/* Wooden felloe ring */}
      <ToonMesh
        geometry={outerGeo}
        color={color}
        rotation={[0, Math.PI / 2, 0]}
        surfaceTexture="wood"
        outlineLayer={outlineLayer}
        outlineThickness={0.014}
      />
      {/* Outer iron/bronze tire band */}
      <ToonMesh
        geometry={tireGeo}
        color={rimColor}
        rotation={[0, Math.PI / 2, 0]}
        surfaceTexture="metal"
        outlineLayer="none"
      />
      {/* Hub */}
      <OutlinedCylinder
        args={[radius * 0.19, radius * 0.19, width * 1.55, 12]}
        color={color}
        rotation={[0, 0, Math.PI / 2]}
        surfaceTexture="wood"
        outlineLayer={outlineLayer}
      />
      <OutlinedCylinder
        args={[radius * 0.11, radius * 0.11, width * 1.85, 10]}
        color={rimColor}
        rotation={[0, 0, Math.PI / 2]}
        surfaceTexture="metal"
        outlineLayer="none"
      />
      {/* Spokes */}
      {spokeIndices.map((i) => {
        const angle = (i / Math.max(2, spokes)) * Math.PI * 2;
        return (
          <OutlinedCylinder
            key={i}
            args={[Math.max(0.018, radius * 0.042), Math.max(0.022, radius * 0.048), spokeLen, 6]}
            color={color}
            rotation={[angle, 0, 0]}
            surfaceTexture="wood"
            outlineLayer={outlineLayer}
            outlineThickness={0.008}
          />
        );
      })}
    </group>
  );
};

const RubberTire: React.FC<{
  radius: number;
  width: number;
  rotationX: number;
  rimColor: string;
  position: [number, number, number];
}> = ({ radius, width, rotationX, rimColor, position }) => {
  const lugs = [0, 1, 2, 3, 4, 5];
  return (
    <group position={position} rotation={[rotationX, 0, 0]}>
      <OutlinedCylinder
        args={[radius, radius, width, 18]}
        color="#252427"
        rotation={[0, 0, Math.PI / 2]}
        outlineLayer="prop"
      />
      <OutlinedCylinder
        args={[radius * 0.56, radius * 0.56, width * 1.06, 14]}
        color={rimColor}
        rotation={[0, 0, Math.PI / 2]}
        surfaceTexture="metal"
        outlineLayer="prop"
      />
      <OutlinedCylinder
        args={[radius * 0.22, radius * 0.22, width * 1.24, 10]}
        color="#3D3835"
        rotation={[0, 0, Math.PI / 2]}
        surfaceTexture="metal"
        outlineLayer="none"
      />
      {lugs.map((i) => {
        const a = (i / lugs.length) * Math.PI * 2;
        return (
          <OutlinedRoundedBox
            key={i}
            args={[width * 1.08, 0.032, 0.032]}
            radius={0.008}
            color="#D0C7B5"
            position={[0, Math.sin(a) * radius * 0.36, Math.cos(a) * radius * 0.36]}
            outlineLayer="none"
          />
        );
      })}
    </group>
  );
};

const DEFAULT_WHEEL_RADIUS: Record<HistoricalLandVehicleKind, number> = {
  'horse-cart': 0.56,
  'supply-wagon': 0.52,
  'royal-carriage': 0.62,
  'war-chariot': 0.48,
  'vintage-truck': 0.46,
};

const SHADOW_SIZE: Record<HistoricalLandVehicleKind, [number, number]> = {
  'horse-cart': [1.3, 1.8],
  'supply-wagon': [1.45, 2.6],
  'royal-carriage': [1.4, 2.55],
  'war-chariot': [1.2, 1.6],
  'vintage-truck': [1.42, 2.7],
};

const SEAT_SOCKET: Record<HistoricalLandVehicleKind, [number, number, number]> = {
  'horse-cart': [0, 0.88, 0.68],
  'supply-wagon': [0, 1.15, 1.32],
  'royal-carriage': [0, 1.25, 1.48],
  'war-chariot': [0, 0.58, -0.08],
  'vintage-truck': [0, 1.12, 0.48],
};

const HARNESS_SOCKET_Z: Record<HistoricalLandVehicleKind, number> = {
  'horse-cart': 2.35,
  'supply-wagon': 2.72,
  'royal-carriage': 2.8,
  'war-chariot': 2.25,
  'vintage-truck': 2.55,
};

const HorseCartBody: React.FC<{
  primary: string;
  secondary: string;
  accent: string;
  wheelR: number;
  rotX: number;
  bounce: { bounceY: number; pitch: number; roll: number };
}> = ({ primary, secondary, accent, wheelR, rotX, bounce }) => {
  const slatZ = [-0.88, -0.44, 0, 0.44, 0.88];
  return (
    <>
      <SpokedWheel
        radius={wheelR}
        rotationX={rotX}
        color={primary}
        rimColor={accent}
        position={[-0.86, wheelR, 0]}
      />
      <SpokedWheel
        radius={wheelR}
        rotationX={rotX}
        color={primary}
        rimColor={accent}
        position={[0.86, wheelR, 0]}
      />
      <OutlinedCylinder
        args={[0.065, 0.065, 1.78, 8]}
        color={secondary}
        rotation={[0, 0, Math.PI / 2]}
        position={[0, wheelR, 0]}
        surfaceTexture="wood"
        outlineLayer="prop"
      />
      <group position={[0, wheelR + 0.12 + bounce.bounceY, 0]} rotation={[bounce.pitch, 0, bounce.roll]}>
        {/* Flatbed deck */}
        <OutlinedRoundedBox
          args={[1.48, 0.12, 2.25]}
          radius={0.025}
          color={primary}
          position={[0, 0.06, 0]}
          surfaceTexture="wood"
          outlineLayer="prop"
        />
        {/* Side posts & slats */}
        {[-0.68, 0.68].map((sx) => (
          <group key={sx}>
            {slatZ.map((z) => (
              <OutlinedRoundedBox
                key={z}
                args={[0.07, 0.62, 0.07]}
                radius={0.015}
                color={secondary}
                position={[sx, 0.42, z]}
                surfaceTexture="wood"
                outlineLayer="prop"
              />
            ))}
            <OutlinedRoundedBox
              args={[0.055, 0.1, 2.15]}
              radius={0.012}
              color={primary}
              position={[sx, 0.36, 0]}
              surfaceTexture="wood"
              outlineLayer="prop"
            />
            <OutlinedRoundedBox
              args={[0.055, 0.11, 2.15]}
              radius={0.012}
              color={primary}
              position={[sx, 0.62, 0]}
              surfaceTexture="wood"
              outlineLayer="prop"
            />
          </group>
        ))}
        {/* Front headboard */}
        <OutlinedRoundedBox
          args={[1.42, 0.56, 0.08]}
          radius={0.02}
          color={secondary}
          position={[0, 0.38, 1.08]}
          surfaceTexture="wood"
          outlineLayer="prop"
        />
        {/* Cargo sacks & crate */}
        <OutlinedRoundedBox
          args={[0.62, 0.46, 0.58]}
          radius={0.03}
          color="#8C6239"
          position={[-0.28, 0.35, -0.35]}
          surfaceTexture="wood"
          outlineLayer="prop"
          creaseThresholdDeg={32}
        />
        <OutlinedSphere
          args={[0.28, 12, 10]}
          color="#B79E74"
          position={[0.3, 0.3, -0.32]}
          scale={[1.1, 0.78, 1.35]}
          surfaceTexture="fabric"
          outlineLayer="prop"
        />
        <OutlinedSphere
          args={[0.24, 12, 10]}
          color="#9E845E"
          position={[0.2, 0.58, -0.4]}
          scale={[1.1, 0.72, 1.25]}
          surfaceTexture="fabric"
          outlineLayer="prop"
        />
        <OutlinedRoundedBox
          args={[0.56, 0.34, 0.52]}
          radius={0.025}
          color="#A17449"
          position={[-0.24, 0.29, 0.32]}
          surfaceTexture="wood"
          outlineLayer="prop"
        />
        {/* Wooden draft shafts + hitch bar */}
        {[-0.46, 0.46].map((sx) => (
          <OutlinedRoundedBox
            key={sx}
            args={[0.08, 0.08, 1.65]}
            radius={0.015}
            color={secondary}
            position={[sx, 0.06, 1.72]}
            rotation={[-0.08, 0, 0]}
            surfaceTexture="wood"
            outlineLayer="prop"
          />
        ))}
        <OutlinedRoundedBox
          args={[1.08, 0.07, 0.08]}
          radius={0.015}
          color={accent}
          position={[0, 0.12, 2.38]}
          surfaceTexture="metal"
          outlineLayer="prop"
        />
      </group>
    </>
  );
};

const SupplyWagonBody: React.FC<{
  primary: string;
  secondary: string;
  accent: string;
  wheelR: number;
  rotX: number;
  bounce: { bounceY: number; pitch: number; roll: number };
}> = ({ primary, secondary, accent, wheelR, rotX, bounce }) => {
  const frontR = wheelR * 0.84;
  const canopyGeo = useMemo(() => getCachedCanopyArchGeometry(0.86, 1.04, 2.95, 0.07), []);
  const hoopGeo = useMemo(() => getCachedCanopyArchGeometry(0.885, 1.065, 0.08, 0.06), []);
  const hoopPositions = [-1.32, -0.66, 0, 0.66, 1.32];

  return (
    <>
      {/* Rear wheels & axle */}
      <SpokedWheel
        radius={wheelR}
        rotationX={rotX}
        color={primary}
        rimColor={accent}
        position={[-0.96, wheelR, -1.08]}
      />
      <SpokedWheel
        radius={wheelR}
        rotationX={rotX}
        color={primary}
        rimColor={accent}
        position={[0.96, wheelR, -1.08]}
      />
      <OutlinedCylinder
        args={[0.068, 0.068, 2.0, 8]}
        color={primary}
        rotation={[0, 0, Math.PI / 2]}
        position={[0, wheelR, -1.08]}
        surfaceTexture="wood"
        outlineLayer="prop"
      />
      {/* Front wheels & axle */}
      <SpokedWheel
        radius={frontR}
        rotationX={rotX * (wheelR / frontR)}
        color={primary}
        rimColor={accent}
        position={[-0.92, frontR, 1.12]}
      />
      <SpokedWheel
        radius={frontR}
        rotationX={rotX * (wheelR / frontR)}
        color={primary}
        rimColor={accent}
        position={[0.92, frontR, 1.12]}
      />
      <OutlinedCylinder
        args={[0.062, 0.062, 1.92, 8]}
        color={primary}
        rotation={[0, 0, Math.PI / 2]}
        position={[0, frontR, 1.12]}
        surfaceTexture="wood"
        outlineLayer="prop"
      />

      <group position={[0, wheelR + 0.14 + bounce.bounceY, 0]} rotation={[bounce.pitch, 0, bounce.roll]}>
        {/* Timber undercarriage beams */}
        {[-0.54, 0.54].map((sx) => (
          <OutlinedRoundedBox
            key={sx}
            args={[0.1, 0.14, 3.05]}
            radius={0.02}
            color={primary}
            position={[sx, -0.02, 0.04]}
            surfaceTexture="wood"
            outlineLayer="prop"
          />
        ))}
        {/* Wagon bed & high sideboards */}
        <OutlinedRoundedBox
          args={[1.66, 0.14, 3.25]}
          radius={0.025}
          color={primary}
          position={[0, 0.12, 0.02]}
          surfaceTexture="wood"
          outlineLayer="prop"
        />
        {[-0.78, 0.78].map((sx) => (
          <OutlinedRoundedBox
            key={sx}
            args={[0.1, 0.62, 3.18]}
            radius={0.02}
            color={primary}
            position={[sx, 0.48, 0.02]}
            surfaceTexture="wood"
            outlineLayer="prop"
            creaseThresholdDeg={34}
          />
        ))}
        {/* Rear tailgate & visible crates */}
        <OutlinedRoundedBox
          args={[1.56, 0.42, 0.09]}
          radius={0.02}
          color={primary}
          position={[0, 0.38, -1.56]}
          surfaceTexture="wood"
          outlineLayer="prop"
        />
        <OutlinedRoundedBox
          args={[0.64, 0.52, 0.58]}
          radius={0.025}
          color="#9A7045"
          position={[-0.25, 0.44, -1.16]}
          surfaceTexture="wood"
          outlineLayer="prop"
        />
        {/* Curved linen canopy */}
        <ToonMesh
          geometry={canopyGeo}
          color={secondary}
          position={[0, 0.74, -0.1]}
          surfaceTexture="fabric"
          outlineLayer="prop"
          doubleSided
        />
        {hoopPositions.map((z) => (
          <ToonMesh
            key={z}
            geometry={hoopGeo}
            color={primary}
            position={[0, 0.74, z - 0.1]}
            surfaceTexture="wood"
            outlineLayer="none"
          />
        ))}
        {/* Driver seat bench */}
        <OutlinedRoundedBox
          args={[1.52, 0.1, 0.42]}
          radius={0.02}
          color={primary}
          position={[0, 0.78, 1.32]}
          surfaceTexture="wood"
          outlineLayer="prop"
        />
        <OutlinedRoundedBox
          args={[1.5, 0.08, 0.32]}
          radius={0.02}
          color={primary}
          position={[0, 0.38, 1.66]}
          rotation={[0.45, 0, 0]}
          surfaceTexture="wood"
          outlineLayer="prop"
        />
        {/* Twin draft tongue */}
        <OutlinedRoundedBox
          args={[0.1, 0.09, 1.5]}
          radius={0.018}
          color={primary}
          position={[0, -0.02, 2.15]}
          rotation={[-0.08, 0, 0]}
          surfaceTexture="wood"
          outlineLayer="prop"
        />
        <OutlinedRoundedBox
          args={[1.22, 0.075, 0.08]}
          radius={0.015}
          color={accent}
          position={[0, 0.06, 2.74]}
          surfaceTexture="metal"
          outlineLayer="prop"
        />
      </group>
    </>
  );
};

const RoyalCarriageBody: React.FC<{
  primary: string;
  secondary: string;
  accent: string;
  wheelR: number;
  rotX: number;
  bounce: { bounceY: number; pitch: number; roll: number };
}> = ({ primary, secondary, accent, wheelR, rotX, bounce }) => {
  const rearR = wheelR * 1.14;
  const frontR = wheelR * 0.84;
  const cabGeo = useMemo(() => getCachedCarriageCabGeometry(1.48, 1.48, 1.88), []);

  return (
    <>
      <SpokedWheel
        radius={rearR}
        spokes={10}
        rotationX={rotX * (wheelR / rearR)}
        color={secondary}
        rimColor={accent}
        position={[-0.98, rearR, -1.04]}
      />
      <SpokedWheel
        radius={rearR}
        spokes={10}
        rotationX={rotX * (wheelR / rearR)}
        color={secondary}
        rimColor={accent}
        position={[0.98, rearR, -1.04]}
      />
      <SpokedWheel
        radius={frontR}
        spokes={8}
        rotationX={rotX * (wheelR / frontR)}
        color={secondary}
        rimColor={accent}
        position={[-0.92, frontR, 1.18]}
      />
      <SpokedWheel
        radius={frontR}
        spokes={8}
        rotationX={rotX * (wheelR / frontR)}
        color={secondary}
        rimColor={accent}
        position={[0.92, frontR, 1.18]}
      />
      {/* Axles */}
      <OutlinedCylinder
        args={[0.058, 0.058, 2.02, 8]}
        color={accent}
        rotation={[0, 0, Math.PI / 2]}
        position={[0, rearR, -1.04]}
        surfaceTexture="metal"
        outlineLayer="prop"
      />
      <OutlinedCylinder
        args={[0.052, 0.052, 1.9, 8]}
        color={accent}
        rotation={[0, 0, Math.PI / 2]}
        position={[0, frontR, 1.18]}
        surfaceTexture="metal"
        outlineLayer="prop"
      />

      <group position={[0, wheelR * 0.82 + bounce.bounceY, 0]} rotation={[bounce.pitch, 0, bounce.roll]}>
        {/* Curved chassis rails */}
        {[-0.64, 0.64].map((sx) => (
          <OutlinedRoundedBox
            key={sx}
            args={[0.08, 0.1, 2.75]}
            radius={0.02}
            color={accent}
            position={[sx, 0.04, 0.12]}
            surfaceTexture="metal"
            outlineLayer="prop"
          />
        ))}
        {/* Ornate enclosed curved cab */}
        <ToonMesh
          geometry={cabGeo}
          color={primary}
          position={[0, 0.18, -0.22]}
          surfaceTexture="wood"
          outlineLayer="prop"
        />
        {/* Gold trim beltline & roof crown */}
        <OutlinedRoundedBox
          args={[1.6, 0.075, 1.82]}
          radius={0.02}
          color={accent}
          position={[0, 0.9, -0.22]}
          surfaceTexture="metal"
          outlineLayer="prop"
        />
        <OutlinedRoundedBox
          args={[1.56, 0.075, 1.62]}
          radius={0.02}
          color={accent}
          position={[0, 1.64, -0.22]}
          surfaceTexture="metal"
          outlineLayer="prop"
        />
        {/* Recessed glass-dark side windows */}
        {[-0.79, 0.79].map((sx) => (
          <group key={sx}>
            <OutlinedRoundedBox
              args={[0.05, 0.48, 0.62]}
              radius={0.02}
              color="#1A2634"
              position={[sx, 1.24, -0.22]}
              outlineLayer="none"
            />
            {/* Door handle */}
            <OutlinedSphere
              args={[0.04, 8, 8]}
              color={accent}
              position={[sx > 0 ? sx + 0.03 : sx - 0.03, 0.78, -0.5]}
              outlineLayer="none"
            />
          </group>
        ))}
        {/* Twin side brass lanterns */}
        {[-0.78, 0.78].map((sx) => (
          <group key={sx} position={[sx, 1.18, 0.74]}>
            <OutlinedCylinder args={[0.075, 0.06, 0.22, 6]} color="#FFD68A" outlineLayer="none" />
            <OutlinedCylinder
              args={[0.1, 0.06, 0.07, 6]}
              color={accent}
              position={[0, 0.14, 0]}
              surfaceTexture="metal"
              outlineLayer="prop"
            />
          </group>
        ))}
        {/* Coachman box seat */}
        <OutlinedRoundedBox
          args={[1.28, 0.42, 0.56]}
          radius={0.04}
          color={secondary}
          position={[0, 0.62, 1.26]}
          surfaceTexture="leather"
          outlineLayer="prop"
        />
        <OutlinedRoundedBox
          args={[1.26, 0.16, 0.44]}
          radius={0.04}
          color={accent}
          position={[0, 0.88, 1.22]}
          surfaceTexture="fabric"
          outlineLayer="prop"
        />
        {/* Coachman footboard */}
        <OutlinedRoundedBox
          args={[1.18, 0.07, 0.38]}
          radius={0.015}
          color={secondary}
          position={[0, 0.34, 1.68]}
          rotation={[0.45, 0, 0]}
          surfaceTexture="wood"
          outlineLayer="prop"
        />
        {/* Harness tongue */}
        <OutlinedRoundedBox
          args={[0.09, 0.08, 1.35]}
          radius={0.018}
          color={secondary}
          position={[0, 0.04, 2.22]}
          surfaceTexture="wood"
          outlineLayer="prop"
        />
      </group>
    </>
  );
};

const WarChariotBody: React.FC<{
  primary: string;
  secondary: string;
  accent: string;
  wheelR: number;
  rotX: number;
  bounce: { bounceY: number; pitch: number; roll: number };
}> = ({ primary, secondary, accent, wheelR, rotX, bounce }) => {
  const arcAngles = [-0.88, -0.44, 0, 0.44, 0.88];
  return (
    <>
      <SpokedWheel
        radius={wheelR}
        spokes={8}
        rotationX={rotX}
        color={primary}
        rimColor={accent}
        position={[-0.78, wheelR, 0]}
      />
      <SpokedWheel
        radius={wheelR}
        spokes={8}
        rotationX={rotX}
        color={primary}
        rimColor={accent}
        position={[0.78, wheelR, 0]}
      />
      <OutlinedCylinder
        args={[0.055, 0.055, 1.68, 8]}
        color={primary}
        rotation={[0, 0, Math.PI / 2]}
        position={[0, wheelR, 0]}
        surfaceTexture="wood"
        outlineLayer="prop"
      />

      <group position={[0, wheelR + 0.04 + bounce.bounceY, 0]} rotation={[bounce.pitch, 0, bounce.roll]}>
        {/* D-shaped open rear platform */}
        <OutlinedRoundedBox
          args={[1.28, 0.09, 0.92]}
          radius={0.03}
          color={primary}
          position={[0, 0.05, -0.02]}
          surfaceTexture="wood"
          outlineLayer="prop"
        />
        {/* Curved front shield wall built from angled bronze-trimmed facets */}
        {arcAngles.map((a, idx) => (
          <OutlinedRoundedBox
            key={idx}
            args={[0.36, 0.86, 0.085]}
            radius={0.02}
            color={secondary}
            position={[Math.sin(a) * 0.62, 0.48, Math.cos(a) * 0.48 + 0.06]}
            rotation={[0, a, 0]}
            surfaceTexture="leather"
            outlineLayer="prop"
          />
        ))}
        {/* Bronze top shield rail */}
        {arcAngles.map((a, idx) => (
          <OutlinedRoundedBox
            key={`rim-${idx}`}
            args={[0.38, 0.075, 0.1]}
            radius={0.02}
            color={accent}
            position={[Math.sin(a) * 0.62, 0.92, Math.cos(a) * 0.48 + 0.06]}
            rotation={[0, a, 0]}
            surfaceTexture="metal"
            outlineLayer="none"
          />
        ))}
        {/* Side quiver & spear rack */}
        <group position={[0.64, 0.46, 0.12]} rotation={[0.28, 0, -0.14]}>
          <OutlinedCylinder
            args={[0.1, 0.075, 0.56, 10]}
            color="#5C3B24"
            surfaceTexture="leather"
            outlineLayer="prop"
          />
          <OutlinedCylinder
            args={[0.022, 0.022, 1.38, 6]}
            color="#6E4A2C"
            position={[0.02, 0.36, 0]}
            surfaceTexture="wood"
            outlineLayer="none"
          />
        </group>
        {/* Central rising draft pole & yoke */}
        <OutlinedRoundedBox
          args={[0.08, 0.08, 1.85]}
          radius={0.015}
          color={primary}
          position={[0, 0.14, 1.32]}
          rotation={[-0.18, 0, 0]}
          surfaceTexture="wood"
          outlineLayer="prop"
        />
        <OutlinedRoundedBox
          args={[1.18, 0.07, 0.09]}
          radius={0.02}
          color={accent}
          position={[0, 0.31, 2.22]}
          surfaceTexture="metal"
          outlineLayer="prop"
        />
      </group>
    </>
  );
};

const VintageTruckBody: React.FC<{
  primary: string;
  secondary: string;
  accent: string;
  wheelR: number;
  rotX: number;
  bounce: { bounceY: number; pitch: number; roll: number };
}> = ({ primary, secondary, accent, wheelR, rotX, bounce }) => {
  return (
    <>
      {/* 4 rubber tires */}
      <RubberTire
        radius={wheelR}
        width={0.24}
        rotationX={rotX}
        rimColor={accent}
        position={[-0.88, wheelR, -1.08]}
      />
      <RubberTire
        radius={wheelR}
        width={0.24}
        rotationX={rotX}
        rimColor={accent}
        position={[0.88, wheelR, -1.08]}
      />
      <RubberTire
        radius={wheelR}
        width={0.22}
        rotationX={rotX}
        rimColor={accent}
        position={[-0.86, wheelR, 1.24]}
      />
      <RubberTire
        radius={wheelR}
        width={0.22}
        rotationX={rotX}
        rimColor={accent}
        position={[0.86, wheelR, 1.24]}
      />

      <group position={[0, wheelR + 0.06 + bounce.bounceY, 0]} rotation={[bounce.pitch, 0, bounce.roll]}>
        {/* Ladder frame chassis */}
        <OutlinedRoundedBox
          args={[1.38, 0.16, 3.65]}
          radius={0.025}
          color="#2B2E33"
          position={[0, 0.02, 0.08]}
          surfaceTexture="metal"
          outlineLayer="prop"
        />
        {/* Steel cab */}
        <OutlinedRoundedBox
          args={[1.56, 1.28, 1.06]}
          radius={0.08}
          color={primary}
          position={[0, 0.86, 0.44]}
          surfaceTexture="metal"
          outlineLayer="prop"
          creaseThresholdDeg={30}
        />
        {/* Flat windshield glass */}
        <OutlinedRoundedBox
          args={[1.34, 0.46, 0.06]}
          radius={0.015}
          color="#1D2B38"
          position={[0, 1.12, 0.96]}
          outlineLayer="none"
        />
        {/* Side cab windows */}
        {[-0.78, 0.78].map((sx) => (
          <OutlinedRoundedBox
            key={sx}
            args={[0.05, 0.42, 0.62]}
            radius={0.015}
            color="#1D2B38"
            position={[sx, 1.12, 0.44]}
            outlineLayer="none"
          />
        ))}
        {/* Roof visor */}
        <OutlinedRoundedBox
          args={[1.54, 0.055, 0.24]}
          radius={0.015}
          color={primary}
          position={[0, 1.46, 1.02]}
          rotation={[0.25, 0, 0]}
          surfaceTexture="metal"
          outlineLayer="prop"
        />
        {/* Rounded engine hood */}
        <OutlinedRoundedBox
          args={[1.08, 0.72, 1.08]}
          radius={0.14}
          color={primary}
          position={[0, 0.56, 1.38]}
          surfaceTexture="metal"
          outlineLayer="prop"
        />
        {/* Brass/chrome radiator grille */}
        <OutlinedRoundedBox
          args={[0.88, 0.62, 0.09]}
          radius={0.03}
          color={accent}
          position={[0, 0.52, 1.92]}
          surfaceTexture="metal"
          outlineLayer="prop"
        />
        {/* Round headlamps */}
        {[-0.64, 0.64].map((sx) => (
          <group key={sx} position={[sx, 0.48, 1.84]}>
            <OutlinedCylinder
              args={[0.12, 0.1, 0.18, 12]}
              color="#2E3236"
              rotation={[Math.PI / 2, 0, 0]}
              surfaceTexture="metal"
              outlineLayer="prop"
            />
            <OutlinedCylinder
              args={[0.095, 0.095, 0.04, 12]}
              color="#FFE2A1"
              rotation={[Math.PI / 2, 0, 0]}
              position={[0, 0, 0.09]}
              outlineLayer="none"
            />
          </group>
        ))}
        {/* Curved front fenders + running boards */}
        {[-0.84, 0.84].map((sx) => (
          <group key={sx}>
            <OutlinedRoundedBox
              args={[0.38, 0.14, 1.02]}
              radius={0.06}
              color="#2B2E33"
              position={[sx, 0.34, 1.24]}
              surfaceTexture="metal"
              outlineLayer="prop"
            />
            <OutlinedRoundedBox
              args={[0.28, 0.06, 0.96]}
              radius={0.015}
              color="#2B2E33"
              position={[sx, 0.08, 0.38]}
              surfaceTexture="metal"
              outlineLayer="prop"
            />
            <OutlinedRoundedBox
              args={[0.36, 0.12, 0.96]}
              radius={0.05}
              color="#2B2E33"
              position={[sx, 0.34, -1.08]}
              surfaceTexture="metal"
              outlineLayer="prop"
            />
          </group>
        ))}
        {/* Front bumper */}
        <OutlinedRoundedBox
          args={[1.82, 0.14, 0.12]}
          radius={0.025}
          color="#3A3D42"
          position={[0, 0.12, 2.02]}
          surfaceTexture="metal"
          outlineLayer="prop"
        />
        {/* Wooden cargo bed with stake sides */}
        <OutlinedRoundedBox
          args={[1.64, 0.12, 1.98]}
          radius={0.025}
          color={secondary}
          position={[0, 0.18, -1.06]}
          surfaceTexture="wood"
          outlineLayer="prop"
        />
        {[-0.78, 0.78].map((sx) => (
          <OutlinedRoundedBox
            key={sx}
            args={[0.09, 0.64, 1.96]}
            radius={0.02}
            color={secondary}
            position={[sx, 0.56, -1.06]}
            surfaceTexture="wood"
            outlineLayer="prop"
          />
        ))}
        <OutlinedRoundedBox
          args={[1.56, 0.48, 0.08]}
          radius={0.02}
          color={secondary}
          position={[0, 0.48, -2.0]}
          surfaceTexture="wood"
          outlineLayer="prop"
        />
        <OutlinedRoundedBox
          args={[0.66, 0.52, 0.62]}
          radius={0.025}
          color="#8E6842"
          position={[0.22, 0.5, -1.1]}
          surfaceTexture="wood"
          outlineLayer="prop"
        />
      </group>
    </>
  );
};

const DEFAULT_COLORS: Record<
  HistoricalLandVehicleKind,
  { primary: string; secondary: string; accent: string }
> = {
  'horse-cart': { primary: '#7B5334', secondary: '#5D3D24', accent: '#3B3330' },
  'supply-wagon': { primary: '#6B472B', secondary: '#E5DBC7', accent: '#423934' },
  'royal-carriage': { primary: '#6C222B', secondary: '#3B2820', accent: '#C8A14B' },
  'war-chariot': { primary: '#744D2D', secondary: '#613A22', accent: '#B88940' },
  'vintage-truck': { primary: '#4D5C43', secondary: '#7D5736', accent: '#B89B62' },
};

/**
 * Modular period-authentic historical land vehicle component (v4.0).
 * Supports exact distance-synced wheel rotation, deterministic suspension bounce,
 * optional hitched draft animals socket, and passenger/driver seat socket.
 */
export const HistoricalLandVehicle: React.FC<HistoricalLandVehicleProps> = ({
  spec,
  position,
  rotationY,
  distanceTraveled = 0,
  speed = 0,
  timeSec = 0,
  hitchedAnimalsNode,
  children,
}) => {
  const kind = (spec.kind in DEFAULT_COLORS
    ? spec.kind
    : 'horse-cart') as HistoricalLandVehicleKind;
  const palette = DEFAULT_COLORS[kind];
  const aging = spec.agingLevel ?? 0;

  const primary = blendTowardWeather(spec.primaryColor ?? palette.primary, aging);
  const secondary = blendTowardWeather(spec.secondaryColor ?? palette.secondary, aging);
  const accent = blendTowardWeather(spec.accentColor ?? palette.accent, aging * 0.65);

  const wheelR = spec.wheelRadius ?? DEFAULT_WHEEL_RADIUS[kind];
  const rotX = computeWheelRotation(distanceTraveled, wheelR);
  const bounce = computeSuspensionBounce(timeSec, speed, spec.suspensionBounce ?? 0.35);

  const resolvedPos = position ?? spec.startPosition;
  const resolvedRotY = rotationY ?? spec.rotationY;
  const [shadowRx, shadowRz] = SHADOW_SIZE[kind];
  const seatSocket = SEAT_SOCKET[kind];
  const harnessZ = HARNESS_SOCKET_Z[kind];

  return (
    <group position={resolvedPos} rotation={[0, resolvedRotY, 0]} scale={spec.scale ?? 1}>
      <ContactShadowDisc
        position={[0, 0.02, 0]}
        radiusX={shadowRx}
        radiusZ={shadowRz}
        opacity={0.56}
      />

      {kind === 'horse-cart' ? (
        <HorseCartBody
          primary={primary}
          secondary={secondary}
          accent={accent}
          wheelR={wheelR}
          rotX={rotX}
          bounce={bounce}
        />
      ) : kind === 'supply-wagon' ? (
        <SupplyWagonBody
          primary={primary}
          secondary={secondary}
          accent={accent}
          wheelR={wheelR}
          rotX={rotX}
          bounce={bounce}
        />
      ) : kind === 'royal-carriage' ? (
        <RoyalCarriageBody
          primary={primary}
          secondary={secondary}
          accent={accent}
          wheelR={wheelR}
          rotX={rotX}
          bounce={bounce}
        />
      ) : kind === 'war-chariot' ? (
        <WarChariotBody
          primary={primary}
          secondary={secondary}
          accent={accent}
          wheelR={wheelR}
          rotX={rotX}
          bounce={bounce}
        />
      ) : (
        <VintageTruckBody
          primary={primary}
          secondary={secondary}
          accent={accent}
          wheelR={wheelR}
          rotX={rotX}
          bounce={bounce}
        />
      )}

      {children ? (
        <group
          position={[seatSocket[0], seatSocket[1] + bounce.bounceY, seatSocket[2]]}
          rotation={[bounce.pitch, 0, bounce.roll]}
        >
          {children}
        </group>
      ) : null}

      {hitchedAnimalsNode ? <group position={[0, 0, harnessZ]}>{hitchedAnimalsNode}</group> : null}
    </group>
  );
};

import type React from 'react';
import { useMemo } from 'react';
import * as THREE from 'three';
import type { ArchitectureKind, ArchitecturePlacementSpec } from '../../schema/historical';
import type { OutlineLayer } from '../../schema/theme';
import {
  OutlinedCylinder,
  OutlinedRoundedBox,
  OutlinedSphere,
  getDistanceOutlineMaterial,
  getStylizedToonMaterial,
  useLightingMood,
} from '../core/materials';
import type { SurfaceTextureKind } from '../core/textures';

export interface HistoricalArchitectureProps {
  spec: ArchitecturePlacementSpec;
}

const OUTLINE_SCALE: Record<OutlineLayer, number> = {
  hero: 1.0,
  prop: 0.68,
  environment: 0.34,
  none: 0,
};

const archGeoCache = new Map<string, THREE.BufferGeometry>();

function getCachedArchWallGeometry(
  width: number,
  height: number,
  depth: number,
  archWidth: number,
  archHeight: number,
  pointed: boolean
) {
  const key = `arch_${width.toFixed(2)}_${height.toFixed(2)}_${depth.toFixed(2)}_${archWidth.toFixed(2)}_${archHeight.toFixed(2)}_${pointed ? 1 : 0}`;
  let geo = archGeoCache.get(key);
  if (!geo) {
    const hw = width * 0.5;
    const ahw = Math.min(archWidth * 0.5, hw * 0.72);
    const shape = new THREE.Shape();
    shape.moveTo(-hw, 0);
    shape.lineTo(hw, 0);
    shape.lineTo(hw, height);
    shape.lineTo(-hw, height);
    shape.closePath();

    const hole = new THREE.Path();
    hole.moveTo(-ahw, 0);
    const springY = archHeight * 0.58;
    hole.lineTo(-ahw, springY);
    if (pointed) {
      hole.quadraticCurveTo(-ahw * 0.85, archHeight * 0.92, 0, archHeight);
      hole.quadraticCurveTo(ahw * 0.85, archHeight * 0.92, ahw, springY);
    } else {
      hole.absarc(0, springY, ahw, Math.PI, 0, true);
    }
    hole.lineTo(ahw, 0);
    hole.closePath();
    shape.holes.push(hole);

    const extruded = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: false,
      curveSegments: 16,
    });
    extruded.translate(0, 0, -depth * 0.5);
    extruded.computeVertexNormals();
    archGeoCache.set(key, extruded);
    geo = extruded;
  }
  return geo;
}

function getCachedDomeGeometry(radius: number, height: number) {
  const key = `dome_${radius.toFixed(2)}_${height.toFixed(2)}`;
  let geo = archGeoCache.get(key);
  if (!geo) {
    const pts: THREE.Vector2[] = [];
    const segs = 14;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const angle = t * Math.PI * 0.5;
      // Gently bulbous Islamic/classical dome profile
      const bulge = 1 + Math.sin(t * Math.PI) * 0.1;
      pts.push(
        new THREE.Vector2(
          Math.max(0.01, Math.cos(angle) * radius * bulge),
          Math.sin(angle) * height
        )
      );
    }
    const lathe = new THREE.LatheGeometry(pts, 20);
    lathe.computeVertexNormals();
    archGeoCache.set(key, lathe);
    geo = lathe;
  }
  return geo;
}

function getCachedPitchedRoofGeometry(width: number, height: number, depth: number) {
  const key = `roof_${width.toFixed(2)}_${height.toFixed(2)}_${depth.toFixed(2)}`;
  let geo = archGeoCache.get(key);
  if (!geo) {
    const hw = width * 0.5;
    const shape = new THREE.Shape();
    shape.moveTo(-hw, 0);
    shape.lineTo(hw, 0);
    shape.lineTo(0, height);
    shape.closePath();
    const extruded = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: false,
    });
    extruded.translate(0, 0, -depth * 0.5);
    extruded.computeVertexNormals();
    archGeoCache.set(key, extruded);
    geo = extruded;
  }
  return geo;
}

const ArchToonMesh: React.FC<{
  geometry: THREE.BufferGeometry;
  color: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  surfaceTexture?: SurfaceTextureKind;
  outlineLayer?: OutlineLayer;
  outlineThickness?: number;
}> = ({
  geometry,
  color,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  surfaceTexture = 'stone',
  outlineLayer = 'environment',
  outlineThickness = 0.018,
}) => {
  const mood = useLightingMood();
  const mat = useMemo(
    () =>
      getStylizedToonMaterial({
        color,
        surfaceTexture,
        mood,
        outlineLayer,
      }),
    [color, surfaceTexture, mood, outlineLayer]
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

const WindowPane: React.FC<{
  position: [number, number, number];
  width: number;
  height: number;
  warm: boolean;
  frameColor: string;
}> = ({ position, width, height, warm, frameColor }) => (
  <group position={position}>
    <OutlinedRoundedBox
      args={[width + 0.14, height + 0.14, 0.08]}
      radius={0.015}
      color={frameColor}
      surfaceTexture="wood"
      outlineLayer="none"
    />
    <OutlinedRoundedBox
      args={[width, height, 0.1]}
      radius={0.01}
      color={warm ? '#FFD07A' : '#1E2530'}
      emissive={warm ? '#FF9F3C' : '#000000'}
      emissiveIntensity={warm ? 1.15 : 0}
      position={[0, 0, 0.02]}
      outlineLayer="none"
    />
  </group>
);

const AdobeHouse: React.FC<{ spec: ArchitecturePlacementSpec }> = ({ spec }) => {
  const w = spec.width ?? 4.2;
  const h = spec.height ?? 3.1;
  const d = spec.depth ?? 3.6;
  const primary = spec.primaryColor ?? '#C79F73';
  const secondary = spec.secondaryColor ?? '#6D4B30';
  const roof = spec.roofColor ?? '#B58B5E';
  const warm = Boolean(spec.warmWindows);
  const vigas = [-w * 0.36, -w * 0.12, w * 0.12, w * 0.36];

  return (
    <group>
      {/* Main mudbrick volume */}
      <OutlinedRoundedBox
        args={[w, h, d]}
        radius={0.08}
        color={primary}
        position={[0, h * 0.5, 0]}
        surfaceTexture="stone"
        outlineLayer="environment"
      />
      {/* Corner battered buttresses */}
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <OutlinedRoundedBox
            key={`${sx}_${sz}`}
            args={[0.48, h * 0.72, 0.48]}
            radius={0.09}
            color={primary}
            position={[sx * (w * 0.48), h * 0.36, sz * (d * 0.48)]}
            surfaceTexture="stone"
            outlineLayer="environment"
          />
        ))
      )}
      {/* Parapet roof lip */}
      <OutlinedRoundedBox
        args={[w + 0.16, 0.38, d + 0.16]}
        radius={0.05}
        color={roof}
        position={[0, h + 0.12, 0]}
        surfaceTexture="stone"
        outlineLayer="environment"
      />
      {/* Recessed dark flat rooftop */}
      <OutlinedRoundedBox
        args={[w - 0.32, 0.16, d - 0.32]}
        radius={0.02}
        color="#8F6D4B"
        position={[0, h + 0.16, 0]}
        surfaceTexture="stone"
        outlineLayer="none"
      />
      {/* Protruding timber vigas ceiling beams */}
      {vigas.map((vx) => (
        <OutlinedCylinder
          key={vx}
          args={[0.065, 0.065, d + 0.56, 8]}
          color={secondary}
          position={[vx, h - 0.24, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          surfaceTexture="wood"
          outlineLayer="none"
        />
      ))}
      {/* Recessed wooden doorway & step */}
      <OutlinedRoundedBox
        args={[1.08, 1.85, 0.14]}
        radius={0.03}
        color={secondary}
        position={[-0.4, 0.92, d * 0.5]}
        surfaceTexture="wood"
        outlineLayer="prop"
      />
      <OutlinedRoundedBox
        args={[1.3, 0.18, 0.42]}
        radius={0.02}
        color="#9B7A56"
        position={[-0.4, 0.09, d * 0.5 + 0.18]}
        surfaceTexture="stone"
        outlineLayer="none"
      />
      {/* Shuttered windows */}
      <WindowPane
        position={[w * 0.22, h * 0.58, d * 0.5]}
        width={0.62}
        height={0.66}
        warm={warm}
        frameColor={secondary}
      />
      <WindowPane
        position={[-w * 0.24, h * 0.72, d * 0.5]}
        width={0.44}
        height={0.42}
        warm={warm}
        frameColor={secondary}
      />
      {/* Leaning side wooden ladder */}
      <group position={[w * 0.5 + 0.36, 0, 0.2]} rotation={[0, 0, 0.2]}>
        {[-0.22, 0.22].map((rz) => (
          <OutlinedCylinder
            key={rz}
            args={[0.035, 0.035, h + 0.65, 6]}
            color={secondary}
            position={[0, (h + 0.65) * 0.5, rz]}
            surfaceTexture="wood"
            outlineLayer="prop"
          />
        ))}
        {[0.5, 1.0, 1.5, 2.0, 2.5, 3.0].map((ry) => (
          <OutlinedCylinder
            key={ry}
            args={[0.024, 0.024, 0.48, 6]}
            color={secondary}
            position={[0, ry, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            surfaceTexture="wood"
            outlineLayer="none"
          />
        ))}
      </group>
    </group>
  );
};

const StoneHouse: React.FC<{ spec: ArchitecturePlacementSpec }> = ({ spec }) => {
  const w = spec.width ?? 4.6;
  const h = spec.height ?? 3.4;
  const d = spec.depth ?? 3.8;
  const primary = spec.primaryColor ?? '#A69E92';
  const secondary = spec.secondaryColor ?? '#5D4029';
  const roof = spec.roofColor ?? '#9B4F37';
  const warm = Boolean(spec.warmWindows);
  const roofGeo = useMemo(() => getCachedPitchedRoofGeometry(w + 0.55, 1.65, d + 0.45), [w, d]);

  return (
    <group>
      {/* Stone masonry main walls */}
      <OutlinedRoundedBox
        args={[w, h, d]}
        radius={0.05}
        color={primary}
        position={[0, h * 0.5, 0]}
        surfaceTexture="stone"
        outlineLayer="environment"
      />
      {/* Corner quoins */}
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) =>
          [0.45, 1.25, 2.05, 2.85].map((qy, idx) => (
            <OutlinedRoundedBox
              key={`${sx}_${sz}_${idx}`}
              args={[0.42, 0.36, 0.42]}
              radius={0.02}
              color="#867E73"
              position={[sx * (w * 0.48), qy, sz * (d * 0.48)]}
              surfaceTexture="stone"
              outlineLayer="none"
            />
          ))
        )
      )}
      {/* Pitched terracotta/slate roof */}
      <ArchToonMesh
        geometry={roofGeo}
        color={roof}
        position={[0, h - 0.04, 0]}
        surfaceTexture="stone"
        outlineLayer="environment"
      />
      {/* Ridge beam */}
      <OutlinedRoundedBox
        args={[0.24, 0.16, d + 0.52]}
        radius={0.03}
        color="#6E3929"
        position={[0, h + 1.6, 0]}
        surfaceTexture="stone"
        outlineLayer="none"
      />
      {/* Stone chimney */}
      <OutlinedRoundedBox
        args={[0.58, 1.35, 0.58]}
        radius={0.03}
        color="#877F74"
        position={[w * 0.28, h + 1.32, -d * 0.24]}
        surfaceTexture="stone"
        outlineLayer="environment"
      />
      {/* Heavy recessed door */}
      <OutlinedRoundedBox
        args={[1.18, 1.98, 0.16]}
        radius={0.03}
        color={secondary}
        position={[0, 0.99, d * 0.5]}
        surfaceTexture="wood"
        outlineLayer="prop"
      />
      <WindowPane
        position={[-w * 0.3, h * 0.58, d * 0.5]}
        width={0.72}
        height={0.82}
        warm={warm}
        frameColor={secondary}
      />
      <WindowPane
        position={[w * 0.3, h * 0.58, d * 0.5]}
        width={0.72}
        height={0.82}
        warm={warm}
        frameColor={secondary}
      />
    </group>
  );
};

const TimberHouse: React.FC<{ spec: ArchitecturePlacementSpec }> = ({ spec }) => {
  const w = spec.width ?? 4.4;
  const h = spec.height ?? 4.2;
  const d = spec.depth ?? 3.8;
  const primary = spec.primaryColor ?? '#E2D7C5';
  const secondary = spec.secondaryColor ?? '#4E3422';
  const roof = spec.roofColor ?? '#5A4436';
  const warm = Boolean(spec.warmWindows);
  const roofGeo = useMemo(() => getCachedPitchedRoofGeometry(w + 0.95, 1.8, d + 0.9), [w, d]);
  const lowerH = h * 0.48;
  const upperH = h * 0.52;

  return (
    <group>
      {/* Stone ground floor */}
      <OutlinedRoundedBox
        args={[w, lowerH, d]}
        radius={0.04}
        color="#9B9285"
        position={[0, lowerH * 0.5, 0]}
        surfaceTexture="stone"
        outlineLayer="environment"
      />
      {/* Overhanging jetty upper story */}
      <OutlinedRoundedBox
        args={[w + 0.45, upperH, d + 0.45]}
        radius={0.04}
        color={primary}
        position={[0, lowerH + upperH * 0.5, 0]}
        surfaceTexture="stone"
        outlineLayer="environment"
      />
      {/* Vertical & horizontal timber framing */}
      {[-1, 0, 1].map((px) => (
        <OutlinedRoundedBox
          key={px}
          args={[0.16, upperH + 0.04, 0.12]}
          radius={0.015}
          color={secondary}
          position={[px * (w * 0.45 + 0.16), lowerH + upperH * 0.5, d * 0.5 + 0.22]}
          surfaceTexture="wood"
          outlineLayer="none"
        />
      ))}
      <OutlinedRoundedBox
        args={[w + 0.52, 0.18, d + 0.52]}
        radius={0.02}
        color={secondary}
        position={[0, lowerH + 0.06, 0]}
        surfaceTexture="wood"
        outlineLayer="none"
      />
      {/* Diagonal cross-bracing */}
      {[-1, 1].map((side) => (
        <OutlinedRoundedBox
          key={side}
          args={[0.11, upperH * 0.98, 0.1]}
          radius={0.01}
          color={secondary}
          position={[side * (w * 0.28), lowerH + upperH * 0.5, d * 0.5 + 0.23]}
          rotation={[0, 0, side * 0.52]}
          surfaceTexture="wood"
          outlineLayer="none"
        />
      ))}
      {/* Shingled pitched roof */}
      <ArchToonMesh
        geometry={roofGeo}
        color={roof}
        position={[0, h - 0.04, 0]}
        surfaceTexture="wood"
        outlineLayer="environment"
      />
      {/* Door & windows */}
      <OutlinedRoundedBox
        args={[1.06, 1.72, 0.14]}
        radius={0.03}
        color={secondary}
        position={[-0.45, 0.86, d * 0.5]}
        surfaceTexture="wood"
        outlineLayer="prop"
      />
      <WindowPane
        position={[-w * 0.25, lowerH + upperH * 0.52, d * 0.5 + 0.22]}
        width={0.72}
        height={0.76}
        warm={warm}
        frameColor={secondary}
      />
      <WindowPane
        position={[w * 0.25, lowerH + upperH * 0.52, d * 0.5 + 0.22]}
        width={0.72}
        height={0.76}
        warm={warm}
        frameColor={secondary}
      />
    </group>
  );
};

const PalaceArch: React.FC<{ spec: ArchitecturePlacementSpec }> = ({ spec }) => {
  const w = spec.width ?? 6.4;
  const h = spec.height ?? 5.6;
  const d = spec.depth ?? 1.9;
  const primary = spec.primaryColor ?? '#D8C39E';
  const secondary = spec.secondaryColor ?? '#2E5B73';
  const roof = spec.roofColor ?? '#C69F52';
  const archGeo = useMemo(
    () => getCachedArchWallGeometry(w, h, d, w * 0.44, h * 0.72, true),
    [w, h, d]
  );

  return (
    <group>
      <ArchToonMesh
        geometry={archGeo}
        color={primary}
        position={[0, 0, 0]}
        surfaceTexture="stone"
        outlineLayer="environment"
      />
      {/* Flanking pilasters */}
      {[-1, 1].map((sx) => (
        <group key={sx} position={[sx * (w * 0.43), 0, 0]}>
          <OutlinedRoundedBox
            args={[0.72, h + 0.22, d + 0.28]}
            radius={0.04}
            color={primary}
            position={[0, (h + 0.22) * 0.5, 0]}
            surfaceTexture="stone"
            outlineLayer="environment"
          />
          <OutlinedRoundedBox
            args={[0.88, 0.26, d + 0.44]}
            radius={0.03}
            color={roof}
            position={[0, h + 0.26, 0]}
            surfaceTexture="stone"
            outlineLayer="none"
          />
        </group>
      ))}
      {/* Ornamental geometric frieze band */}
      <OutlinedRoundedBox
        args={[w + 0.22, 0.52, d + 0.14]}
        radius={0.03}
        color={secondary}
        position={[0, h - 0.55, 0]}
        surfaceTexture="stone"
        outlineLayer="none"
      />
      {/* Stepped crenellation crest */}
      {[-2.2, -1.1, 0, 1.1, 2.2].map((cx) => (
        <OutlinedRoundedBox
          key={cx}
          args={[0.56, 0.42, d * 0.45]}
          radius={0.04}
          color={roof}
          position={[cx * (w / 6.4), h + 0.21, 0]}
          surfaceTexture="stone"
          outlineLayer="none"
        />
      ))}
    </group>
  );
};

const DomePavilion: React.FC<{ spec: ArchitecturePlacementSpec }> = ({ spec }) => {
  const radius = (spec.width ?? 4.8) * 0.5;
  const colH = spec.height ?? 3.1;
  const primary = spec.primaryColor ?? '#E6DAC2';
  const secondary = spec.secondaryColor ?? '#3E6F88';
  const accent = spec.roofColor ?? '#C7A049';
  const domeGeo = useMemo(() => getCachedDomeGeometry(radius * 0.88, radius * 0.82), [radius]);
  const cols = [0, 1, 2, 3, 4, 5, 6, 7];

  return (
    <group>
      {/* Stepped plinth */}
      <OutlinedCylinder
        args={[radius * 1.16, radius * 1.24, 0.34, 8]}
        color="#B7A994"
        position={[0, 0.17, 0]}
        surfaceTexture="stone"
        outlineLayer="environment"
      />
      <OutlinedCylinder
        args={[radius * 1.04, radius * 1.08, 0.24, 8]}
        color={primary}
        position={[0, 0.46, 0]}
        surfaceTexture="stone"
        outlineLayer="environment"
      />
      {/* 8 supporting columns */}
      {cols.map((i) => {
        const a = (i / cols.length) * Math.PI * 2;
        const cx = Math.cos(a) * radius * 0.82;
        const cz = Math.sin(a) * radius * 0.82;
        return (
          <group key={i} position={[cx, 0.58, cz]}>
            <OutlinedCylinder
              args={[0.2, 0.22, colH, 10]}
              color={primary}
              position={[0, colH * 0.5, 0]}
              surfaceTexture="stone"
              outlineLayer="environment"
            />
            <OutlinedCylinder
              args={[0.29, 0.22, 0.24, 10]}
              color={accent}
              position={[0, colH + 0.08, 0]}
              surfaceTexture="stone"
              outlineLayer="none"
            />
          </group>
        );
      })}
      {/* Drum cornice */}
      <OutlinedCylinder
        args={[radius * 0.96, radius * 0.96, 0.62, 16]}
        color={primary}
        position={[0, 0.58 + colH + 0.38, 0]}
        surfaceTexture="stone"
        outlineLayer="environment"
      />
      <OutlinedCylinder
        args={[radius * 0.99, radius * 0.99, 0.18, 16]}
        color={accent}
        position={[0, 0.58 + colH + 0.62, 0]}
        surfaceTexture="stone"
        outlineLayer="none"
      />
      {/* Ribbed stylized dome */}
      <ArchToonMesh
        geometry={domeGeo}
        color={secondary}
        position={[0, 0.58 + colH + 0.66, 0]}
        surfaceTexture="stone"
        outlineLayer="environment"
      />
      {/* Finial spire */}
      <OutlinedCylinder
        args={[0.04, 0.09, 0.72, 8]}
        color={accent}
        position={[0, 0.58 + colH + 0.66 + radius * 0.82 + 0.34, 0]}
        surfaceTexture="metal"
        outlineLayer="prop"
      />
      <OutlinedSphere
        args={[0.14, 10, 8]}
        color={accent}
        position={[0, 0.58 + colH + 0.66 + radius * 0.82 + 0.28, 0]}
        surfaceTexture="metal"
        outlineLayer="none"
      />
    </group>
  );
};

const FortificationWall: React.FC<{ spec: ArchitecturePlacementSpec }> = ({ spec }) => {
  const segCount = Math.max(1, Math.round(spec.segments ?? 3));
  const segW = spec.width ?? 3.6;
  const h = spec.height ?? 3.8;
  const d = spec.depth ?? 1.45;
  const primary = spec.primaryColor ?? '#9E9486';
  const secondary = spec.secondaryColor ?? '#7A7165';
  const totalW = segCount * segW;
  const segIndices = Array.from({ length: segCount }, (_, i) => i);

  return (
    <group>
      {segIndices.map((idx) => {
        const x = -totalW * 0.5 + segW * (idx + 0.5);
        return (
          <group key={idx} position={[x, 0, 0]}>
            {/* Battered plinth */}
            <OutlinedRoundedBox
              args={[segW, 0.85, d + 0.28]}
              radius={0.04}
              color={secondary}
              position={[0, 0.425, 0]}
              surfaceTexture="stone"
              outlineLayer="environment"
            />
            {/* Curtain wall */}
            <OutlinedRoundedBox
              args={[segW, h, d]}
              radius={0.04}
              color={primary}
              position={[0, h * 0.5, 0]}
              surfaceTexture="stone"
              outlineLayer="environment"
            />
            {/* Stringcourse ledge */}
            <OutlinedRoundedBox
              args={[segW + 0.04, 0.18, d + 0.18]}
              radius={0.02}
              color={secondary}
              position={[0, h - 0.12, 0]}
              surfaceTexture="stone"
              outlineLayer="none"
            />
            {/* Crenellated merlons */}
            {[-segW * 0.32, 0, segW * 0.32].map((mx) => (
              <OutlinedRoundedBox
                key={mx}
                args={[segW * 0.2, 0.68, d * 0.34]}
                radius={0.03}
                color={primary}
                position={[mx, h + 0.34, d * 0.32]}
                surfaceTexture="stone"
                outlineLayer="environment"
              />
            ))}
          </group>
        );
      })}
    </group>
  );
};

const WatchTower: React.FC<{ spec: ArchitecturePlacementSpec }> = ({ spec }) => {
  const w = spec.width ?? 3.1;
  const h = spec.height ?? 6.8;
  const primary = spec.primaryColor ?? '#9A9082';
  const secondary = spec.secondaryColor ?? '#A23E32';
  const roof = spec.roofColor ?? '#5E432C';
  const warm = Boolean(spec.warmWindows);

  return (
    <group>
      {/* Tapered stone tower body */}
      <OutlinedCylinder
        args={[w * 0.46, w * 0.56, h, 8]}
        color={primary}
        position={[0, h * 0.5, 0]}
        surfaceTexture="stone"
        outlineLayer="environment"
      />
      {/* Machicolation parapet */}
      <OutlinedCylinder
        args={[w * 0.58, w * 0.48, 0.72, 8]}
        color="#7C7366"
        position={[0, h + 0.26, 0]}
        surfaceTexture="stone"
        outlineLayer="environment"
      />
      {/* Merlon crown */}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const a = (i / 8) * Math.PI * 2;
        return (
          <OutlinedRoundedBox
            key={i}
            args={[0.42, 0.58, 0.28]}
            radius={0.025}
            color={primary}
            position={[Math.cos(a) * (w * 0.5), h + 0.85, Math.sin(a) * (w * 0.5)]}
            rotation={[0, -a + Math.PI / 2, 0]}
            surfaceTexture="stone"
            outlineLayer="none"
          />
        );
      })}
      {/* Recessed base doorway */}
      <OutlinedRoundedBox
        args={[0.92, 1.56, 0.14]}
        radius={0.03}
        color={roof}
        position={[0, 0.78, w * 0.5]}
        surfaceTexture="wood"
        outlineLayer="prop"
      />
      {/* Vertical arrow-slit windows */}
      <WindowPane
        position={[0, h * 0.54, w * 0.44]}
        width={0.22}
        height={0.78}
        warm={warm}
        frameColor="#4F4941"
      />
      <WindowPane
        position={[0, h * 0.78, w * 0.42]}
        width={0.22}
        height={0.68}
        warm={warm}
        frameColor="#4F4941"
      />
      {/* Timber banner pole & cloth flag */}
      <OutlinedCylinder
        args={[0.04, 0.055, 2.3, 6]}
        color={roof}
        position={[w * 0.24, h + 1.65, 0]}
        surfaceTexture="wood"
        outlineLayer="prop"
      />
      <OutlinedRoundedBox
        args={[1.18, 0.62, 0.05]}
        radius={0.015}
        color={secondary}
        position={[w * 0.24 + 0.6, h + 2.36, 0]}
        surfaceTexture="fabric"
        outlineLayer="prop"
      />
    </group>
  );
};

const StoneBridge: React.FC<{ spec: ArchitecturePlacementSpec }> = ({ spec }) => {
  const w = spec.width ?? 7.8;
  const h = spec.height ?? 2.8;
  const d = spec.depth ?? 3.1;
  const primary = spec.primaryColor ?? '#A69C8E';
  const secondary = spec.secondaryColor ?? '#7E7568';
  const bridgeGeo = useMemo(
    () => getCachedArchWallGeometry(w, h, d, w * 0.52, h * 0.76, false),
    [w, h, d]
  );

  return (
    <group>
      <ArchToonMesh
        geometry={bridgeGeo}
        color={primary}
        position={[0, 0, 0]}
        surfaceTexture="stone"
        outlineLayer="environment"
      />
      {/* Approach ramps */}
      {[-1, 1].map((sx) => (
        <OutlinedRoundedBox
          key={sx}
          args={[2.2, 0.78, d]}
          radius={0.04}
          color={primary}
          position={[sx * (w * 0.5 + 0.72), 0.32, 0]}
          rotation={[0, 0, sx * -0.26]}
          surfaceTexture="stone"
          outlineLayer="environment"
        />
      ))}
      {/* Low side parapets & coping stones */}
      {[-1, 1].map((sz) => (
        <OutlinedRoundedBox
          key={sz}
          args={[w + 0.12, 0.62, 0.34]}
          radius={0.03}
          color={secondary}
          position={[0, h + 0.31, sz * (d * 0.5 - 0.17)]}
          surfaceTexture="stone"
          outlineLayer="environment"
        />
      ))}
    </group>
  );
};

const CobbleRoad: React.FC<{ spec: ArchitecturePlacementSpec }> = ({ spec }) => {
  const segCount = Math.max(1, Math.round(spec.segments ?? 4));
  const segLen = spec.depth ?? 2.8;
  const w = spec.width ?? 3.8;
  const primary = spec.primaryColor ?? '#8F897F';
  const secondary = spec.secondaryColor ?? '#6E6961';
  const totalLen = segCount * segLen;
  const indices = Array.from({ length: segCount }, (_, i) => i);

  return (
    <group>
      {indices.map((i) => {
        const z = -totalLen * 0.5 + segLen * (i + 0.5);
        return (
          <group key={i} position={[0, 0, z]}>
            <OutlinedRoundedBox
              args={[w, 0.12, segLen]}
              radius={0.025}
              color={primary}
              position={[0, 0.06, 0]}
              surfaceTexture="stone"
              outlineLayer="environment"
              outlineThickness={0.01}
            />
            {[-1, 1].map((sx) => (
              <OutlinedRoundedBox
                key={sx}
                args={[0.28, 0.22, segLen]}
                radius={0.03}
                color={secondary}
                position={[sx * (w * 0.5 + 0.12), 0.11, 0]}
                surfaceTexture="stone"
                outlineLayer="none"
              />
            ))}
          </group>
        );
      })}
    </group>
  );
};

const MarketStall: React.FC<{ spec: ArchitecturePlacementSpec }> = ({ spec }) => {
  const w = spec.width ?? 3.2;
  const h = spec.height ?? 2.65;
  const d = spec.depth ?? 2.1;
  const primary = spec.primaryColor ?? '#6E492C';
  const awning = spec.awningColor ?? '#B44B3A';
  const stripeAlt = spec.secondaryColor ?? '#EFE6D2';
  const stripes = [-0.4, -0.2, 0, 0.2, 0.4];

  return (
    <group>
      {/* 4 corner timber posts */}
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <OutlinedCylinder
            key={`${sx}_${sz}`}
            args={[0.065, 0.075, sz > 0 ? h * 0.88 : h, 8]}
            color={primary}
            position={[sx * (w * 0.46), (sz > 0 ? h * 0.88 : h) * 0.5, sz * (d * 0.44)]}
            surfaceTexture="wood"
            outlineLayer="prop"
          />
        ))
      )}
      {/* Sloped striped cloth awning */}
      <group position={[0, h * 0.94, 0.04]} rotation={[0.18, 0, 0]}>
        {stripes.map((f, idx) => (
          <OutlinedRoundedBox
            key={idx}
            args={[(w + 0.36) / stripes.length, 0.08, d + 0.56]}
            radius={0.02}
            color={idx % 2 === 0 ? awning : stripeAlt}
            position={[f * (w + 0.36), 0, 0]}
            surfaceTexture="fabric"
            outlineLayer="prop"
          />
        ))}
        {/* Front awning valance */}
        <OutlinedRoundedBox
          args={[w + 0.36, 0.26, 0.06]}
          radius={0.015}
          color={awning}
          position={[0, -0.14, d * 0.5 + 0.26]}
          surfaceTexture="fabric"
          outlineLayer="none"
        />
      </group>
      {/* Display counter & cloth drape */}
      <OutlinedRoundedBox
        args={[w - 0.16, 0.92, 0.78]}
        radius={0.03}
        color={primary}
        position={[0, 0.46, d * 0.18]}
        surfaceTexture="wood"
        outlineLayer="prop"
      />
      <OutlinedRoundedBox
        args={[w - 0.28, 0.06, 0.84]}
        radius={0.02}
        color={stripeAlt}
        position={[0, 0.94, d * 0.18]}
        surfaceTexture="fabric"
        outlineLayer="none"
      />
      {/* Stacked bolts of cloth & spice baskets */}
      <OutlinedCylinder
        args={[0.2, 0.15, 0.26, 10]}
        color="#B89056"
        position={[-0.82, 1.09, d * 0.18]}
        surfaceTexture="wood"
        outlineLayer="prop"
      />
      <OutlinedCylinder
        args={[0.16, 0.16, 0.62, 10]}
        color="#3D6B84"
        position={[0.45, 1.12, d * 0.18]}
        rotation={[0, 0.25, Math.PI / 2]}
        surfaceTexture="fabric"
        outlineLayer="prop"
      />
      <OutlinedCylinder
        args={[0.15, 0.15, 0.56, 10]}
        color="#B37A32"
        position={[0.52, 1.12, d * 0.32]}
        rotation={[0, -0.2, Math.PI / 2]}
        surfaceTexture="fabric"
        outlineLayer="prop"
      />
    </group>
  );
};

const RENDERERS: Record<ArchitectureKind, React.FC<{ spec: ArchitecturePlacementSpec }>> = {
  'adobe-house': AdobeHouse,
  'stone-house': StoneHouse,
  'timber-house': TimberHouse,
  'palace-arch': PalaceArch,
  'dome-pavilion': DomePavilion,
  'fortification-wall': FortificationWall,
  'watch-tower': WatchTower,
  'stone-bridge': StoneBridge,
  'cobble-road': CobbleRoad,
  'market-stall': MarketStall,
};

/**
 * Modular period-authentic historical architecture builder (v4.0).
 * Supports all 10 building & infrastructure kinds with clean environment outline hierarchy.
 */
export const HistoricalArchitecture: React.FC<HistoricalArchitectureProps> = ({ spec }) => {
  const Component = RENDERERS[spec.kind] ?? AdobeHouse;
  return (
    <group
      position={spec.position}
      rotation={[0, spec.rotationY ?? 0, 0]}
      scale={spec.scale ?? 1}
    >
      <Component spec={spec} />
    </group>
  );
};

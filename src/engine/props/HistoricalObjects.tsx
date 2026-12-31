import type React from 'react';
import { useMemo } from 'react';
import * as THREE from 'three';
import type { HistoricalPropKind, HistoricalPropSpec } from '../../schema/historical';
import type { OutlineLayer } from '../../schema/theme';
import {
  ContactShadowDisc,
  OutlinedCapsule,
  OutlinedCylinder,
  OutlinedRoundedBox,
  OutlinedSphere,
  getDistanceOutlineMaterial,
  getStylizedToonMaterial,
  useLightingMood,
} from '../core/materials';
import type { SurfaceTextureKind } from '../core/textures';

export interface HistoricalObjectProps {
  spec: HistoricalPropSpec;
  timeSec?: number;
}

const OUTLINE_SCALE: Record<OutlineLayer, number> = {
  hero: 1.0,
  prop: 0.68,
  environment: 0.34,
  none: 0,
};

const propGeoCache = new Map<string, THREE.BufferGeometry>();

function getCachedAmphoraGeometry() {
  const key = 'amphora_v1';
  let geo = propGeoCache.get(key);
  if (!geo) {
    const pts = [
      new THREE.Vector2(0.03, 0.0),
      new THREE.Vector2(0.08, 0.06),
      new THREE.Vector2(0.19, 0.24),
      new THREE.Vector2(0.22, 0.44),
      new THREE.Vector2(0.16, 0.58),
      new THREE.Vector2(0.08, 0.68),
      new THREE.Vector2(0.095, 0.8),
      new THREE.Vector2(0.125, 0.84),
    ];
    const lathe = new THREE.LatheGeometry(pts, 14);
    lathe.computeVertexNormals();
    propGeoCache.set(key, lathe);
    geo = lathe;
  }
  return geo;
}

function getCachedBarrelGeometry() {
  const key = 'barrel_v1';
  let geo = propGeoCache.get(key);
  if (!geo) {
    const pts = [
      new THREE.Vector2(0.28, 0.0),
      new THREE.Vector2(0.32, 0.16),
      new THREE.Vector2(0.35, 0.42),
      new THREE.Vector2(0.32, 0.68),
      new THREE.Vector2(0.28, 0.84),
    ];
    const lathe = new THREE.LatheGeometry(pts, 16);
    lathe.computeVertexNormals();
    propGeoCache.set(key, lathe);
    geo = lathe;
  }
  return geo;
}

function getCachedRingGeometry(radius: number, tube: number) {
  const key = `ring_${radius.toFixed(3)}_${tube.toFixed(3)}`;
  let geo = propGeoCache.get(key);
  if (!geo) {
    geo = new THREE.TorusGeometry(radius, tube, 8, 22);
    propGeoCache.set(key, geo);
  }
  return geo;
}

const PropToonMesh: React.FC<{
  geometry: THREE.BufferGeometry;
  color: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number] | number;
  surfaceTexture?: SurfaceTextureKind;
  outlineLayer?: OutlineLayer;
  outlineThickness?: number;
}> = ({
  geometry,
  color,
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  surfaceTexture = 'none',
  outlineLayer = 'prop',
  outlineThickness = 0.013,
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
  const s: [number, number, number] = typeof scale === 'number' ? [scale, scale, scale] : scale;

  return (
    <group position={position} rotation={rotation} scale={s}>
      <mesh geometry={geometry} material={mat} castShadow receiveShadow />
      {outlineMat ? <mesh geometry={geometry} material={outlineMat} /> : null}
    </group>
  );
};

const WoodenTable: React.FC<{ primary: string; secondary: string }> = ({ primary, secondary }) => (
  <group>
    <ContactShadowDisc position={[0, 0.015, 0]} radiusX={0.95} radiusZ={0.62} opacity={0.48} />
    <OutlinedRoundedBox
      args={[1.65, 0.09, 0.92]}
      radius={0.025}
      color={primary}
      position={[0, 0.78, 0]}
      surfaceTexture="wood"
      outlineLayer="prop"
    />
    <OutlinedRoundedBox
      args={[1.45, 0.1, 0.74]}
      radius={0.02}
      color={secondary}
      position={[0, 0.7, 0]}
      surfaceTexture="wood"
      outlineLayer="none"
    />
    {[-0.68, 0.68].map((lx) =>
      [-0.34, 0.34].map((lz) => (
        <OutlinedCylinder
          key={`${lx}_${lz}`}
          args={[0.045, 0.036, 0.76, 8]}
          color={secondary}
          position={[lx, 0.38, lz]}
          surfaceTexture="wood"
          outlineLayer="prop"
        />
      ))
    )}
    <OutlinedRoundedBox
      args={[1.38, 0.055, 0.055]}
      radius={0.01}
      color={secondary}
      position={[0, 0.2, 0]}
      surfaceTexture="wood"
      outlineLayer="none"
    />
  </group>
);

const WoodenChair: React.FC<{ primary: string; secondary: string }> = ({ primary, secondary }) => (
  <group>
    <ContactShadowDisc position={[0, 0.015, 0]} radiusX={0.34} radiusZ={0.34} opacity={0.44} />
    <OutlinedRoundedBox
      args={[0.48, 0.06, 0.46]}
      radius={0.02}
      color={primary}
      position={[0, 0.46, 0]}
      surfaceTexture="wood"
      outlineLayer="prop"
    />
    {[-0.19, 0.19].map((lx) =>
      [-0.18, 0.18].map((lz) => (
        <OutlinedCylinder
          key={`${lx}_${lz}`}
          args={[0.028, 0.022, 0.46, 6]}
          color={secondary}
          position={[lx, 0.23, lz]}
          surfaceTexture="wood"
          outlineLayer="prop"
        />
      ))
    )}
    {[-0.19, 0.19].map((lx) => (
      <OutlinedCylinder
        key={lx}
        args={[0.026, 0.028, 0.56, 6]}
        color={secondary}
        position={[lx, 0.72, -0.2]}
        rotation={[-0.1, 0, 0]}
        surfaceTexture="wood"
        outlineLayer="prop"
      />
    ))}
    <OutlinedRoundedBox
      args={[0.42, 0.08, 0.035]}
      radius={0.01}
      color={primary}
      position={[0, 0.74, -0.22]}
      surfaceTexture="wood"
      outlineLayer="prop"
    />
    <OutlinedRoundedBox
      args={[0.42, 0.09, 0.035]}
      radius={0.01}
      color={primary}
      position={[0, 0.92, -0.24]}
      surfaceTexture="wood"
      outlineLayer="prop"
    />
  </group>
);

const WoodenBench: React.FC<{ primary: string; secondary: string }> = ({ primary, secondary }) => (
  <group>
    <ContactShadowDisc position={[0, 0.015, 0]} radiusX={0.85} radiusZ={0.32} opacity={0.44} />
    <OutlinedRoundedBox
      args={[1.55, 0.075, 0.36]}
      radius={0.02}
      color={primary}
      position={[0, 0.46, 0]}
      surfaceTexture="wood"
      outlineLayer="prop"
    />
    {[-0.58, 0.58].map((lx) => (
      <OutlinedRoundedBox
        key={lx}
        args={[0.08, 0.46, 0.32]}
        radius={0.015}
        color={secondary}
        position={[lx, 0.23, 0]}
        surfaceTexture="wood"
        outlineLayer="prop"
      />
    ))}
    <OutlinedRoundedBox
      args={[1.28, 0.06, 0.06]}
      radius={0.01}
      color={secondary}
      position={[0, 0.22, 0]}
      surfaceTexture="wood"
      outlineLayer="none"
    />
  </group>
);

const WovenRug: React.FC<{ primary: string; secondary: string }> = ({ primary, secondary }) => (
  <group>
    <OutlinedRoundedBox
      args={[1.85, 0.022, 2.75]}
      radius={0.008}
      color={primary}
      position={[0, 0.014, 0]}
      surfaceTexture="fabric"
      outlineLayer="prop"
    />
    <OutlinedRoundedBox
      args={[1.52, 0.026, 2.38]}
      radius={0.006}
      color={secondary}
      position={[0, 0.017, 0]}
      surfaceTexture="fabric"
      outlineLayer="none"
    />
    <OutlinedRoundedBox
      args={[1.18, 0.03, 1.98]}
      radius={0.006}
      color={primary}
      position={[0, 0.02, 0]}
      surfaceTexture="fabric"
      outlineLayer="none"
    />
    {/* Central geometric diamond medallion */}
    <OutlinedRoundedBox
      args={[0.62, 0.034, 0.62]}
      radius={0.006}
      color="#E6C98B"
      position={[0, 0.022, 0]}
      rotation={[0, Math.PI / 4, 0]}
      surfaceTexture="fabric"
      outlineLayer="none"
    />
    {/* Fringe ends */}
    {[-1.42, 1.42].map((fz) => (
      <OutlinedRoundedBox
        key={fz}
        args={[1.76, 0.016, 0.14]}
        radius={0.005}
        color="#DFD3BA"
        position={[0, 0.01, fz]}
        surfaceTexture="fabric"
        outlineLayer="none"
      />
    ))}
  </group>
);

const TreasureChest: React.FC<{ primary: string; secondary: string }> = ({
  primary,
  secondary,
}) => (
  <group>
    <ContactShadowDisc position={[0, 0.015, 0]} radiusX={0.56} radiusZ={0.38} opacity={0.52} />
    <OutlinedRoundedBox
      args={[0.92, 0.44, 0.56]}
      radius={0.03}
      color={primary}
      position={[0, 0.22, 0]}
      surfaceTexture="wood"
      outlineLayer="prop"
    />
    {/* Curved barrel lid */}
    <OutlinedCylinder
      args={[0.27, 0.27, 0.9, 12]}
      color={primary}
      position={[0, 0.44, 0]}
      rotation={[0, 0, Math.PI / 2]}
      surfaceTexture="wood"
      outlineLayer="prop"
    />
    {/* Iron banding straps */}
    {[-0.32, 0.32].map((sx) => (
      <OutlinedRoundedBox
        key={sx}
        args={[0.06, 0.56, 0.59]}
        radius={0.015}
        color={secondary}
        position={[sx, 0.28, 0]}
        surfaceTexture="metal"
        outlineLayer="none"
      />
    ))}
    {/* Brass front clasp */}
    <OutlinedRoundedBox
      args={[0.14, 0.16, 0.06]}
      radius={0.015}
      color="#C9A24B"
      position={[0, 0.4, 0.3]}
      surfaceTexture="metal"
      outlineLayer="prop"
    />
  </group>
);

const AmphoraCluster: React.FC<{ primary: string; secondary: string }> = ({
  primary,
  secondary,
}) => {
  const ampGeo = useMemo(() => getCachedAmphoraGeometry(), []);
  const placements: Array<{ pos: [number, number, number]; s: number; rot: [number, number, number]; c: string }> = [
    { pos: [0, 0, 0], s: 1.0, rot: [0, 0.2, 0.04], c: primary },
    { pos: [0.34, 0, 0.18], s: 0.78, rot: [0.05, -0.6, -0.06], c: secondary },
    { pos: [-0.28, 0, 0.24], s: 0.66, rot: [-0.04, 1.1, 0.08], c: primary },
  ];
  return (
    <group>
      <ContactShadowDisc position={[0, 0.015, 0.12]} radiusX={0.58} radiusZ={0.48} opacity={0.5} />
      {placements.map((p, idx) => (
        <group key={idx} position={p.pos} rotation={p.rot} scale={p.s}>
          <PropToonMesh geometry={ampGeo} color={p.c} surfaceTexture="stone" />
          {/* Twin handles */}
          {[-0.14, 0.14].map((hx) => (
            <OutlinedCapsule
              key={hx}
              args={[0.022, 0.18, 4, 6]}
              color={p.c}
              position={[hx, 0.66, 0]}
              rotation={[0, 0, hx > 0 ? -0.35 : 0.35]}
              surfaceTexture="stone"
              outlineLayer="none"
            />
          ))}
        </group>
      ))}
    </group>
  );
};

const WovenBaskets: React.FC<{ primary: string; secondary: string }> = ({
  primary,
  secondary,
}) => (
  <group>
    <ContactShadowDisc position={[0, 0.015, 0.08]} radiusX={0.56} radiusZ={0.46} opacity={0.5} />
    {[
      { p: [0, 0.22, 0] as [number, number, number], r: 0.28, h: 0.44, fill: '#D5A755' },
      { p: [0.42, 0.17, 0.16] as [number, number, number], r: 0.22, h: 0.34, fill: '#9A482F' },
      { p: [-0.36, 0.15, 0.2] as [number, number, number], r: 0.2, h: 0.3, fill: '#7B8A4A' },
    ].map((b, idx) => (
      <group key={idx} position={b.p}>
        <OutlinedCylinder
          args={[b.r, b.r * 0.78, b.h, 12]}
          color={idx % 2 === 0 ? primary : secondary}
          surfaceTexture="fabric"
          outlineLayer="prop"
        />
        <OutlinedSphere
          args={[b.r * 0.85, 10, 8]}
          color={b.fill}
          position={[0, b.h * 0.42, 0]}
          scale={[1, 0.55, 1]}
          outlineLayer="none"
        />
      </group>
    ))}
  </group>
);

const WoodenBarrel: React.FC<{ primary: string; secondary: string }> = ({
  primary,
  secondary,
}) => {
  const barrelGeo = useMemo(() => getCachedBarrelGeometry(), []);
  return (
    <group>
      <ContactShadowDisc position={[0, 0.015, 0]} radiusX={0.42} radiusZ={0.42} opacity={0.5} />
      <PropToonMesh geometry={barrelGeo} color={primary} surfaceTexture="wood" />
      {[0.14, 0.3, 0.56, 0.72].map((hy) => {
        const r = hy > 0.2 && hy < 0.65 ? 0.345 : 0.31;
        return (
          <OutlinedCylinder
            key={hy}
            args={[r, r, 0.055, 16]}
            color={secondary}
            position={[0, hy, 0]}
            surfaceTexture="metal"
            outlineLayer="none"
          />
        );
      })}
    </group>
  );
};

const OilLantern: React.FC<{
  primary: string;
  emissiveIntensity: number;
  timeSec: number;
}> = ({ primary, emissiveIntensity, timeSec }) => {
  const flicker = 0.9 + Math.sin(timeSec * 8.4) * 0.08 + Math.cos(timeSec * 14.2) * 0.04;
  const glow = emissiveIntensity * flicker;
  return (
    <group>
      <ContactShadowDisc position={[0, 0.015, 0]} radiusX={0.22} radiusZ={0.22} opacity={0.45} />
      <OutlinedCylinder
        args={[0.13, 0.16, 0.08, 12]}
        color={primary}
        position={[0, 0.04, 0]}
        surfaceTexture="metal"
        outlineLayer="prop"
      />
      {/* Glowing glass inner core */}
      <OutlinedRoundedBox
        args={[0.16, 0.24, 0.16]}
        radius={0.05}
        color="#FFE29B"
        emissive="#FFA43E"
        emissiveIntensity={glow}
        position={[0, 0.2, 0]}
        outlineLayer="none"
      />
      {/* Protective brass cage bars */}
      {[-0.1, 0.1].map((bx) =>
        [-0.1, 0.1].map((bz) => (
          <OutlinedCylinder
            key={`${bx}_${bz}`}
            args={[0.012, 0.012, 0.28, 6]}
            color={primary}
            position={[bx, 0.2, bz]}
            surfaceTexture="metal"
            outlineLayer="none"
          />
        ))
      )}
      <OutlinedCylinder
        args={[0.05, 0.16, 0.14, 10]}
        color={primary}
        position={[0, 0.39, 0]}
        surfaceTexture="metal"
        outlineLayer="prop"
      />
      <pointLight
        position={[0, 0.24, 0]}
        color="#FFB257"
        intensity={glow * 2.8}
        distance={5.5}
        decay={2}
      />
    </group>
  );
};

const AstrolabeStand: React.FC<{ primary: string; secondary: string }> = ({
  primary,
  secondary,
}) => {
  const outerRing = useMemo(() => getCachedRingGeometry(0.32, 0.025), []);
  const innerRing = useMemo(() => getCachedRingGeometry(0.24, 0.02), []);
  return (
    <group>
      <ContactShadowDisc position={[0, 0.015, 0]} radiusX={0.34} radiusZ={0.34} opacity={0.48} />
      <OutlinedCylinder
        args={[0.14, 0.26, 0.12, 12]}
        color={primary}
        position={[0, 0.06, 0]}
        surfaceTexture="wood"
        outlineLayer="prop"
      />
      <OutlinedCylinder
        args={[0.05, 0.075, 0.78, 10]}
        color={primary}
        position={[0, 0.5, 0]}
        surfaceTexture="wood"
        outlineLayer="prop"
      />
      <group position={[0, 1.18, 0]} rotation={[0.25, 0.4, 0]}>
        <PropToonMesh geometry={outerRing} color={secondary} surfaceTexture="metal" />
        <PropToonMesh
          geometry={innerRing}
          color={secondary}
          rotation={[0, Math.PI * 0.42, 0.35]}
          surfaceTexture="metal"
        />
        <OutlinedCylinder
          args={[0.016, 0.016, 0.68, 6]}
          color={secondary}
          rotation={[0, 0, Math.PI / 4]}
          surfaceTexture="metal"
          outlineLayer="none"
        />
        <OutlinedSphere
          args={[0.05, 10, 8]}
          color={secondary}
          surfaceTexture="metal"
          outlineLayer="none"
        />
      </group>
    </group>
  );
};

const BookshelfScrolls: React.FC<{ primary: string; secondary: string }> = ({
  primary,
  secondary,
}) => {
  const bookColors = ['#8C2F2B', '#2F4B6C', '#9E7432', '#3B5C41', '#6E3C56', '#7A4C2C'];
  const shelfY = [0.28, 0.78, 1.28, 1.78];
  return (
    <group>
      <ContactShadowDisc position={[0, 0.015, 0]} radiusX={0.78} radiusZ={0.3} opacity={0.5} />
      <OutlinedRoundedBox
        args={[1.38, 2.24, 0.42]}
        radius={0.03}
        color={primary}
        position={[0, 1.12, 0]}
        surfaceTexture="wood"
        outlineLayer="prop"
      />
      {shelfY.map((y, sIdx) => (
        <group key={y} position={[0, y, 0.14]}>
          <OutlinedRoundedBox
            args={[1.24, 0.05, 0.28]}
            radius={0.01}
            color={secondary}
            position={[0, -0.14, 0]}
            surfaceTexture="wood"
            outlineLayer="none"
          />
          {sIdx < 3
            ? [-0.46, -0.3, -0.16, 0.02, 0.18, 0.34, 0.48].map((bx, bIdx) => (
                <OutlinedRoundedBox
                  key={bx}
                  args={[0.1, 0.28 + ((sIdx + bIdx) % 3) * 0.04, 0.22]}
                  radius={0.012}
                  color={bookColors[(sIdx * 3 + bIdx) % bookColors.length]}
                  position={[bx, 0.03, 0]}
                  rotation={[0, 0, bIdx === 6 ? 0.18 : 0]}
                  surfaceTexture="leather"
                  outlineLayer="none"
                />
              ))
            : [-0.36, -0.12, 0.14, 0.36].map((sx, idx) => (
                <OutlinedCylinder
                  key={sx}
                  args={[0.055, 0.055, 0.3, 10]}
                  color={idx % 2 === 0 ? '#E5D3AD' : '#D4BF92'}
                  position={[sx, 0.02, 0]}
                  rotation={[Math.PI / 2, 0, idx * 0.08]}
                  surfaceTexture="fabric"
                  outlineLayer="none"
                />
              ))}
        </group>
      ))}
    </group>
  );
};

const MarketCrates: React.FC<{ primary: string; secondary: string }> = ({
  primary,
  secondary,
}) => (
  <group>
    <ContactShadowDisc position={[0, 0.015, 0]} radiusX={0.78} radiusZ={0.58} opacity={0.5} />
    <OutlinedRoundedBox
      args={[0.76, 0.56, 0.62]}
      radius={0.025}
      color={primary}
      position={[-0.24, 0.28, 0]}
      surfaceTexture="wood"
      outlineLayer="prop"
      creaseThresholdDeg={30}
    />
    <OutlinedRoundedBox
      args={[0.56, 0.46, 0.52]}
      radius={0.025}
      color={secondary}
      position={[0.42, 0.23, 0.14]}
      rotation={[0, 0.35, 0]}
      surfaceTexture="wood"
      outlineLayer="prop"
      creaseThresholdDeg={30}
    />
    <OutlinedRoundedBox
      args={[0.48, 0.38, 0.46]}
      radius={0.02}
      color={primary}
      position={[-0.18, 0.74, -0.02]}
      rotation={[0, -0.22, 0]}
      surfaceTexture="wood"
      outlineLayer="prop"
      creaseThresholdDeg={30}
    />
  </group>
);

const AnvilForge: React.FC<{
  primary: string;
  secondary: string;
  emissiveIntensity: number;
  timeSec: number;
}> = ({ primary, secondary, emissiveIntensity, timeSec }) => {
  const pulse = 0.88 + Math.sin(timeSec * 5.2) * 0.12;
  const glow = emissiveIntensity * pulse;
  return (
    <group>
      <ContactShadowDisc position={[0, 0.015, 0]} radiusX={0.78} radiusZ={0.52} opacity={0.54} />
      {/* Oak stump base */}
      <OutlinedCylinder
        args={[0.28, 0.32, 0.52, 12]}
        color={primary}
        position={[-0.25, 0.26, 0]}
        surfaceTexture="wood"
        outlineLayer="prop"
      />
      {/* Iron anvil body & horn */}
      <OutlinedRoundedBox
        args={[0.46, 0.16, 0.26]}
        radius={0.02}
        color={secondary}
        position={[-0.25, 0.6, 0]}
        surfaceTexture="metal"
        outlineLayer="prop"
      />
      <OutlinedRoundedBox
        args={[0.24, 0.18, 0.2]}
        radius={0.02}
        color={secondary}
        position={[-0.25, 0.74, 0]}
        surfaceTexture="metal"
        outlineLayer="prop"
      />
      <OutlinedRoundedBox
        args={[0.62, 0.16, 0.24]}
        radius={0.02}
        color={secondary}
        position={[-0.22, 0.88, 0]}
        surfaceTexture="metal"
        outlineLayer="prop"
      />
      <OutlinedCylinder
        args={[0.02, 0.09, 0.28, 8]}
        color={secondary}
        position={[0.2, 0.88, 0]}
        rotation={[0, 0, -Math.PI / 2]}
        surfaceTexture="metal"
        outlineLayer="prop"
      />
      {/* Side stone forge hearth with glowing coals */}
      <group position={[0.64, 0, -0.08]}>
        <OutlinedRoundedBox
          args={[0.62, 0.44, 0.62]}
          radius={0.03}
          color="#6C665E"
          position={[0, 0.22, 0]}
          surfaceTexture="stone"
          outlineLayer="prop"
        />
        <OutlinedRoundedBox
          args={[0.44, 0.14, 0.44]}
          radius={0.04}
          color="#D9531E"
          emissive="#FF6A1A"
          emissiveIntensity={glow}
          position={[0, 0.46, 0]}
          outlineLayer="none"
        />
        <pointLight
          position={[0, 0.72, 0]}
          color="#FF8336"
          intensity={glow * 3.0}
          distance={6.0}
          decay={2}
        />
      </group>
    </group>
  );
};

const WoodenPlow: React.FC<{ primary: string; secondary: string }> = ({ primary, secondary }) => (
  <group>
    <ContactShadowDisc position={[0, 0.015, 0.1]} radiusX={0.42} radiusZ={1.08} opacity={0.46} />
    {/* Long draft beam */}
    <OutlinedRoundedBox
      args={[0.09, 0.09, 2.05]}
      radius={0.02}
      color={primary}
      position={[0, 0.48, 0.42]}
      rotation={[-0.22, 0, 0]}
      surfaceTexture="wood"
      outlineLayer="prop"
    />
    {/* Sole share beam & iron blade */}
    <OutlinedRoundedBox
      args={[0.12, 0.11, 0.88]}
      radius={0.02}
      color={primary}
      position={[0, 0.12, -0.25]}
      surfaceTexture="wood"
      outlineLayer="prop"
    />
    <OutlinedRoundedBox
      args={[0.14, 0.16, 0.34]}
      radius={0.02}
      color={secondary}
      position={[0, 0.12, 0.24]}
      rotation={[0.25, 0, 0]}
      surfaceTexture="metal"
      outlineLayer="prop"
    />
    {/* Rear twin stilt handles */}
    {[-0.14, 0.14].map((sx) => (
      <OutlinedCylinder
        key={sx}
        args={[0.03, 0.036, 0.96, 6]}
        color={primary}
        position={[sx, 0.56, -0.68]}
        rotation={[0.68, 0, sx > 0 ? -0.14 : 0.14]}
        surfaceTexture="wood"
        outlineLayer="prop"
      />
    ))}
    {/* Front yoke pin */}
    <OutlinedRoundedBox
      args={[0.56, 0.06, 0.06]}
      radius={0.012}
      color={primary}
      position={[0, 0.72, 1.38]}
      surfaceTexture="wood"
      outlineLayer="prop"
    />
  </group>
);

const DEFAULT_PROP_COLORS: Record<HistoricalPropKind, { primary: string; secondary: string }> = {
  'wooden-table': { primary: '#7E5434', secondary: '#5D3C24' },
  'wooden-chair': { primary: '#7E5434', secondary: '#5D3C24' },
  'wooden-bench': { primary: '#7E5434', secondary: '#5D3C24' },
  'woven-rug': { primary: '#8F362E', secondary: '#2E4C63' },
  'treasure-chest': { primary: '#6E4528', secondary: '#363332' },
  'amphora-cluster': { primary: '#B86E48', secondary: '#9E5A3B' },
  'woven-baskets': { primary: '#A88251', secondary: '#8E683C' },
  'wooden-barrel': { primary: '#754C2C', secondary: '#3B3635' },
  'oil-lantern': { primary: '#C19A4B', secondary: '#FFD985' },
  'astrolabe-stand': { primary: '#5E3D24', secondary: '#C8A14B' },
  'bookshelf-scrolls': { primary: '#613E24', secondary: '#4C301C' },
  'market-crates': { primary: '#8A613A', secondary: '#734F2E' },
  'anvil-forge': { primary: '#5B3B24', secondary: '#3A3E42' },
  'wooden-plow': { primary: '#785031', secondary: '#46484C' },
};

/**
 * Reusable everyday historical objects & trade equipment component (v4.0).
 * Covers all 14 `HistoricalPropKind` entries with crisp stylized silhouettes.
 */
export const HistoricalObject: React.FC<HistoricalObjectProps> = ({ spec, timeSec = 0 }) => {
  const palette = DEFAULT_PROP_COLORS[spec.kind] ?? DEFAULT_PROP_COLORS['wooden-table'];
  const primary = spec.primaryColor ?? palette.primary;
  const secondary = spec.secondaryColor ?? palette.secondary;
  const emissiveIntensity = spec.emissiveIntensity ?? 1.2;

  return (
    <group
      position={spec.position}
      rotation={[0, spec.rotationY ?? 0, 0]}
      scale={spec.scale ?? 1}
    >
      {spec.kind === 'wooden-table' ? (
        <WoodenTable primary={primary} secondary={secondary} />
      ) : spec.kind === 'wooden-chair' ? (
        <WoodenChair primary={primary} secondary={secondary} />
      ) : spec.kind === 'wooden-bench' ? (
        <WoodenBench primary={primary} secondary={secondary} />
      ) : spec.kind === 'woven-rug' ? (
        <WovenRug primary={primary} secondary={secondary} />
      ) : spec.kind === 'treasure-chest' ? (
        <TreasureChest primary={primary} secondary={secondary} />
      ) : spec.kind === 'amphora-cluster' ? (
        <AmphoraCluster primary={primary} secondary={secondary} />
      ) : spec.kind === 'woven-baskets' ? (
        <WovenBaskets primary={primary} secondary={secondary} />
      ) : spec.kind === 'wooden-barrel' ? (
        <WoodenBarrel primary={primary} secondary={secondary} />
      ) : spec.kind === 'oil-lantern' ? (
        <OilLantern
          primary={primary}
          emissiveIntensity={emissiveIntensity}
          timeSec={timeSec}
        />
      ) : spec.kind === 'astrolabe-stand' ? (
        <AstrolabeStand primary={primary} secondary={secondary} />
      ) : spec.kind === 'bookshelf-scrolls' ? (
        <BookshelfScrolls primary={primary} secondary={secondary} />
      ) : spec.kind === 'market-crates' ? (
        <MarketCrates primary={primary} secondary={secondary} />
      ) : spec.kind === 'anvil-forge' ? (
        <AnvilForge
          primary={primary}
          secondary={secondary}
          emissiveIntensity={emissiveIntensity}
          timeSec={timeSec}
        />
      ) : (
        <WoodenPlow primary={primary} secondary={secondary} />
      )}
    </group>
  );
};

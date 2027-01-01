import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import type React from 'react';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { V6LightingRig } from '../../ArtDirection/pipeline/renderPipeline';
import { resolveStyleProfile } from '../../ArtDirection/styleProfiles';
import {
  type BiplanarTerrainSpec,
  createBiplanarTerrainGeometry,
  createBiplanarTerrainMaterial,
  sampleBiplanarTerrainHeight,
} from '../../Assets/v6/biplanarTerrain';
import {
  buildModularArchKitGeometries,
  createWorldYGrimePatchHook,
  evaluateAckermannVehicle,
} from '../../Assets/v6/modularKitAndVehicles';
import {
  buildBatchedScatterMesh,
  createTwoTierWindPatchHook,
  generateBiomeScatter,
} from '../../Assets/v6/scatterAndWind';
import { SkinnedCreatureRig } from '../../Assets/v6/skinnedCreatureRig';
import { shaderPatchPipeline } from '../../Core/shader/shaderPatchPipeline';

const CameraAim: React.FC<{ pos: [number, number, number]; target: [number, number, number] }> = ({
  pos,
  target,
}) => {
  const { camera } = useThree();
  useLayoutEffect(() => {
    camera.position.set(pos[0], pos[1], pos[2]);
    camera.lookAt(target[0], target[1], target[2]);
    camera.updateMatrixWorld(true);
  }, [camera, pos, target]);
  return null;
};

const TRAIL_CENTER = (z: number) => Math.sin(z * 0.14) * 1.45;

const TERRAIN_SPEC: BiplanarTerrainSpec = {
  sizeM: 46,
  segments: 88,
  seed: 4219,
  heightScaleM: 2.1,
  corridorCenterX: TRAIL_CENTER,
  corridorHalfWidthM: 2.2,
  cliffRimZ: -5.2,
  cliffBoostM: 12.5,
  colors: {
    lowland: '#4E6540',
    soil: '#826447',
    cliffRock: '#726053',
    ridgePeak: '#B3A492',
  },
};

function makeConiferCrownGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const tiers = [
    { y: 1.55, r: 0.95, h: 1.7 },
    { y: 2.45, r: 0.72, h: 1.45 },
    { y: 3.25, r: 0.48, h: 1.25 },
  ];
  for (const t of tiers) {
    const g = new THREE.ConeGeometry(t.r, t.h, 8);
    g.translate(0, t.y, 0);
    parts.push(g);
  }
  const merged = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  if (!merged) {
    return new THREE.ConeGeometry(0.9, 3.0, 8);
  }
  merged.computeVertexNormals();
  return merged;
}

function makeTrunkGeometry(): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(0.11, 0.18, 1.35, 7);
  g.translate(0, 0.65, 0);
  return g;
}

/**
 * Stage 8 Benchmark E — Environment & Atmosphere (`1080×1920`, Portrait).
 * Integrates:
 * - 4-layer biplanar terrain + Voronoi `textureNoTile` macro variation
 * - `THREE.BatchedMesh` biome scatter (trees & rocks) + deterministic 2-tier vertex wind
 * - Modular stone archway with world-Y contact grime
 * - `SkinnedCreatureRig` quadruped (trot + Verlet tail) & soaring avian
 * - Curved-path Ackermann expedition cart with terrain suspension tilt
 * - Live Stage 7 `PhysicalDoFPass` thin-lens CoC (`focusDistance: 10.2 m`, `f/2.8`).
 */
export const BenchmarkEEnvironmentScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const timeSec = 2.0 + frame / fps;
  const style = useMemo(() => resolveStyleProfile('expressive-cinematic-realism'), []);
  const windUniformRef = useRef<{ value: number } | null>(null);

  const terrainGeo = useMemo(() => createBiplanarTerrainGeometry(TERRAIN_SPEC), []);
  const terrainMat = useMemo(
    () => createBiplanarTerrainMaterial(TERRAIN_SPEC, style, 'high'),
    [style]
  );

  // Archway seated cleanly on trail ground
  const archZ = -1.6;
  const archX = TRAIL_CENTER(archZ);
  const archY = sampleBiplanarTerrainHeight(archX, archZ, TERRAIN_SPEC);
  const archKit = useMemo(() => buildModularArchKitGeometries(3.2, 3.1), []);
  const stoneMat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({
      color: '#9C8E7C',
      roughness: 0.86,
      metalness: 0.02,
    });
    shaderPatchPipeline.register(
      m,
      createWorldYGrimePatchHook({ baseGroundY: archY, grimeHeightM: 1.8, strength: 0.55 })
    );
    return m;
  }, [archY]);

  // Biome scatter packed into BatchedMesh (trees + wind, trunks, boulders)
  const scatterData = useMemo(() => {
    const treeInstances = generateBiomeScatter({
      seed: 'bench-e-pines',
      count: 34,
      halfExtentM: 15,
      minSpacingM: 2.0,
      maxSlope: 0.42,
      maxElevationM: 7.5,
      scaleRange: [0.85, 1.35],
      prototypeCount: 1,
      terrain: TERRAIN_SPEC,
      exclusionCorridor: { centerX: TRAIL_CENTER, halfWidthM: 2.8 },
      exclusionCircles: [{ x: archX, z: archZ, radiusM: 3.4 }],
    });

    const rockInstances = generateBiomeScatter({
      seed: 'bench-e-rocks',
      count: 18,
      halfExtentM: 13,
      minSpacingM: 1.8,
      maxSlope: 0.62,
      scaleRange: [0.55, 1.25],
      prototypeCount: 1,
      terrain: TERRAIN_SPEC,
      exclusionCorridor: { centerX: TRAIL_CENTER, halfWidthM: 2.3 },
      exclusionCircles: [{ x: archX, z: archZ, radiusM: 2.8 }],
    });

    const crownProto = makeConiferCrownGeometry();
    const trunkProto = makeTrunkGeometry();
    const rockProto = new THREE.DodecahedronGeometry(0.65, 1);
    rockProto.translate(0, 0.25, 0);

    const foliageMat = new THREE.MeshStandardMaterial({
      color: '#3D593A',
      roughness: 0.84,
      metalness: 0.0,
    });
    shaderPatchPipeline.register(
      foliageMat,
      createTwoTierWindPatchHook({ macroStrength: 0.16, microStrength: 0.05 }, (u) => {
        windUniformRef.current = u;
      })
    );
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#4B3627', roughness: 0.92 });
    const rockMat = new THREE.MeshStandardMaterial({ color: '#7D7165', roughness: 0.88 });

    const crowns = buildBatchedScatterMesh([crownProto], treeInstances, foliageMat);
    const trunks = buildBatchedScatterMesh([trunkProto], treeInstances, trunkMat);
    const rocks = buildBatchedScatterMesh([rockProto], rockInstances, rockMat);

    crownProto.dispose();
    trunkProto.dispose();
    rockProto.dispose();

    return { crowns, trunks, rocks, foliageMat, trunkMat, rockMat };
  }, [archX]);

  useLayoutEffect(() => {
    if (windUniformRef.current) {
      windUniformRef.current.value = timeSec;
    }
  }, [timeSec]);

  // Curved-path Ackermann expedition cart along valley trail
  const cartState = useMemo(
    () =>
      evaluateAckermannVehicle(
        {
          wheelbaseM: 1.55,
          trackWidthM: 1.15,
          wheelRadiusM: 0.34,
          speedAt: () => 0.85,
          steerAngleAt: (t) => 0.26 * Math.sin(t * 0.55),
        },
        3.2 + frame / fps,
        (x, z) => sampleBiplanarTerrainHeight(x, z, TERRAIN_SPEC),
        { x: TRAIL_CENTER(4.4) - 1.9, z: 3.4, headingRad: 0.42 }
      ),
    [frame, fps]
  );

  // Quadruped trotting cleanly in 3/4 side profile near focal plane
  const quadZ = 3.2;
  const quadX = TRAIL_CENTER(quadZ) + 1.55;
  const quadY = sampleBiplanarTerrainHeight(quadX, quadZ, TERRAIN_SPEC);

  // Foreground boulder deliberately positioned closer than focal plane for gentle DoF bokeh
  const fgX = -2.35;
  const fgZ = 9.4;
  const fgY = sampleBiplanarTerrainHeight(fgX, fgZ, TERRAIN_SPEC);

  useEffect(() => {
    return () => {
      terrainGeo.dispose();
      terrainMat.dispose();
      archKit.dispose();
      stoneMat.dispose();
      scatterData.crowns.batchedMesh.dispose();
      scatterData.trunks.batchedMesh.dispose();
      scatterData.rocks.batchedMesh.dispose();
      for (const g of scatterData.crowns.normalizedPrototypes) g.dispose();
      for (const g of scatterData.trunks.normalizedPrototypes) g.dispose();
      for (const g of scatterData.rocks.normalizedPrototypes) g.dispose();
      scatterData.foliageMat.dispose();
      scatterData.trunkMat.dispose();
      scatterData.rockMat.dispose();
    };
  }, [terrainGeo, terrainMat, archKit, stoneMat, scatterData]);

  return (
    <AbsoluteFill style={{ backgroundColor: '#1B2230' }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        gl={{
          antialias: true,
          toneMapping: THREE.AgXToneMapping,
          toneMappingExposure: 1.0,
          powerPreference: 'high-performance',
        }}
        camera={{ fov: 44, position: [1.8, 4.35, 15.2], near: 0.15, far: 140 }}
      >
        <CameraAim pos={[1.8, 4.35, 15.2]} target={[0.0, 2.35, -2.5]} />
        <V6LightingRig
          lightingProfileId="golden-hour"
          styleProfileId="expressive-cinematic-realism"
          tier="high"
          renderMode="final"
          fogDensityScale={0.14}
          dofOverride={{
            enabled: true,
            focalLengthMm: 35,
            fStop: 2.8,
            sensorWidthMm: 36,
            focusDistance: 16.5,
            halfRes: true,
            maxBokehPx: 7,
          }}
        >
          {/* 4-Layer Biplanar Terrain */}
          <mesh geometry={terrainGeo} material={terrainMat} receiveShadow />

          {/* BatchedMesh Biome Scatter (Wind-Animated Trees + Weathered Boulders) */}
          <primitive object={scatterData.crowns.batchedMesh} castShadow receiveShadow />
          <primitive object={scatterData.trunks.batchedMesh} castShadow receiveShadow />
          <primitive object={scatterData.rocks.batchedMesh} castShadow receiveShadow />

          {/* Modular Stone Archway w/ World-Y Grime */}
          <group position={[archX, archY - 0.12, archZ]} rotation={[0, 0.12, 0]}>
            {([-1.6, 1.6] as const).map((px) => (
              <group key={`col-${px}`} position={[px, 0, 0]}>
                <mesh geometry={archKit.plinth} material={stoneMat} position={[0, 0.18, 0]} castShadow receiveShadow />
                <mesh geometry={archKit.pillar} material={stoneMat} position={[0, 1.9, 0]} castShadow receiveShadow />
              </group>
            ))}
            <mesh geometry={archKit.lintel} material={stoneMat} position={[0, 3.72, 0]} castShadow receiveShadow />
            <mesh geometry={archKit.cornice} material={stoneMat} position={[0, 4.12, 0]} castShadow receiveShadow />
          </group>

          {/* Quadruped Rig Trotting in 3/4 Side Profile */}
          <SkinnedCreatureRig
            kind="quadruped"
            position={[quadX, quadY, quadZ]}
            rotationY={1.25}
            scale={1.08}
            gait="trot"
            speedMps={2.1}
            timeSec={timeSec}
            coatColor="#7C5336"
            accentColor="#3B2618"
          />

          {/* Soaring Avian Rig Against Golden Canyon Sky */}
          <SkinnedCreatureRig
            kind="avian"
            position={[-0.8 + Math.sin(timeSec * 0.45) * 1.1, 6.4, -1.8]}
            rotationY={0.75}
            scale={1.55}
            flightMode="soar"
            timeSec={timeSec}
            coatColor="#3D312B"
            accentColor="#1F1916"
          />

          {/* Curved-Path Ackermann Expedition Cart w/ Canvas Canopy */}
          <group
            position={[cartState.x, cartState.y + 0.34, cartState.z]}
            rotation={[cartState.pitchRad, cartState.headingRad, cartState.rollRad]}
          >
            <mesh position={[0, 0.24, 0]} castShadow receiveShadow>
              <boxGeometry args={[1.18, 0.34, 2.05]} />
              <meshStandardMaterial color="#6D4B32" roughness={0.82} />
            </mesh>
            {/* Arched Canvas Wagon Canopy */}
            <mesh position={[0, 0.92, -0.08]} rotation={[Math.PI * 0.5, 0, 0]} castShadow>
              <cylinderGeometry args={[0.58, 0.58, 1.52, 16, 1, false, Math.PI * 0.5, Math.PI]} />
              <meshStandardMaterial color="#C8B496" roughness={0.9} side={THREE.DoubleSide} />
            </mesh>
            {([-0.52, 0.52] as const).map((sx) =>
              ([-0.72, 0.56] as const).map((sz) => (
                <mesh key={`post-${sx}-${sz}`} position={[sx, 0.65, sz]} castShadow>
                  <cylinderGeometry args={[0.035, 0.035, 0.56, 8]} />
                  <meshStandardMaterial color="#4A3221" roughness={0.85} />
                </mesh>
              ))
            )}
            {[
              { x: 0.65, z: 0.72, steer: cartState.steerLeftRad },
              { x: -0.65, z: 0.72, steer: cartState.steerRightRad },
              { x: 0.65, z: -0.72, steer: 0 },
              { x: -0.65, z: -0.72, steer: 0 },
            ].map((w, wi) => (
              <group key={`wh-${wi}`} position={[w.x, 0, w.z]} rotation={[0, w.steer, 0]}>
                <mesh rotation={[cartState.wheelSpinRad, 0, Math.PI * 0.5]} castShadow>
                  <cylinderGeometry args={[0.34, 0.34, 0.16, 16]} />
                  <meshStandardMaterial color="#2C2623" roughness={0.85} />
                </mesh>
              </group>
            ))}
          </group>

          {/* Foreground Boulder (closer than focal plane for live CoC DoF bokeh) */}
          <mesh position={[fgX, fgY + 0.28, fgZ]} scale={[1.1, 0.72, 0.95]} castShadow receiveShadow>
            <dodecahedronGeometry args={[0.7, 1]} />
            <meshStandardMaterial color="#6C6055" roughness={0.9} />
          </mesh>
        </V6LightingRig>
      </ThreeCanvas>

      {/* HUD Header */}
      <div
        style={{
          position: 'absolute',
          top: 52,
          left: 48,
          right: 48,
          color: '#F4F6FA',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          textShadow: '0 2px 12px rgba(0,0,0,0.65)',
        }}
      >
        <div
          style={{
            fontSize: 16,
            letterSpacing: '0.2em',
            textTransform: 'uppercase',
            color: '#E8C082',
          }}
        >
          Engine3D V6 · Stage 8 · Benchmark E
        </div>
        <div style={{ fontSize: 38, fontWeight: 700, marginTop: 6 }}>
          Environment &amp; Atmosphere
        </div>
        <div style={{ fontSize: 18, color: '#D2DAE6', marginTop: 6 }}>
          Biplanar 4-Layer Terrain · BatchedMesh Scatter + 2-Tier Wind · Physical CoC DoF
        </div>
      </div>

      {/* HUD Footer */}
      <div
        style={{
          position: 'absolute',
          bottom: 56,
          left: 48,
          right: 48,
          display: 'flex',
          justifyContent: 'space-between',
          color: '#E2E8F0',
          fontSize: 16,
          fontWeight: 600,
          letterSpacing: '0.06em',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          textShadow: '0 2px 8px rgba(0,0,0,0.7)',
        }}
      >
        <span>SKINNABLE CREATURES</span>
        <span>MODULAR ARCH · GRIME</span>
        <span>ACKERMANN · 35MM F/2.8</span>
      </div>
    </AbsoluteFill>
  );
};

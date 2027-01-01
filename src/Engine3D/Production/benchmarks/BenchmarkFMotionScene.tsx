import { ThreeCanvas } from '@remotion/three';
import { useThree } from '@react-three/fiber';
import type React from 'react';
import { useEffect, useLayoutEffect, useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import * as THREE from 'three';
import {
  createPresetMaterialProfile,
  createV6Material,
} from '../../ArtDirection/materials/materialFactory';
import { V6LightingRig } from '../../ArtDirection/pipeline/renderPipeline';
import { resolveStyleProfile } from '../../ArtDirection/styleProfiles';
import { resolveAnatomyV6 } from '../../Characters/anatomyV6';
import { evaluateWinterGait } from '../../Core/animation/gaitBiomechanics';
import { solveGripSocketIK } from '../../Core/animation/gripInteraction';
import { solveVerletChain, type VerletCollider } from '../../Core/animation/springBoneSolver';
import { solveXpbdCloth } from '../../Core/animation/xpbdCloth';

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

/**
 * Articulated chronophotographic figure illustrating Winter (2009) gait angles,
 * counter-phase arm swing, forward trunk lean, and stance foot-lock contact pad.
 */
const GaitPoseFigure: React.FC<{
  x: number;
  speedMps: number;
  phase01: number;
  tint: string;
  label: string;
}> = ({ x, speedMps, phase01, tint }) => {
  const anatomy = useMemo(() => resolveAnatomyV6({ sexPresentation: 0.85, heightMeters: 1.74 }), []);
  const style = useMemo(() => resolveStyleProfile('expressive-cinematic-realism'), []);
  const gait = useMemo(
    () => evaluateWinterGait({ speedMps, legLengthM: anatomy.thighLength + anatomy.calfLength, phaseOffset01: phase01 }, 0),
    [speedMps, anatomy, phase01]
  );

  const suitMat = useMemo(
    () =>
      createV6Material(
        createPresetMaterialProfile('cloth', tint, { id: `gait-${tint}`, seed: 71 }),
        style,
        { textureSize: 128, hasVertexCurvature: false }
      ),
    [tint, style]
  );
  const jointMat = useMemo(
    () =>
      createV6Material(
        createPresetMaterialProfile('metal', '#C9A26B', { id: 'gait-joint', roughness: 0.34, metalness: 0.88, seed: 72 }),
        style,
        { textureSize: 128, hasVertexCurvature: false }
      ),
    [style]
  );
  const skinMat = useMemo(
    () =>
      createV6Material(
        createPresetMaterialProfile('skin', '#CF9877', { id: 'gait-head', seed: 73 }),
        style,
        { textureSize: 128, hasVertexCurvature: false }
      ),
    [style]
  );

  useEffect(() => {
    return () => {
      suitMat.dispose();
      jointMat.dispose();
      skinMat.dispose();
    };
  }, [suitMat, jointMat, skinMat]);

  const hipY = anatomy.pelvisY + gait.comBobY + (gait.isFlightPhase ? 0.08 : 0);
  const thighL = anatomy.thighLength;
  const calfL = anatomy.calfLength;
  const torsoH = anatomy.torsoLength;
  const upperArmL = anatomy.upperArmLength;
  const forearmL = anatomy.forearmLength;

  return (
    <group position={[x, 0, 0]} rotation={[0, Math.PI * 0.44, 0]}>
      {/* Ground Foot-Lock Contact Pads */}
      {([-1, 1] as const).map((s) => {
        const f = s > 0 ? gait.leftFoot : gait.rightFoot;
        const locked = f.contactWeight >= 0.85;
        return locked ? (
          <mesh key={`pad-${s}`} position={[s * anatomy.hipOffsetX, 0.008, f.localZ * 0.55]}>
            <cylinderGeometry args={[0.11, 0.11, 0.016, 18]} />
            <meshStandardMaterial color="#2CA87F" emissive="#1B7A5A" emissiveIntensity={0.6} roughness={0.45} />
          </mesh>
        ) : null;
      })}

      {/* Pelvis Root */}
      <group position={[0, hipY, 0]} rotation={[0, gait.pelvisYawRad, gait.pelvisRollRad]}>
        <mesh material={suitMat} castShadow>
          <capsuleGeometry args={[0.095, 0.14, 6, 12]} />
        </mesh>

        {/* Spine & Upper Body */}
        <group position={[0, 0.08, 0]} rotation={[gait.trunkPitchRad, gait.chestYawRad, 0]}>
          <mesh position={[0, torsoH * 0.48, 0]} material={suitMat} castShadow>
            <capsuleGeometry args={[0.125, torsoH * 0.55, 8, 14]} />
          </mesh>
          {/* Head */}
          <mesh position={[0, torsoH + anatomy.neckLength + anatomy.headHeight * 0.42, 0.01]} material={skinMat} castShadow>
            <sphereGeometry args={[anatomy.headHeight * 0.46, 18, 14]} />
          </mesh>

          {/* Left / Right Arms (counter-phase swing + elbow flexion) */}
          {([-1, 1] as const).map((s) => {
            const shoulderPitch = s > 0 ? -gait.armPitchL : -gait.armPitchR;
            const elbowFlex = s > 0 ? -gait.elbowFlexL : -gait.elbowFlexR;
            return (
              <group
                key={`arm-${s}`}
                position={[s * anatomy.shoulderWidth * 0.46, torsoH * 0.88, 0]}
                rotation={[shoulderPitch, 0, s * 0.1]}
              >
                <mesh material={jointMat}>
                  <sphereGeometry args={[0.042, 12, 10]} />
                </mesh>
                <mesh position={[0, -upperArmL * 0.5, 0]} material={suitMat} castShadow>
                  <capsuleGeometry args={[0.036, upperArmL * 0.72, 6, 10]} />
                </mesh>
                <group position={[0, -upperArmL, 0]} rotation={[elbowFlex, 0, 0]}>
                  <mesh material={jointMat}>
                    <sphereGeometry args={[0.034, 12, 10]} />
                  </mesh>
                  <mesh position={[0, -forearmL * 0.5, 0]} material={suitMat} castShadow>
                    <capsuleGeometry args={[0.029, forearmL * 0.72, 6, 10]} />
                  </mesh>
                </group>
              </group>
            );
          })}
        </group>

        {/* Left / Right Legs */}
        {([-1, 1] as const).map((s) => {
          const f = s > 0 ? gait.leftFoot : gait.rightFoot;
          return (
            <group key={`leg-${s}`} position={[s * anatomy.hipOffsetX, 0, 0]} rotation={[-f.hipPitchRad, 0, 0]}>
              <mesh material={jointMat}>
                <sphereGeometry args={[0.048, 12, 10]} />
              </mesh>
              <mesh position={[0, -thighL * 0.5, 0]} material={suitMat} castShadow>
                <capsuleGeometry args={[0.056, thighL * 0.72, 6, 10]} />
              </mesh>
              <group position={[0, -thighL, 0]} rotation={[f.kneeFlexRad, 0, 0]}>
                <mesh material={jointMat}>
                  <sphereGeometry args={[0.042, 12, 10]} />
                </mesh>
                <mesh position={[0, -calfL * 0.5, 0]} material={suitMat} castShadow>
                  <capsuleGeometry args={[0.044, calfL * 0.72, 6, 10]} />
                </mesh>
                <group position={[0, -calfL, 0.04]} rotation={[-f.footPitchRad, 0, 0]}>
                  <mesh position={[0, -0.025, 0.05]} material={jointMat} castShadow>
                    <boxGeometry args={[0.08, 0.05, 0.2]} />
                  </mesh>
                </group>
              </group>
            </group>
          );
        })}
      </group>
    </group>
  );
};

/**
 * Stage 6 Benchmark F — Motion & Physics (`1920×1080`).
 * Demonstrates:
 * - Winter (2009) walk & run stride strip + emerald stance foot-lock pads
 * - Bounded 10×10 XPBD draped cloth reacting to wind & bronze collider sphere
 * - 8-segment VRM Verlet spring-bone sash chain wrapping cleanly around a collider
 * - Analytic 2-bone GripSocket IK arm reaching a target socket (< 5 mm gap).
 */
export const BenchmarkFMotionScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const timeSec = 1.4 + frame / fps;
  const style = useMemo(() => resolveStyleProfile('expressive-cinematic-realism'), []);

  // 1. Live 10×10 XPBD Cloth billowing sideways & draping around bronze sphere collider
  const clothColliderPos = useMemo(() => new THREE.Vector3(1.72, 1.08, 0.08), []);
  const clothGeo = useMemo(() => {
    const colliders: VerletCollider[] = [
      { kind: 'sphere', center: clothColliderPos, radius: 0.2 },
    ];
    const sim = solveXpbdCloth(
      { cols: 10, rows: 10, widthM: 0.72, heightM: 0.92, windowSec: 1.0, iterations: 3 },
      timeSec,
      (_t, u) => new THREE.Vector3(1.62 + (u - 0.5) * 0.72, 1.56, 0.16),
      (t) => new THREE.Vector3(3.2 + 0.9 * Math.sin(t * 2.1), 0, -2.2 + 0.6 * Math.sin(t * 3.1)),
      colliders
    );
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(sim.positions, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(sim.normals, 3));
    geo.setIndex(new THREE.BufferAttribute(sim.indices, 1));
    return geo;
  }, [timeSec, clothColliderPos]);

  // 2. Live 8-segment VRM Verlet trailing sash chain sweeping visibly across collider
  const sashColliderPos = useMemo(() => new THREE.Vector3(2.6, 1.12, 0.02), []);
  const verletNodes = useMemo(() => {
    const colliders: VerletCollider[] = [
      { kind: 'sphere', center: sashColliderPos, radius: 0.13 },
    ];
    return solveVerletChain(
      { segmentCount: 8, segmentLengthM: 0.11, stiffness: 0.18, windowSec: 1.0 },
      timeSec,
      (t) => new THREE.Vector3(2.44 + Math.sin(t * 1.6) * 0.05, 1.56, 0.04),
      (t) => new THREE.Vector3(5.8 + 1.2 * Math.sin(t * 2.6), 0, 1.4 + Math.cos(t * 2.1) * 0.5),
      colliders
    ).positions;
  }, [timeSec, sashColliderPos]);

  // 3. Analytic 2-bone GripSocket IK demo
  const gripTarget = useMemo(() => {
    const objMat = new THREE.Matrix4().makeTranslation(
      1.98 + Math.sin(timeSec * 1.4) * 0.1,
      0.56 + Math.cos(timeSec * 1.1) * 0.08,
      0.34
    );
    return solveGripSocketIK(
      {
        id: 'orb-handle',
        hand: 'right',
        localPosition: [0, 0, 0],
        localRotationEuler: [0, 0, 0],
        gripPose: 'power',
      },
      objMat,
      new THREE.Vector3(1.56, 0.62, 0.2),
      0.31,
      0.27
    );
  }, [timeSec]);

  const clothMat = useMemo(() => {
    const m = createV6Material(
      createPresetMaterialProfile('cloth', '#7A2D2B', { id: 'xpbd-cloth', seed: 808, repeat: [4, 4] }),
      style,
      { textureSize: 128, hasVertexCurvature: false }
    );
    m.side = THREE.DoubleSide;
    return m;
  }, [style]);
  const bronzeMat = useMemo(
    () =>
      createV6Material(
        createPresetMaterialProfile('metal', '#B8894B', { id: 'col-bronze', roughness: 0.28, metalness: 0.92, seed: 809 }),
        style,
        { textureSize: 128, hasVertexCurvature: false }
      ),
    [style]
  );

  useEffect(() => {
    return () => {
      clothGeo.dispose();
      clothMat.dispose();
      bronzeMat.dispose();
    };
  }, [clothGeo, clothMat, bronzeMat]);

  const stridePoses = [
    { x: -2.1, speed: 1.4, phase: 0.0, tint: '#334C66', label: 'Walk · Heel Strike' },
    { x: -1.24, speed: 1.4, phase: 0.25, tint: '#3E5E54', label: 'Walk · Mid-Stance' },
    { x: -0.4, speed: 1.4, phase: 0.5, tint: '#544663', label: 'Walk · Double Support' },
    { x: 0.42, speed: 3.1, phase: 0.42, tint: '#6E3F35', label: 'Run · Flight Phase' },
  ];

  const makeLink = (a: THREE.Vector3, b: THREE.Vector3, key: string, color: string, radius: number) => {
    const dir = b.clone().sub(a);
    const len = Math.max(0.001, dir.length());
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const quat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      dir.clone().normalize()
    );
    return (
      <mesh key={key} position={mid} quaternion={quat} castShadow>
        <cylinderGeometry args={[radius, radius, len, 10]} />
        <meshStandardMaterial color={color} roughness={0.42} metalness={0.35} />
      </mesh>
    );
  };

  return (
    <AbsoluteFill style={{ backgroundColor: '#161920' }}>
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
        camera={{ fov: 35, position: [0.35, 1.32, 5.2], near: 0.1, far: 60 }}
      >
        <CameraAim pos={[0.35, 1.32, 5.2]} target={[0.25, 0.92, 0]} />
        <V6LightingRig
          lightingProfileId="golden-hour"
          styleProfileId="expressive-cinematic-realism"
          tier="high"
          renderMode="final"
          fogDensityScale={0.14}
        >
          {/* Studio Floor */}
          <mesh position={[0.2, -0.05, 0]} receiveShadow>
            <boxGeometry args={[12, 0.1, 8]} />
            <meshStandardMaterial color="#252932" roughness={0.78} metalness={0.05} />
          </mesh>
          {/* Backdrop Wall */}
          <mesh position={[0.2, 2.2, -2.5]} receiveShadow>
            <boxGeometry args={[14, 5.5, 0.25]} />
            <meshStandardMaterial color="#343842" roughness={0.9} metalness={0.0} />
          </mesh>

          {/* Left: Chronophotographic Winter Gait Strip */}
          {stridePoses.map((p) => (
            <GaitPoseFigure key={p.label} x={p.x} speedMps={p.speed} phase01={p.phase} tint={p.tint} label={p.label} />
          ))}

          {/* Divider Bar */}
          <mesh position={[1.15, 0.95, 0]}>
            <boxGeometry args={[0.02, 1.9, 0.04]} />
            <meshStandardMaterial color="#586173" roughness={0.6} />
          </mesh>

          {/* Physics Bay — Crossbar */}
          <mesh position={[2.06, 1.58, 0.08]} rotation={[0, 0, Math.PI * 0.5]} castShadow>
            <cylinderGeometry args={[0.025, 0.025, 1.65, 12]} />
            <meshStandardMaterial color="#8A92A0" roughness={0.32} metalness={0.85} />
          </mesh>

          {/* 10×10 XPBD Cloth + Bronze Sphere Collider */}
          <mesh geometry={clothGeo} material={clothMat} castShadow receiveShadow />
          <mesh position={clothColliderPos} material={bronzeMat} castShadow>
            <sphereGeometry args={[0.195, 24, 18]} />
          </mesh>

          {/* 8-Segment Verlet Sash Chain + Collider */}
          <mesh position={sashColliderPos} material={bronzeMat} castShadow>
            <sphereGeometry args={[0.135, 20, 16]} />
          </mesh>
          {verletNodes.map((p, idx) => (
            <group key={`vn-${idx}`}>
              <mesh position={p} castShadow>
                <sphereGeometry args={[idx === 0 ? 0.036 : 0.028, 12, 10]} />
                <meshStandardMaterial color="#E0AF64" roughness={0.35} metalness={0.65} />
              </mesh>
              {idx > 0 ? makeLink(verletNodes[idx - 1], p, `vl-${idx}`, '#D69E52', 0.014) : null}
            </group>
          ))}

          {/* Analytic 2-Bone GripSocket IK Demo */}
          <mesh position={gripTarget.shoulderPos} castShadow>
            <sphereGeometry args={[0.042, 14, 12]} />
            <meshStandardMaterial color="#7C8BA1" roughness={0.4} metalness={0.7} />
          </mesh>
          <mesh position={gripTarget.elbowPos} castShadow>
            <sphereGeometry args={[0.035, 14, 12]} />
            <meshStandardMaterial color="#7C8BA1" roughness={0.4} metalness={0.7} />
          </mesh>
          <mesh position={gripTarget.targetWorldPos} castShadow>
            <sphereGeometry args={[0.048, 16, 12]} />
            <meshStandardMaterial color="#2CA87F" emissive="#1B7A5A" emissiveIntensity={0.75} roughness={0.35} />
          </mesh>
          {makeLink(gripTarget.shoulderPos, gripTarget.elbowPos, 'ik-upper', '#A5B4C9', 0.022)}
          {makeLink(gripTarget.elbowPos, gripTarget.handWorldPos, 'ik-fore', '#A5B4C9', 0.018)}
        </V6LightingRig>
      </ThreeCanvas>

      {/* HUD Title */}
      <div
        style={{
          position: 'absolute',
          top: 28,
          left: 44,
          color: '#F2F4F7',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          textShadow: '0 2px 10px rgba(0,0,0,0.65)',
        }}
      >
        <div style={{ fontSize: 13, letterSpacing: '0.2em', textTransform: 'uppercase', color: '#E8C082' }}>
          Engine3D V6 · Stage 6 · Benchmark F — Motion & Physics
        </div>
        <div style={{ fontSize: 28, fontWeight: 700, marginTop: 4 }}>
          Winter Gait · Foot-Lock &lt;2mm · Bollo Inertialization · Verlet + 10×10 XPBD Cloth · GripSocket IK
        </div>
      </div>

      {/* Bottom Captions */}
      <div
        style={{
          position: 'absolute',
          bottom: 34,
          left: 44,
          right: 44,
          display: 'flex',
          justifyContent: 'space-between',
          color: '#D5DCE6',
          fontSize: 14,
          fontWeight: 600,
          letterSpacing: '0.06em',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          textShadow: '0 1px 6px rgba(0,0,0,0.75)',
        }}
      >
        <span>WALK · HEEL STRIKE</span>
        <span>WALK · MID-STANCE</span>
        <span>WALK · DOUBLE SUPPORT</span>
        <span>RUN · FLIGHT PHASE</span>
        <span>XPBD 10×10 · VERLET · GRIP IK</span>
      </div>
    </AbsoluteFill>
  );
};

import type React from 'react';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { solveVerletChain } from '../../Core/animation/springBoneSolver';
import type { ShaderPatchHook } from '../../Core/contracts/shaderPatchPipeline';
import type { QualityTierId, RenderMode } from '../../Core/contracts/types';

export type QuadrupedGaitId = 'idle' | 'walk' | 'trot' | 'gallop';
export type AvianFlightMode = 'soar' | 'flap' | 'perch';

export interface QuadrupedLimbPose {
  /** Floating scapula longitudinal slide offset (meters). */
  scapulaSlideZ: number;
  hipPitchRad: number;
  midPitchRad: number;
  lowerPitchRad: number;
  footLiftY: number;
}

export interface QuadrupedKinematicsResult {
  gait: QuadrupedGaitId;
  phase01: number;
  bodyBobY: number;
  spineFlexRad: number;
  headPitchRad: number;
  /** Exact phase offsets [FL, FR, RL, RR] defining the gait beat pattern. */
  limbPhaseOffsets: [number, number, number, number];
  frontLeft: QuadrupedLimbPose;
  frontRight: QuadrupedLimbPose;
  rearLeft: QuadrupedLimbPose;
  rearRight: QuadrupedLimbPose;
  /** Deterministic Verlet tail positions in local space relative to rump. */
  tailNodes: THREE.Vector3[];
}

function wrap01(v: number): number {
  const f = v - Math.floor(v);
  return f < 0 ? f + 1 : f;
}

const QUADRUPED_GAIT_PHASES: Readonly<Record<QuadrupedGaitId, [number, number, number, number]>> =
  Object.freeze({
    idle: [0, 0, 0, 0],
    // 4-beat lateral sequence walk
    walk: [0, 0.5, 0.25, 0.75],
    // 2-beat diagonal trot
    trot: [0, 0.5, 0.5, 0],
    // Asymmetric 4-beat transverse gallop with suspension
    gallop: [0.55, 0.72, 0.0, 0.16],
  });

/**
 * Pure deterministic quadruped kinematics solver with floating scapula slide,
 * 3-bone hindlimb stifle/hock articulation, spine flexion, and Verlet trailing tail.
 */
export function evaluateQuadrupedKinematics(params: {
  gait: QuadrupedGaitId;
  speedMps: number;
  timeSec: number;
  phaseOffset01?: number;
}): QuadrupedKinematicsResult {
  const { gait, speedMps, timeSec } = params;
  const offsets = QUADRUPED_GAIT_PHASES[gait];

  if (gait === 'idle' || speedMps < 0.05) {
    const rest: QuadrupedLimbPose = {
      scapulaSlideZ: 0,
      hipPitchRad: 0,
      midPitchRad: 0.08,
      lowerPitchRad: -0.06,
      footLiftY: 0,
    };
    const tailNodes = solveVerletChain(
      { segmentCount: 5, segmentLengthM: 0.12, restDirection: [0, -0.82, -0.57], stiffness: 0.25, windowSec: 0.6 },
      timeSec,
      () => new THREE.Vector3(0, 0, 0),
      (t) => new THREE.Vector3(0.4 * Math.sin(t * 1.8), 0, -0.25)
    ).positions;
    return {
      gait: 'idle',
      phase01: 0,
      bodyBobY: Math.sin(timeSec * 1.5) * 0.008,
      spineFlexRad: 0,
      headPitchRad: Math.sin(timeSec * 0.9) * 0.03,
      limbPhaseOffsets: offsets,
      frontLeft: rest,
      frontRight: rest,
      rearLeft: rest,
      rearRight: rest,
      tailNodes,
    };
  }

  const freqHz =
    gait === 'walk'
      ? 0.85 + speedMps * 0.22
      : gait === 'trot'
        ? 1.4 + speedMps * 0.18
        : 2.0 + speedMps * 0.14;
  const cycles = timeSec * freqHz + (params.phaseOffset01 ?? 0);
  const phase01 = wrap01(cycles);
  const amp = gait === 'walk' ? 0.34 : gait === 'trot' ? 0.5 : 0.72;

  const evalForeLimb = (shift: number): QuadrupedLimbPose => {
    const p = wrap01(cycles + shift);
    const s = Math.sin(p * Math.PI * 2);
    const swing = Math.max(0, Math.cos(p * Math.PI * 2));
    return {
      scapulaSlideZ: s * (gait === 'gallop' ? 0.065 : 0.038),
      hipPitchRad: s * amp,
      midPitchRad: swing * (gait === 'gallop' ? 0.92 : 0.58),
      lowerPitchRad: -swing * 0.32,
      footLiftY: swing * (gait === 'gallop' ? 0.22 : 0.11),
    };
  };

  const evalHindLimb = (shift: number): QuadrupedLimbPose => {
    const p = wrap01(cycles + shift);
    const s = Math.sin(p * Math.PI * 2);
    const swing = Math.max(0, Math.cos(p * Math.PI * 2));
    return {
      scapulaSlideZ: 0,
      hipPitchRad: s * (amp * 1.05),
      // Backward-angled hock/stifle articulation
      midPitchRad: -(0.35 + swing * (gait === 'gallop' ? 0.65 : 0.42)),
      lowerPitchRad: 0.42 + swing * 0.4,
      footLiftY: swing * (gait === 'gallop' ? 0.24 : 0.12),
    };
  };

  const bobAmp = gait === 'walk' ? 0.025 : gait === 'trot' ? 0.055 : 0.095;
  const bobFreq = gait === 'gallop' ? 1 : 2;
  const bodyBobY = Math.sin(phase01 * Math.PI * 2 * bobFreq) * bobAmp;
  const spineFlexRad = gait === 'gallop' ? Math.cos(phase01 * Math.PI * 2) * 0.18 : 0;
  const headPitchRad = -bodyBobY * 1.4;

  const tailNodes = solveVerletChain(
    { segmentCount: 5, segmentLengthM: 0.12, restDirection: [0, -0.55, -0.84], stiffness: 0.2, windowSec: 0.6 },
    timeSec,
    (t) => new THREE.Vector3(0, Math.sin(t * freqHz * Math.PI * 2) * bobAmp * 0.8, 0),
    (t) => new THREE.Vector3(0.45 * Math.sin(t * 2.3), 0, -1.5 - speedMps * 0.55)
  ).positions;

  return {
    gait,
    phase01,
    bodyBobY,
    spineFlexRad,
    headPitchRad,
    limbPhaseOffsets: offsets,
    frontLeft: evalForeLimb(offsets[0]),
    frontRight: evalForeLimb(offsets[1]),
    rearLeft: evalHindLimb(offsets[2]),
    rearRight: evalHindLimb(offsets[3]),
    tailNodes,
  };
}

export interface AvianWingKinematicsResult {
  mode: AvianFlightMode;
  humerusRollRad: number;
  ulnaRollRad: number;
  carpometacarpusRollRad: number;
  /** Feather fan spread factor `[0 = tightly folded perched, 1 = fully spread soaring]`. */
  featherSpread01: number;
  bodyBobY: number;
}

/**
 * Pure deterministic 3-bone avian wing & shingled feather-card fan kinematics.
 */
export function evaluateAvianWingKinematics(params: {
  mode: AvianFlightMode;
  timeSec: number;
  flapHz?: number;
}): AvianWingKinematicsResult {
  const { mode, timeSec } = params;
  if (mode === 'perch') {
    return {
      mode,
      humerusRollRad: -1.18,
      ulnaRollRad: 0.95,
      carpometacarpusRollRad: -0.75,
      featherSpread01: 0.08,
      bodyBobY: Math.sin(timeSec * 1.4) * 0.005,
    };
  }
  if (mode === 'soar') {
    const glide = Math.sin(timeSec * 0.85) * 0.08;
    return {
      mode,
      humerusRollRad: 0.08 + glide,
      ulnaRollRad: 0.04,
      carpometacarpusRollRad: -0.05,
      featherSpread01: 1.0,
      bodyBobY: Math.sin(timeSec * 0.7) * 0.06,
    };
  }
  const hz = params.flapHz ?? 1.8;
  const w = timeSec * hz * Math.PI * 2;
  const s = Math.sin(w);
  return {
    mode,
    humerusRollRad: s * 0.62,
    ulnaRollRad: Math.sin(w - 0.55) * 0.34,
    carpometacarpusRollRad: Math.sin(w - 1.0) * 0.25,
    featherSpread01: Math.max(0.32, Math.min(1.0, 0.72 + Math.cos(w) * 0.28)),
    bodyBobY: -s * 0.09,
  };
}

/**
 * Clamps requested volumetric fur shell count (`0..16`) strictly to tier and render mode budgets.
 */
export function resolveFurShellCount(
  requestedShells: number,
  tier: QualityTierId,
  renderMode: RenderMode
): number {
  const req = Math.max(0, Math.min(16, Math.round(requestedShells)));
  if (tier === 'low') return 0;
  if (tier === 'medium') return Math.min(4, req);
  if (tier === 'high' || renderMode === 'preview') return Math.min(8, req);
  return req; // ultra + final allows up to 16 shells
}

/**
 * `shaderPatchPipeline` hook extruding layered fur shell geometry with gravity sag
 * and deterministic cellular strand alpha tapering.
 */
export function createFurShellPatchHook(
  shellFraction01: number,
  furLengthM = 0.035
): ShaderPatchHook {
  const f = Math.max(0.05, Math.min(1, shellFraction01));
  return {
    id: `fur-shell-${Math.round(f * 100)}`,
    order: 22,
    cacheKey: 'fur_shell_v6',
    apply: (shader) => {
      shader.uniforms.uFurFraction = { value: f };
      shader.uniforms.uFurLength = { value: furLengthM };
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          uniform float uFurFraction;
          uniform float uFurLength;
          varying vec2 vFurUv;
          `
        )
        .replace(
          '#include <begin_vertex>',
          /* glsl */ `
          #include <begin_vertex>
          vFurUv = uv;
          float sag = uFurFraction * uFurFraction * uFurLength * 0.45;
          transformed += normal * (uFurFraction * uFurLength);
          transformed.y -= sag;
          `
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          uniform float uFurFraction;
          varying vec2 vFurUv;
          float furHash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
          }
          `
        )
        .replace(
          '#include <map_fragment>',
          /* glsl */ `
          #include <map_fragment>
          float strand = furHash(floor(vFurUv * 96.0));
          if (strand < uFurFraction * 0.88) discard;
          diffuseColor.rgb *= mix(0.55, 1.08, uFurFraction);
          `
        );
    },
  };
}

export interface SkinnedCreatureRigProps {
  kind: 'quadruped' | 'avian';
  position?: [number, number, number];
  rotationY?: number;
  scale?: number;
  coatColor?: string;
  accentColor?: string;
  timeSec?: number;
  gait?: QuadrupedGaitId;
  speedMps?: number;
  flightMode?: AvianFlightMode;
}

/**
 * Reusable universal organic creature rig (quadruped with hock hindlimbs + Verlet tail,
 * or avian with 3-bone wings + shingled feather cards).
 */
export const SkinnedCreatureRig: React.FC<SkinnedCreatureRigProps> = ({
  kind,
  position = [0, 0, 0],
  rotationY = 0,
  scale = 1,
  coatColor = '#73533A',
  accentColor = '#3A281D',
  timeSec = 0,
  gait = 'trot',
  speedMps = 2.1,
  flightMode = 'soar',
}) => {
  const coatMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: coatColor, roughness: 0.78, metalness: 0.02 }),
    [coatColor]
  );
  const accentMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.62, metalness: 0.05 }),
    [accentColor]
  );

  useEffect(() => {
    return () => {
      coatMat.dispose();
      accentMat.dispose();
    };
  }, [coatMat, accentMat]);

  if (kind === 'avian') {
    const k = evaluateAvianWingKinematics({ mode: flightMode, timeSec });
    const fanAngle = k.featherSpread01 * 0.34;
    return (
      <group position={[position[0], position[1] + k.bodyBobY, position[2]]} rotation={[0, rotationY, 0]} scale={scale}>
        {/* Streamlined Avian Body */}
        <mesh material={coatMat} rotation={[Math.PI * 0.5, 0, 0]} scale={[0.16, 0.42, 0.14]} castShadow>
          <sphereGeometry args={[1, 16, 12]} />
        </mesh>
        {/* Head & Beak */}
        <mesh position={[0, 0.05, 0.42]} material={coatMat} castShadow>
          <sphereGeometry args={[0.1, 12, 10]} />
        </mesh>
        <mesh position={[0, 0.03, 0.54]} rotation={[Math.PI * 0.5, 0, 0]} material={accentMat}>
          <coneGeometry args={[0.035, 0.12, 8]} />
        </mesh>
        {/* Tail Fan */}
        <mesh position={[0, 0.02, -0.48]} rotation={[-0.12, 0, 0]} scale={[0.26, 0.025, 0.28]} material={accentMat} castShadow>
          <boxGeometry args={[1, 1, 1]} />
        </mesh>
        {/* Left & Right 3-Bone Articulated Wings + Shingled Feather Cards */}
        {([-1, 1] as const).map((s) => (
          <group key={`wing-${s}`} position={[s * 0.14, 0.05, 0.08]} rotation={[0, 0, s * k.humerusRollRad]}>
            <mesh position={[s * 0.28, 0, 0]} scale={[0.56, 0.05, 0.26]} material={coatMat} castShadow>
              <boxGeometry args={[1, 1, 1]} />
            </mesh>
            <group position={[s * 0.54, 0, 0]} rotation={[0, 0, s * k.ulnaRollRad]}>
              <mesh position={[s * 0.28, 0, -0.04]} scale={[0.58, 0.04, 0.24]} material={coatMat} castShadow>
                <boxGeometry args={[1, 1, 1]} />
              </mesh>
              <group position={[s * 0.54, 0, -0.04]} rotation={[0, 0, s * k.carpometacarpusRollRad]}>
                {[0, 1, 2, 3].map((fi) => (
                  <mesh
                    key={`feather-${fi}`}
                    position={[s * (0.14 + fi * 0.09), 0, -0.06 - fi * 0.035]}
                    rotation={[0, -s * (fanAngle * (0.4 + fi * 0.22)), 0]}
                    scale={[0.28, 0.018, 0.09]}
                    material={accentMat}
                    castShadow
                  >
                    <boxGeometry args={[1, 1, 1]} />
                  </mesh>
                ))}
              </group>
            </group>
          </group>
        ))}
      </group>
    );
  }

  const q = evaluateQuadrupedKinematics({ gait, speedMps, timeSec });
  const bodyY = 0.88 + q.bodyBobY;

  const renderLeg = (
    label: string,
    x: number,
    z: number,
    pose: QuadrupedLimbPose,
    isHind: boolean
  ) => (
    <group key={label} position={[x, 0, z + pose.scapulaSlideZ]} rotation={[-pose.hipPitchRad, 0, 0]}>
      <mesh position={[0, -0.22, 0]} material={coatMat} castShadow>
        <capsuleGeometry args={[isHind ? 0.085 : 0.068, 0.34, 6, 10]} />
      </mesh>
      <group position={[0, -0.42, 0]} rotation={[pose.midPitchRad, 0, 0]}>
        <mesh position={[0, -0.18, 0]} material={coatMat} castShadow>
          <capsuleGeometry args={[0.048, 0.3, 5, 8]} />
        </mesh>
        <group position={[0, -0.34, 0]} rotation={[pose.lowerPitchRad, 0, 0]}>
          <mesh position={[0, -0.1, 0]} material={accentMat} castShadow>
            <cylinderGeometry args={[0.034, 0.042, 0.18, 8]} />
          </mesh>
        </group>
      </group>
    </group>
  );

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <group position={[0, bodyY, 0]} rotation={[q.spineFlexRad, 0, 0]}>
        {/* Sculpted Barrel Torso */}
        <mesh rotation={[Math.PI * 0.5, 0, 0]} scale={[0.25, 0.58, 0.24]} material={coatMat} castShadow receiveShadow>
          <capsuleGeometry args={[1, 0.65, 8, 16]} />
        </mesh>
        {/* Neck & Head (clean forward-reaching equine/canine silhouette) */}
        <group position={[0, 0.14, 0.44]} rotation={[0.48 + q.headPitchRad, 0, 0]}>
          <mesh position={[0, 0.26, 0]} material={coatMat} castShadow>
            <capsuleGeometry args={[0.105, 0.34, 6, 12]} />
          </mesh>
          <mesh position={[0, 0.48, 0.15]} rotation={[1.28, 0, 0]} material={coatMat} castShadow>
            <capsuleGeometry args={[0.086, 0.22, 6, 12]} />
          </mesh>
          <mesh position={[0, 0.44, 0.3]} material={accentMat} castShadow>
            <sphereGeometry args={[0.062, 10, 8]} />
          </mesh>
          {/* Ears */}
          {([-1, 1] as const).map((s) => (
            <mesh key={`ear-${s}`} position={[s * 0.065, 0.59, 0.06]} rotation={[-0.25, 0, -s * 0.18]} material={accentMat}>
              <coneGeometry args={[0.024, 0.11, 6]} />
            </mesh>
          ))}
        </group>
        {/* 4 Articulated Legs (Floating Scapula Fore + 3-Bone Hock Hind) */}
        {renderLeg('fl', 0.17, 0.36, q.frontLeft, false)}
        {renderLeg('fr', -0.17, 0.36, q.frontRight, false)}
        {renderLeg('rl', 0.18, -0.38, q.rearLeft, true)}
        {renderLeg('rr', -0.18, -0.38, q.rearRight, true)}
        {/* Connected Deterministic Verlet Tail */}
        <group position={[0, 0.06, -0.56]}>
          {q.tailNodes.map((pt, idx) => {
            const prev = idx > 0 ? q.tailNodes[idx - 1] : null;
            const r = Math.max(0.022, 0.05 - idx * 0.005);
            if (!prev) {
              return (
                <mesh key={`tail-${idx}`} position={pt} material={accentMat} castShadow>
                  <sphereGeometry args={[r, 8, 6]} />
                </mesh>
              );
            }
            const dir = pt.clone().sub(prev);
            const len = Math.max(0.01, dir.length());
            const mid = prev.clone().add(pt).multiplyScalar(0.5);
            const quat = new THREE.Quaternion().setFromUnitVectors(
              new THREE.Vector3(0, 1, 0),
              dir.normalize()
            );
            return (
              <mesh key={`tail-${idx}`} position={mid} quaternion={quat} material={accentMat} castShadow>
                <cylinderGeometry args={[r * 0.85, r, len * 1.15, 8]} />
              </mesh>
            );
          })}
        </group>
      </group>
    </group>
  );
};

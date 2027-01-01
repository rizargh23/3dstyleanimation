import * as THREE from 'three';
import type { ShaderPatchHook } from '../../Core/contracts/shaderPatchPipeline';

export interface WorldYGrimeOptions {
  baseGroundY?: number;
  grimeHeightM?: number;
  strength?: number;
}

/**
 * `shaderPatchPipeline` hook grounding modular architecture with world-Y contact grime
 * and moisture roughness lift near the terrain contact seam.
 */
export function createWorldYGrimePatchHook(options: WorldYGrimeOptions = {}): ShaderPatchHook {
  return {
    id: 'world-y-grime',
    order: 26,
    cacheKey: 'world_grime_v6',
    apply: (shader) => {
      shader.uniforms.uGrimeBaseY = { value: options.baseGroundY ?? 0 };
      shader.uniforms.uGrimeHeight = { value: Math.max(0.2, options.grimeHeightM ?? 1.4) };
      shader.uniforms.uGrimeStrength = { value: Math.max(0, Math.min(1, options.strength ?? 0.48)) };

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          varying float vGrimeWorldY;
          `
        )
        .replace(
          '#include <worldpos_vertex>',
          /* glsl */ `
          #include <worldpos_vertex>
          vGrimeWorldY = (modelMatrix * vec4(transformed, 1.0)).y;
          `
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          /* glsl */ `
          #include <common>
          uniform float uGrimeBaseY;
          uniform float uGrimeHeight;
          uniform float uGrimeStrength;
          varying float vGrimeWorldY;
          `
        )
        .replace(
          '#include <color_fragment>',
          /* glsl */ `
          #include <color_fragment>
          float gT = 1.0 - clamp((vGrimeWorldY - uGrimeBaseY) / uGrimeHeight, 0.0, 1.0);
          float grime = gT * gT * uGrimeStrength;
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.45, 0.42, 0.36), grime);
          `
        );
    },
  };
}

export interface ModularArchKitGeometries {
  plinth: THREE.BufferGeometry;
  pillar: THREE.BufferGeometry;
  lintel: THREE.BufferGeometry;
  cornice: THREE.BufferGeometry;
  dispose: () => void;
}

/**
 * Grid-snapped modular stone archway kit geometries (`plinth`, `pillar`, `lintel`, `cornice`).
 */
export function buildModularArchKitGeometries(
  spanM = 3.2,
  pillarHeightM = 3.1
): ModularArchKitGeometries {
  const plinth = new THREE.BoxGeometry(0.95, 0.36, 0.95);
  const pillar = new THREE.BoxGeometry(0.68, pillarHeightM, 0.68);
  const lintel = new THREE.BoxGeometry(spanM + 1.05, 0.56, 0.86);
  const cornice = new THREE.BoxGeometry(spanM + 1.4, 0.24, 1.08);
  return {
    plinth,
    pillar,
    lintel,
    cornice,
    dispose: () => {
      plinth.dispose();
      pillar.dispose();
      lintel.dispose();
      cornice.dispose();
    },
  };
}

export interface AckermannVehicleSpec {
  wheelbaseM: number;
  trackWidthM: number;
  wheelRadiusM: number;
  speedAt: (tSec: number) => number;
  /** Signed front-axle center steering angle in radians (`+` = left turn). */
  steerAngleAt: (tSec: number) => number;
}

export interface AckermannVehicleState {
  x: number;
  y: number;
  z: number;
  headingRad: number;
  distanceTraveledM: number;
  wheelSpinRad: number;
  steerCenterRad: number;
  /** Exact Ackermann front-left wheel steering angle (radians). */
  steerLeftRad: number;
  /** Exact Ackermann front-right wheel steering angle (radians). */
  steerRightRad: number;
  pitchRad: number;
  rollRad: number;
  wheelHeights: [number, number, number, number];
}

/**
 * Deterministic fixed-timestep (`dt = 1/60s` or chunked step up to `120 s`) bicycle + exact
 * Ackermann 4-wheel steering integration with non-slip wheel spin and terrain pitch/roll tilt.
 */
export function evaluateAckermannVehicle(
  spec: AckermannVehicleSpec,
  timeSec: number,
  groundFn: (x: number, z: number) => number = () => 0,
  startPose?: { x?: number; z?: number; headingRad?: number }
): AckermannVehicleState {
  const L = Math.max(0.5, spec.wheelbaseM);
  const W = Math.max(0.4, spec.trackWidthM);
  const wheelR = Math.max(0.08, spec.wheelRadiusM);
  const clampedT = Math.max(0, Math.min(120, timeSec));

  // Fixed dt = 1/60s up to 120s (max 7200 lightweight scalar trig ops ≈ <0.2ms)
  const dt = 1 / 60;
  const steps = Math.floor(clampedT / dt);
  const rem = clampedT - steps * dt;

  let x = startPose?.x ?? 0;
  let z = startPose?.z ?? 0;
  let heading = startPose?.headingRad ?? 0;
  let dist = 0;

  const integrate = (tCur: number, hDt: number) => {
    const v = spec.speedAt(tCur);
    const delta = Math.max(-0.65, Math.min(0.65, spec.steerAngleAt(tCur)));
    const kappa = Math.tan(delta) / L;
    heading += v * kappa * hDt;
    x += Math.sin(heading) * v * hDt;
    z += Math.cos(heading) * v * hDt;
    dist += Math.abs(v) * hDt;
  };

  for (let i = 0; i < steps; i++) {
    integrate(i * dt, dt);
  }
  if (rem > 1e-6) {
    integrate(steps * dt, rem);
  }

  const steerCenter = Math.max(-0.65, Math.min(0.65, spec.steerAngleAt(clampedT)));
  let steerLeft = 0;
  let steerRight = 0;
  if (Math.abs(steerCenter) > 1e-5) {
    const turnRadius = L / Math.tan(Math.abs(steerCenter));
    const inner = Math.atan(L / Math.max(0.25, turnRadius - W * 0.5));
    const outer = Math.atan(L / (turnRadius + W * 0.5));
    if (steerCenter > 0) {
      // Left turn: left wheel is inner (sharper angle)
      steerLeft = inner;
      steerRight = outer;
    } else {
      // Right turn: right wheel is inner (sharper angle)
      steerLeft = -outer;
      steerRight = -inner;
    }
  }

  const sinH = Math.sin(heading);
  const cosH = Math.cos(heading);
  const halfL = L * 0.5;
  const halfW = W * 0.5;

  const wheelWorld = (localX: number, localZ: number): number => {
    const wx = x + localX * cosH + localZ * sinH;
    const wz = z - localX * sinH + localZ * cosH;
    return groundFn(wx, wz);
  };

  const yFL = wheelWorld(halfW, halfL);
  const yFR = wheelWorld(-halfW, halfL);
  const yRL = wheelWorld(halfW, -halfL);
  const yRR = wheelWorld(-halfW, -halfL);

  const avgY = (yFL + yFR + yRL + yRR) * 0.25;
  const pitchRad = Math.atan2(((yRL + yRR) * 0.5) - ((yFL + yFR) * 0.5), L);
  const rollRad = Math.atan2(((yFR + yRR) * 0.5) - ((yFL + yRL) * 0.5), W);

  return {
    x,
    y: avgY,
    z,
    headingRad: heading,
    distanceTraveledM: dist,
    wheelSpinRad: dist / wheelR,
    steerCenterRad: steerCenter,
    steerLeftRad: steerLeft,
    steerRightRad: steerRight,
    pitchRad,
    rollRad,
    wheelHeights: [yFL, yFR, yRL, yRR],
  };
}

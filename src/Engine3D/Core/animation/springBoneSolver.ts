import * as THREE from 'three';

export interface VerletSphereCollider {
  kind: 'sphere';
  center: THREE.Vector3;
  radius: number;
}

export interface VerletCapsuleCollider {
  kind: 'capsule';
  a: THREE.Vector3;
  b: THREE.Vector3;
  radius: number;
}

export type VerletCollider = VerletSphereCollider | VerletCapsuleCollider;

export interface VerletChainSpec {
  /** Number of segments (yields `segmentCount + 1` nodes including pinned root). */
  segmentCount: number;
  /** Exact rest length of each bone segment in meters. */
  segmentLengthM: number;
  /** Rest direction (normalized internally, e.g. `(0, -1, 0)` for hanging tail/hair). */
  restDirection?: [number, number, number];
  /** Rest-direction pull stiffness [0..1] (VRM spring bone stiffness). */
  stiffness?: number;
  /** Velocity drag damping [0..1]. */
  drag?: number;
  /** Gravity vector in m/s² (default `[0, -9.81, 0]`). */
  gravity?: [number, number, number];
  /** Fixed simulation timestep in seconds (default `1/60`). */
  dt?: number;
  /** Bounded deterministic roll-forward settle window in seconds (default `1.2`, max 72 substeps). */
  windowSec?: number;
  /** Distance constraint projection passes per substep (default `3`). */
  constraintIterations?: number;
}

export interface VerletChainResult {
  positions: THREE.Vector3[];
  segmentLengths: number[];
  substepsExecuted: number;
}

function closestPointOnSegment(
  p: THREE.Vector3,
  a: THREE.Vector3,
  b: THREE.Vector3,
  out: THREE.Vector3
): THREE.Vector3 {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const abz = b.z - a.z;
  const lenSq = abx * abx + aby * aby + abz * abz;
  if (lenSq < 1e-8) return out.copy(a);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.y - a.y) * aby + (p.z - a.z) * abz) / lenSq));
  return out.set(a.x + abx * t, a.y + aby * t, a.z + abz * t);
}

function pushOutOfColliders(
  p: THREE.Vector3,
  colliders: readonly VerletCollider[],
  tmpClosest: THREE.Vector3,
  tmpDelta: THREE.Vector3
): void {
  for (const col of colliders) {
    if (col.kind === 'sphere') {
      tmpDelta.subVectors(p, col.center);
      const dist = tmpDelta.length();
      if (dist < col.radius) {
        if (dist > 1e-6) {
          tmpDelta.multiplyScalar(col.radius / dist);
          p.copy(col.center).add(tmpDelta);
        } else {
          p.set(col.center.x, col.center.y + col.radius, col.center.z);
        }
      }
    } else {
      closestPointOnSegment(p, col.a, col.b, tmpClosest);
      tmpDelta.subVectors(p, tmpClosest);
      const dist = tmpDelta.length();
      if (dist < col.radius) {
        if (dist > 1e-6) {
          tmpDelta.multiplyScalar(col.radius / dist);
          p.copy(tmpClosest).add(tmpDelta);
        } else {
          p.set(tmpClosest.x + col.radius, tmpClosest.y, tmpClosest.z);
        }
      }
    }
  }
}

/**
 * Pure stateless-substepped VRM-style Verlet spring-bone chain solver.
 * Rolls forward deterministically across a bounded settle window (`windowSec`, capped at 72 substeps)
 * from the analytical `rootPoseAt(t)` callback — guarantees identical output regardless of seek order.
 */
export function solveVerletChain(
  spec: VerletChainSpec,
  timeSec: number,
  rootPoseAt: (tSec: number) => THREE.Vector3,
  windAt?: (tSec: number, nodePos: THREE.Vector3) => THREE.Vector3,
  colliders: readonly VerletCollider[] = []
): VerletChainResult {
  const n = Math.max(1, spec.segmentCount) + 1;
  const segLen = Math.max(0.01, spec.segmentLengthM);
  const dt = spec.dt ?? 1 / 60;
  const windowSec = Math.min(1.5, Math.max(dt, spec.windowSec ?? 1.2));
  const substeps = Math.min(72, Math.max(1, Math.round(windowSec / dt)));
  const iterations = Math.max(1, Math.min(6, spec.constraintIterations ?? 3));
  const stiffness = Math.max(0, Math.min(1, spec.stiffness ?? 0.25));
  const drag = Math.max(0, Math.min(0.95, spec.drag ?? 0.12));
  const grav = spec.gravity ?? [0, -9.81, 0];
  const restDir = new THREE.Vector3(...(spec.restDirection ?? [0, -1, 0])).normalize();

  const startTime = timeSec - substeps * dt;
  const root0 = rootPoseAt(startTime);

  const cur: THREE.Vector3[] = [];
  const prev: THREE.Vector3[] = [];
  for (let i = 0; i < n; i++) {
    const p = root0.clone().addScaledVector(restDir, i * segLen);
    cur.push(p);
    prev.push(p.clone());
  }

  const tmpClosest = new THREE.Vector3();
  const tmpDelta = new THREE.Vector3();
  const tmpVel = new THREE.Vector3();
  const dt2 = dt * dt;
  const damping = 1 - drag;

  for (let step = 1; step <= substeps; step++) {
    const t = startTime + step * dt;
    const rootPos = rootPoseAt(t);
    cur[0].copy(rootPos);
    prev[0].copy(rootPos);

    for (let i = 1; i < n; i++) {
      tmpVel.subVectors(cur[i], prev[i]).multiplyScalar(damping);
      prev[i].copy(cur[i]);

      const wind = windAt ? windAt(t, cur[i]) : null;
      const ax = grav[0] + (wind ? wind.x : 0);
      const ay = grav[1] + (wind ? wind.y : 0);
      const az = grav[2] + (wind ? wind.z : 0);

      // Rest-direction spring force pulls gently toward parent + restDir * segLen
      cur[i].x += tmpVel.x + (ax * dt2) + restDir.x * stiffness * segLen * 0.18;
      cur[i].y += tmpVel.y + (ay * dt2) + restDir.y * stiffness * segLen * 0.18;
      cur[i].z += tmpVel.z + (az * dt2) + restDir.z * stiffness * segLen * 0.18;
    }

    // Exact bone-length projection + collider push-out
    for (let it = 0; it < iterations; it++) {
      cur[0].copy(rootPos);
      for (let i = 1; i < n; i++) {
        if (colliders.length > 0) {
          pushOutOfColliders(cur[i], colliders, tmpClosest, tmpDelta);
        }
        tmpDelta.subVectors(cur[i], cur[i - 1]);
        const d = tmpDelta.length();
        if (d > 1e-6) {
          cur[i].copy(cur[i - 1]).addScaledVector(tmpDelta, segLen / d);
        } else {
          cur[i].copy(cur[i - 1]).addScaledVector(restDir, segLen);
        }
      }
      // Final collider push-out on distal tip to strictly guarantee zero penetration
      if (colliders.length > 0) {
        for (let i = 1; i < n; i++) {
          pushOutOfColliders(cur[i], colliders, tmpClosest, tmpDelta);
        }
      }
    }
  }

  const segmentLengths: number[] = [];
  for (let i = 1; i < n; i++) {
    segmentLengths.push(cur[i].distanceTo(cur[i - 1]));
  }

  return {
    positions: cur,
    segmentLengths,
    substepsExecuted: substeps,
  };
}

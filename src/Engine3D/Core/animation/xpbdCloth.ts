import type * as THREE from 'three';
import type { VerletCollider } from './springBoneSolver';

/** Hard upper grid dimension enforced for deterministic WebGL2 Remotion budgets. */
export const XPBD_MAX_GRID_DIM = 12;

export interface XpbdClothSpec {
  /** Columns of vertices (clamped to `[2..12]`). */
  cols: number;
  /** Rows of vertices (clamped to `[2..12]`). */
  rows: number;
  widthM: number;
  heightM: number;
  /** Structural distance constraint compliance (0 = inextensible). */
  stretchCompliance?: number;
  /** Bend/shear distance constraint compliance (higher = softer drape). */
  bendCompliance?: number;
  gravity?: [number, number, number];
  drag?: number;
  dt?: number;
  windowSec?: number;
  iterations?: number;
}

export interface XpbdClothResult {
  cols: number;
  rows: number;
  /** Flat XYZ vertex positions (`cols * rows * 3`). */
  positions: Float32Array;
  /** Smooth vertex normals (`cols * rows * 3`). */
  normals: Float32Array;
  /** Triangle indices for `THREE.BufferGeometry`. */
  indices: Uint16Array;
  substepsExecuted: number;
}

interface DistanceConstraint {
  a: number;
  b: number;
  restLen: number;
  compliance: number;
}

function solveDistance(
  pos: Float32Array,
  invMass: Float32Array,
  c: DistanceConstraint,
  alphaTilde: number
): void {
  const ia = c.a * 3;
  const ib = c.b * 3;
  const wa = invMass[c.a];
  const wb = invMass[c.b];
  const wSum = wa + wb;
  if (wSum < 1e-8) return;

  const dx = pos[ib] - pos[ia];
  const dy = pos[ib + 1] - pos[ia + 1];
  const dz = pos[ib + 2] - pos[ia + 2];
  const dist = Math.hypot(dx, dy, dz);
  if (dist < 1e-6) return;

  const err = dist - c.restLen;
  const deltaLambda = -err / (wSum + alphaTilde);
  const scale = deltaLambda / dist;

  pos[ia] -= wa * scale * dx;
  pos[ia + 1] -= wa * scale * dy;
  pos[ia + 2] -= wa * scale * dz;
  pos[ib] += wb * scale * dx;
  pos[ib + 1] += wb * scale * dy;
  pos[ib + 2] += wb * scale * dz;
}

function resolveClothColliders(
  pos: Float32Array,
  invMass: Float32Array,
  colliders: readonly VerletCollider[],
  padding = 0.015
): void {
  const count = invMass.length;
  for (let i = 0; i < count; i++) {
    if (invMass[i] === 0) continue;
    const base = i * 3;
    const px = pos[base];
    const py = pos[base + 1];
    const pz = pos[base + 2];

    for (const col of colliders) {
      if (col.kind === 'sphere') {
        const minR = col.radius + padding;
        const dx = px - col.center.x;
        const dy = py - col.center.y;
        const dz = pz - col.center.z;
        const dist = Math.hypot(dx, dy, dz);
        if (dist < minR) {
          if (dist > 1e-6) {
            const s = minR / dist;
            pos[base] = col.center.x + dx * s;
            pos[base + 1] = col.center.y + dy * s;
            pos[base + 2] = col.center.z + dz * s;
          } else {
            pos[base + 1] = col.center.y + minR;
          }
        }
      } else {
        const minR = col.radius + padding;
        const abx = col.b.x - col.a.x;
        const aby = col.b.y - col.a.y;
        const abz = col.b.z - col.a.z;
        const lenSq = abx * abx + aby * aby + abz * abz;
        const t =
          lenSq > 1e-8
            ? Math.max(0, Math.min(1, ((px - col.a.x) * abx + (py - col.a.y) * aby + (pz - col.a.z) * abz) / lenSq))
            : 0;
        const cx = col.a.x + abx * t;
        const cy = col.a.y + aby * t;
        const cz = col.a.z + abz * t;
        const dx = px - cx;
        const dy = py - cy;
        const dz = pz - cz;
        const dist = Math.hypot(dx, dy, dz);
        if (dist < minR) {
          if (dist > 1e-6) {
            const s = minR / dist;
            pos[base] = cx + dx * s;
            pos[base + 1] = cy + dy * s;
            pos[base + 2] = cz + dz * s;
          } else {
            pos[base] = cx + minR;
          }
        }
      }
    }
  }
}

/**
 * Computes smooth vertex normals for a regular cloth triangle mesh.
 */
function computeGridNormals(
  positions: Float32Array,
  indices: Uint16Array,
  vertexCount: number
): Float32Array {
  const normals = new Float32Array(vertexCount * 3);
  for (let t = 0; t < indices.length; t += 3) {
    const i0 = indices[t] * 3;
    const i1 = indices[t + 1] * 3;
    const i2 = indices[t + 2] * 3;

    const e1x = positions[i1] - positions[i0];
    const e1y = positions[i1 + 1] - positions[i0 + 1];
    const e1z = positions[i1 + 2] - positions[i0 + 2];
    const e2x = positions[i2] - positions[i0];
    const e2y = positions[i2 + 1] - positions[i0 + 1];
    const e2z = positions[i2 + 2] - positions[i0 + 2];

    const nx = e1y * e2z - e1z * e2y;
    const ny = e1z * e2x - e1x * e2z;
    const nz = e1x * e2y - e1y * e2x;

    normals[i0] += nx;
    normals[i0 + 1] += ny;
    normals[i0 + 2] += nz;
    normals[i1] += nx;
    normals[i1 + 1] += ny;
    normals[i1 + 2] += nz;
    normals[i2] += nx;
    normals[i2 + 1] += ny;
    normals[i2 + 2] += nz;
  }

  for (let i = 0; i < vertexCount; i++) {
    const b = i * 3;
    const len = Math.hypot(normals[b], normals[b + 1], normals[b + 2]);
    if (len > 1e-6) {
      normals[b] /= len;
      normals[b + 1] /= len;
      normals[b + 2] /= len;
    } else {
      normals[b + 2] = 1;
    }
  }
  return normals;
}

/**
 * Bounded deterministic XPBD cloth solver (`<= 12×12` grid cap).
 * Top row (`r = 0`) is pinned strictly to `anchorAt(t, u)` where `u = c / (cols - 1)`.
 * Pure stateless roll-forward over `windowSec` ensures bit-identical output across any frame order.
 */
export function solveXpbdCloth(
  spec: XpbdClothSpec,
  timeSec: number,
  anchorAt: (tSec: number, u01: number) => THREE.Vector3,
  windAt?: (tSec: number) => THREE.Vector3,
  colliders: readonly VerletCollider[] = []
): XpbdClothResult {
  const cols = Math.max(2, Math.min(XPBD_MAX_GRID_DIM, Math.floor(spec.cols)));
  const rows = Math.max(2, Math.min(XPBD_MAX_GRID_DIM, Math.floor(spec.rows)));
  const count = cols * rows;
  const dx = spec.widthM / (cols - 1);
  const dy = spec.heightM / (rows - 1);

  const dt = spec.dt ?? 1 / 60;
  const windowSec = Math.min(1.5, Math.max(dt, spec.windowSec ?? 1.2));
  const substeps = Math.min(72, Math.max(1, Math.round(windowSec / dt)));
  const iterations = Math.max(1, Math.min(5, spec.iterations ?? 3));
  const stretchComp = Math.max(0, spec.stretchCompliance ?? 0.0002);
  const bendComp = Math.max(0, spec.bendCompliance ?? 0.015);
  const grav = spec.gravity ?? [0, -9.81, 0];
  const damp = 1 - Math.max(0, Math.min(0.9, spec.drag ?? 0.06));
  const invDt2 = 1 / (dt * dt);

  const pos = new Float32Array(count * 3);
  const prev = new Float32Array(count * 3);
  const invMass = new Float32Array(count);

  const startTime = timeSec - substeps * dt;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const u = c / (cols - 1);
      const top = anchorAt(startTime, u);
      const base = idx * 3;
      pos[base] = top.x;
      pos[base + 1] = top.y - r * dy;
      pos[base + 2] = top.z;
      prev[base] = pos[base];
      prev[base + 1] = pos[base + 1];
      prev[base + 2] = pos[base + 2];
      invMass[idx] = r === 0 ? 0 : 1;
    }
  }

  // Structural + shear + bend constraints
  const constraints: DistanceConstraint[] = [];
  const diagLen = Math.hypot(dx, dy);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      if (c + 1 < cols) constraints.push({ a: i, b: i + 1, restLen: dx, compliance: stretchComp });
      if (r + 1 < rows) constraints.push({ a: i, b: i + cols, restLen: dy, compliance: stretchComp });
      if (c + 1 < cols && r + 1 < rows) {
        constraints.push({ a: i, b: i + cols + 1, restLen: diagLen, compliance: bendComp * 0.5 });
        constraints.push({ a: i + 1, b: i + cols, restLen: diagLen, compliance: bendComp * 0.5 });
      }
      if (c + 2 < cols) constraints.push({ a: i, b: i + 2, restLen: dx * 2, compliance: bendComp });
      if (r + 2 < rows) constraints.push({ a: i, b: i + cols * 2, restLen: dy * 2, compliance: bendComp });
    }
  }

  const indices: number[] = [];
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      const i0 = r * cols + c;
      const i1 = i0 + 1;
      const i2 = i0 + cols;
      const i3 = i2 + 1;
      indices.push(i0, i2, i1, i1, i2, i3);
    }
  }
  const indexArray = new Uint16Array(indices);
  const dt2 = dt * dt;

  for (let step = 1; step <= substeps; step++) {
    const t = startTime + step * dt;
    const wind = windAt ? windAt(t) : null;
    const ax = grav[0] + (wind ? wind.x : 0);
    const ay = grav[1] + (wind ? wind.y : 0);
    const az = grav[2] + (wind ? wind.z : 0);

    // Pin top row strictly to moving anchor
    for (let c = 0; c < cols; c++) {
      const top = anchorAt(t, c / (cols - 1));
      const b = c * 3;
      pos[b] = top.x;
      pos[b + 1] = top.y;
      pos[b + 2] = top.z;
      prev[b] = top.x;
      prev[b + 1] = top.y;
      prev[b + 2] = top.z;
    }

    // Verlet integration step
    for (let i = cols; i < count; i++) {
      const b = i * 3;
      const vx = (pos[b] - prev[b]) * damp;
      const vy = (pos[b + 1] - prev[b + 1]) * damp;
      const vz = (pos[b + 2] - prev[b + 2]) * damp;
      prev[b] = pos[b];
      prev[b + 1] = pos[b + 1];
      prev[b + 2] = pos[b + 2];
      // Deterministic aerodynamic ripple per vertex row so cloth catches gusts naturally
      const r = Math.floor(i / cols) / Math.max(1, rows - 1);
      const gustMul = 0.4 + r * 0.85;
      pos[b] += vx + (grav[0] + (ax - grav[0]) * gustMul) * dt2;
      pos[b + 1] += vy + ay * dt2;
      pos[b + 2] += vz + (grav[2] + (az - grav[2]) * gustMul) * dt2;
    }

    // XPBD distance constraint & collider iterations
    for (let it = 0; it < iterations; it++) {
      for (const con of constraints) {
        solveDistance(pos, invMass, con, con.compliance * invDt2);
      }
      if (colliders.length > 0) {
        resolveClothColliders(pos, invMass, colliders);
      }
    }
  }

  return {
    cols,
    rows,
    positions: pos,
    normals: computeGridNormals(pos, indexArray, count),
    indices: indexArray,
    substepsExecuted: substeps,
  };
}

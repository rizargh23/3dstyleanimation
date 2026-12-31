import { GRAVITY_MPS2, type Vec3Tuple } from './deterministicKernel';

/**
 * Engine3D V5.0 — Deterministic Collision & Surface Contact Resolvers.
 */

export interface CapsuleCollider {
  center: Vec3Tuple;
  radius: number;
  halfHeight: number;
}

export interface SphereCollider {
  center: Vec3Tuple;
  radius: number;
}

export interface AABBCollider {
  center: Vec3Tuple;
  halfExtents: Vec3Tuple;
}

export interface CollisionResolution {
  position: Vec3Tuple;
  collided: boolean;
  penetrationDepth: number;
  normal: Vec3Tuple;
}

/**
 * Resolves ground penetration for a foot/wheel/object point.
 */
export function resolvePointGroundCollision(
  pos: Vec3Tuple,
  groundY: number,
  clearanceRadius = 0
): CollisionResolution {
  const minY = groundY + clearanceRadius;
  if (pos[1] < minY) {
    return {
      position: [pos[0], minY, pos[2]],
      collided: true,
      penetrationDepth: minY - pos[1],
      normal: [0, 1, 0],
    };
  }
  return {
    position: [pos[0], pos[1], pos[2]],
    collided: false,
    penetrationDepth: 0,
    normal: [0, 1, 0],
  };
}

/**
 * Resolves horizontal capsule vs AABB penetration cleanly with minimum translation vector.
 */
export function resolveCapsuleAABBCollision(
  capsule: CapsuleCollider,
  box: AABBCollider
): CollisionResolution {
  const closestX = Math.max(
    box.center[0] - box.halfExtents[0],
    Math.min(box.center[0] + box.halfExtents[0], capsule.center[0])
  );
  const closestY = Math.max(
    box.center[1] - box.halfExtents[1],
    Math.min(box.center[1] + box.halfExtents[1], capsule.center[1])
  );
  const closestZ = Math.max(
    box.center[2] - box.halfExtents[2],
    Math.min(box.center[2] + box.halfExtents[2], capsule.center[2])
  );

  // Quick vertical reject
  if (
    closestY > capsule.center[1] + capsule.halfHeight + capsule.radius ||
    closestY < capsule.center[1] - capsule.halfHeight - capsule.radius
  ) {
    return { position: [...capsule.center], collided: false, penetrationDepth: 0, normal: [0, 1, 0] };
  }

  const dx = capsule.center[0] - closestX;
  const dz = capsule.center[2] - closestZ;
  const distSq = dx * dx + dz * dz;
  if (distSq >= capsule.radius * capsule.radius) {
    return { position: [...capsule.center], collided: false, penetrationDepth: 0, normal: [0, 1, 0] };
  }

  const dist = Math.sqrt(distSq);
  const nx = dist > 1e-6 ? dx / dist : 1;
  const nz = dist > 1e-6 ? dz / dist : 0;
  const depth = capsule.radius - dist;
  return {
    position: [capsule.center[0] + nx * depth, capsule.center[1], capsule.center[2] + nz * depth],
    collided: true,
    penetrationDepth: depth,
    normal: [nx, 0, nz],
  };
}

/**
 * Separates two characters so their torsos/shoulders never interpenetrate during interactions.
 */
export function resolveCharacterProximity(
  posA: Vec3Tuple,
  posB: Vec3Tuple,
  minSeparation = 0.62
): { posA: Vec3Tuple; posB: Vec3Tuple; separated: boolean; distance: number } {
  const dx = posB[0] - posA[0];
  const dz = posB[2] - posA[2];
  const dist = Math.hypot(dx, dz);
  if (dist >= minSeparation) {
    return { posA: [...posA], posB: [...posB], separated: false, distance: dist };
  }
  const nx = dist > 1e-6 ? dx / dist : 1;
  const nz = dist > 1e-6 ? dz / dist : 0;
  const push = (minSeparation - dist) * 0.5;
  return {
    posA: [posA[0] - nx * push, posA[1], posA[2] - nz * push],
    posB: [posB[0] + nx * push, posB[1], posB[2] + nz * push],
    separated: true,
    distance: minSeparation,
  };
}

/**
 * Keeps a grasping hand resting cleanly on the exterior surface of an interacted object AABB.
 */
export function resolveHandObjectSurfaceContact(
  handPos: Vec3Tuple,
  objectCenter: Vec3Tuple,
  objectHalfExtents: Vec3Tuple,
  palmPadRadius = 0.028
): CollisionResolution {
  const minX = objectCenter[0] - objectHalfExtents[0] - palmPadRadius;
  const maxX = objectCenter[0] + objectHalfExtents[0] + palmPadRadius;
  const minY = objectCenter[1] - objectHalfExtents[1] - palmPadRadius;
  const maxY = objectCenter[1] + objectHalfExtents[1] + palmPadRadius;
  const minZ = objectCenter[2] - objectHalfExtents[2] - palmPadRadius;
  const maxZ = objectCenter[2] + objectHalfExtents[2] + palmPadRadius;

  const inside =
    handPos[0] > minX &&
    handPos[0] < maxX &&
    handPos[1] > minY &&
    handPos[1] < maxY &&
    handPos[2] > minZ &&
    handPos[2] < maxZ;

  if (!inside) {
    return { position: [...handPos], collided: false, penetrationDepth: 0, normal: [0, 1, 0] };
  }

  // Push out along shallowest axis
  const faces: Array<{ dist: number; pos: Vec3Tuple; norm: Vec3Tuple }> = [
    { dist: handPos[0] - minX, pos: [minX, handPos[1], handPos[2]], norm: [-1, 0, 0] },
    { dist: maxX - handPos[0], pos: [maxX, handPos[1], handPos[2]], norm: [1, 0, 0] },
    { dist: handPos[1] - minY, pos: [handPos[0], minY, handPos[2]], norm: [0, -1, 0] },
    { dist: maxY - handPos[1], pos: [handPos[0], maxY, handPos[2]], norm: [0, 1, 0] },
    { dist: handPos[2] - minZ, pos: [handPos[0], handPos[1], minZ], norm: [0, 0, -1] },
    { dist: maxZ - handPos[2], pos: [handPos[0], handPos[1], maxZ], norm: [0, 0, 1] },
  ];
  faces.sort((a, b) => a.dist - b.dist);
  return {
    position: faces[0].pos,
    collided: true,
    penetrationDepth: faces[0].dist,
    normal: faces[0].norm,
  };
}

/**
 * Analytical deterministic ballistic arc with single/multi-bounce terrain clamping.
 * Used for thrown/dropped props (`throw` / `catch` interactions).
 */
export function resolveBallisticTrajectoryWithBounce(
  origin: Vec3Tuple,
  initialVelocity: Vec3Tuple,
  elapsedSec: number,
  groundYFn: (x: number, z: number) => number = () => 0,
  restitution = 0.35,
  objectRadius = 0.05
): { position: Vec3Tuple; velocity: Vec3Tuple; bounced: boolean; resting: boolean } {
  const t = Math.max(0, elapsedSec);
  let x = origin[0] + initialVelocity[0] * t;
  let z = origin[2] + initialVelocity[2] * t;
  let y = origin[1] + initialVelocity[1] * t - 0.5 * GRAVITY_MPS2 * t * t;
  let vx = initialVelocity[0];
  let vy = initialVelocity[1] - GRAVITY_MPS2 * t;
  let vz = initialVelocity[2];

  const gY = groundYFn(x, z) + objectRadius;
  if (y > gY) {
    return { position: [x, y, z], velocity: [vx, vy, vz], bounced: false, resting: false };
  }

  // Solve first impact time deterministically
  const disc = Math.max(0, initialVelocity[1] * initialVelocity[1] + 2 * GRAVITY_MPS2 * (origin[1] - gY));
  const tImpact = Math.max(0, (initialVelocity[1] + Math.sqrt(disc)) / GRAVITY_MPS2);
  const dtPost = Math.max(0, t - tImpact);
  const impactVy = Math.abs(initialVelocity[1] - GRAVITY_MPS2 * tImpact);
  const bounceVy = impactVy * Math.max(0, Math.min(0.85, restitution));
  const friction = 0.62;

  x = origin[0] + initialVelocity[0] * tImpact + initialVelocity[0] * friction * dtPost;
  z = origin[2] + initialVelocity[2] * tImpact + initialVelocity[2] * friction * dtPost;
  y = gY + bounceVy * dtPost - 0.5 * GRAVITY_MPS2 * dtPost * dtPost;
  vx = initialVelocity[0] * friction;
  vz = initialVelocity[2] * friction;
  vy = bounceVy - GRAVITY_MPS2 * dtPost;

  const resting = y <= gY && Math.abs(vy) < 0.8;
  if (y < gY) {
    y = gY;
    vy = 0;
  }
  return { position: [x, y, z], velocity: [vx, vy, vz], bounced: true, resting };
}

import type React from 'react';
import { useMemo } from 'react';
import * as THREE from 'three';
import type { CutawayPlaneSpec, ScalarTrack } from '../../schema/tech';
import { ClippingPlaneContext } from '../core/materials';
import { applyEasing, lerp } from '../core/prng';

/**
 * Evaluates a ScalarTrack (either constant number or `[start, end]` animated range).
 */
export function evalScalarTrack(
  track: ScalarTrack | undefined,
  progress: number,
  fallback = 0
): number {
  if (track === undefined) return fallback;
  if (typeof track === 'number') return track;
  const t = applyEasing(Math.max(0, Math.min(1, progress)), 'ease-in-out');
  return lerp(track[0], track[1], t);
}

const extrudedPolygonCache = new Map<string, THREE.ExtrudeGeometry>();
const latheCache = new Map<string, THREE.LatheGeometry>();

/**
 * Builds a cached, beveled 2D polygon extruded along Y (thickness) — ideal for swept delta wings,
 * flying-wing planforms (B-2 W-sawtooth), canards, stabilizers, and stealth fuselage chines.
 * Input points are `[x, z]` in planform coordinates; geometry sits centered vertically on Y = 0.
 */
export function getExtrudedPlanformGeometry(
  pointsXZ: Array<[number, number]>,
  thickness: number,
  bevelSize = 0.025,
  bevelThickness = 0.02
): THREE.ExtrudeGeometry {
  const key = `${pointsXZ.map((p) => `${p[0].toFixed(3)},${p[1].toFixed(3)}`).join(';')}|${thickness.toFixed(3)}|${bevelSize.toFixed(3)}|${bevelThickness.toFixed(3)}`;
  const cached = extrudedPolygonCache.get(key);
  if (cached) return cached;

  const shape = new THREE.Shape();
  pointsXZ.forEach(([x, z], idx) => {
    // Shape uses (x, y); after rotateX(Math.PI / 2), shape y maps to +z
    if (idx === 0) shape.moveTo(x, z);
    else shape.lineTo(x, z);
  });
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, thickness),
    bevelEnabled: bevelSize > 0.001,
    bevelThickness,
    bevelSize,
    bevelSegments: 2,
    curveSegments: 8,
  });

  // Rotate so extrusion lies flat in XZ plane, centered vertically on Y = 0
  geo.rotateX(Math.PI / 2);
  geo.translate(0, thickness * 0.5, 0);
  geo.computeVertexNormals();

  extrudedPolygonCache.set(key, geo);
  return geo;
}

/**
 * Builds a cached vertical fin / rudder / tailplane extruded in the YZ plane (centered on X = 0).
 * Input points are `[z, y]` where `-z` is forward (nose) and `+z` is aft (tail).
 */
export function getVerticalFinGeometry(
  pointsZY: Array<[number, number]>,
  thickness: number,
  bevelSize = 0.015
): THREE.ExtrudeGeometry {
  const key = `fin|${pointsZY.map((p) => `${p[0].toFixed(3)},${p[1].toFixed(3)}`).join(';')}|${thickness.toFixed(3)}|${bevelSize.toFixed(3)}`;
  const cached = extrudedPolygonCache.get(key);
  if (cached) return cached;

  const shape = new THREE.Shape();
  pointsZY.forEach(([z, y], idx) => {
    if (idx === 0) shape.moveTo(z, y);
    else shape.lineTo(z, y);
  });
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, thickness),
    bevelEnabled: bevelSize > 0.001,
    bevelThickness: bevelSize * 0.7,
    bevelSize,
    bevelSegments: 2,
  });

  // Rotate so shape X -> +Z, shape Y -> +Y, depth -> X centered at 0
  geo.rotateY(-Math.PI / 2);
  geo.translate(thickness * 0.5, 0, 0);
  geo.computeVertexNormals();

  extrudedPolygonCache.set(key, geo);
  return geo;
}

/**
 * Builds a cached LatheGeometry oriented along the Z axis (nose toward -Z, tail toward +Z).
 * Profile points are `[radius, zPos]` from nose to tail.
 */
export function getFuselageLatheGeometry(
  profileRZ: Array<[number, number]>,
  radialSegments = 20,
  scaleX = 1.0,
  scaleY = 1.0
): THREE.LatheGeometry {
  const key = `lathe|${profileRZ.map((p) => `${p[0].toFixed(3)},${p[1].toFixed(3)}`).join(';')}|${radialSegments}|${scaleX.toFixed(2)}|${scaleY.toFixed(2)}`;
  const cached = latheCache.get(key);
  if (cached) return cached;

  const pts = profileRZ.map(([r, z]) => new THREE.Vector2(Math.max(0.001, r), z));
  const geo = new THREE.LatheGeometry(pts, radialSegments);
  // Lathe revolves around +Y; rotate +90deg around X so +Y becomes +Z
  geo.rotateX(Math.PI / 2);
  if (Math.abs(scaleX - 1) > 0.001 || Math.abs(scaleY - 1) > 0.001) {
    geo.scale(scaleX, scaleY, 1);
  }
  geo.computeVertexNormals();

  latheCache.set(key, geo);
  return geo;
}

/**
 * Declarative Cross-Section / Cutaway Clipping Plane Wrapper (v3.2).
 * Provides a live Three.js `THREE.Plane` via ClippingPlaneContext to all descendant
 * HardSurfaceMesh / GLB Auto-Toon components.
 */
export const CutawayClipGroup: React.FC<{
  cutaway?: CutawayPlaneSpec;
  progress: number;
  children: React.ReactNode;
}> = ({ cutaway, progress, children }) => {
  const enabled = Boolean(cutaway?.enabled);
  const axis = cutaway?.axis ?? 'x';
  const invert = Boolean(cutaway?.invert);
  const offset = cutaway ? evalScalarTrack(cutaway.position, progress, 0) : 0;
  const highlightColor = cutaway?.highlightColor;

  const ctxVal = useMemo(() => {
    if (!enabled) return null;
    const sign = invert ? -1 : 1;
    const normal =
      axis === 'x'
        ? new THREE.Vector3(sign, 0, 0)
        : axis === 'y'
          ? new THREE.Vector3(0, sign, 0)
          : new THREE.Vector3(0, 0, sign);
    const plane = new THREE.Plane(normal, -offset * sign);
    return { planes: [plane], highlightColor };
  }, [enabled, axis, invert, offset, highlightColor]);

  if (!ctxVal) {
    return <>{children}</>;
  }

  return <ClippingPlaneContext.Provider value={ctxVal}>{children}</ClippingPlaneContext.Provider>;
};

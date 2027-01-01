import * as THREE from 'three';
import { computeVertexCurvatureAttribute } from '../ArtDirection/materials/pennerSkinSss';
import type { GarmentLayerSpec } from '../Core/contracts/characterSpec';
import type { BodyProportionsV6 } from './anatomyV6';

/**
 * Resolves the occluded skin region mask from active `garmentLayers` so hidden body
 * triangles can be skipped or suppressed (`R-CHR-11`).
 */
export function resolveBodyMaskRegions(garmentLayers: readonly GarmentLayerSpec[]): Set<string> {
  const masked = new Set<string>();
  for (const layer of garmentLayers) {
    for (const region of layer.bodyMaskRegions ?? []) {
      masked.add(region);
    }
  }
  return masked;
}

/**
 * Generates a surface-conformed tailored tunic/coat shell that follows the character's
 * sloped trapezius, clavicle, chest contour, waist cinch, and flared draped hem (`R-CHR-11`).
 * Eliminates V5's flat rectangular box shoulders!
 */
export function createConformedCoatGeometry(
  spec: BodyProportionsV6,
  hemLengthFactor = 0.58
): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const indices: number[] = [];

  const py = spec.pelvisY;
  const ph = spec.pelvisHeight;
  const tl = spec.torsoLength;
  const radialSegs = 32;
  const stride = radialSegs + 1;
  const seamPairs: Array<[number, number]> = [];

  const stations = [
    { y: py - spec.thighLength * hemLengthFactor, rx: spec.pelvisWidth * 0.74, rz: spec.pelvisDepth * 0.88, cz: -0.008 },
    { y: py - spec.thighLength * hemLengthFactor * 0.5, rx: spec.pelvisWidth * 0.68, rz: spec.pelvisDepth * 0.8, cz: -0.008 },
    { y: py + ph * 0.25, rx: spec.pelvisWidth * 0.62, rz: spec.pelvisDepth * 0.68, cz: -0.01 },
    { y: py + ph * 0.5 + tl * 0.26, rx: spec.waistWidth * 0.59, rz: spec.waistDepth * 0.6, cz: 0.006 },
    { y: py + ph * 0.5 + tl * 0.56, rx: spec.chestWidth * 0.58, rz: spec.chestDepth * 0.59, cz: 0.006 },
    { y: py + ph * 0.5 + tl * 0.78, rx: spec.chestWidth * 0.61, rz: spec.chestDepth * 0.6, cz: -0.004 },
    { y: py + ph * 0.5 + tl * 0.9, rx: spec.shoulderWidth * 0.5, rz: spec.chestDepth * 0.5, cz: -0.006 },
    { y: py + ph * 0.5 + tl * 0.98, rx: spec.neckRadius * 1.48, rz: spec.neckRadius * 1.46, cz: -0.004 },
  ];

  for (let r = 0; r < stations.length; r++) {
    const st = stations[r];
    const v = r / (stations.length - 1);
    for (let s = 0; s <= radialSegs; s++) {
      const u = s / radialSegs;
      const theta = u * Math.PI * 2;
      // Subtle organic cloth drape pleats toward lower hem
      const hemWeight = Math.max(0, 1 - v * 2.1);
      const pleat = hemWeight * Math.sin(theta * 7) * 0.012;
      const x = Math.cos(theta) * (st.rx + pleat);
      const z = st.cz + Math.sin(theta) * (st.rz + pleat);
      pos.push(x, st.y, z);
      uv.push(u, v);
    }
    seamPairs.push([r * stride, r * stride + radialSegs]);
  }

  for (let r = 0; r < stations.length - 1; r++) {
    for (let s = 0; s < radialSegs; s++) {
      const a = r * stride + s;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('uv2', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  // Weld seam normals
  const norm = geo.attributes.normal as THREE.BufferAttribute;
  const na = new THREE.Vector3();
  const nb = new THREE.Vector3();
  for (const [i0, i1] of seamPairs) {
    na.fromBufferAttribute(norm, i0);
    nb.fromBufferAttribute(norm, i1);
    na.add(nb).normalize();
    norm.setXYZ(i0, na.x, na.y, na.z);
    norm.setXYZ(i1, na.x, na.y, na.z);
  }
  norm.needsUpdate = true;

  computeVertexCurvatureAttribute(geo, 0.3);
  return geo;
}

/**
 * Generates a conformed collared shawl/lapel scarf resting cleanly around the neck slope.
 */
export function createConformedCollarGeometry(spec: BodyProportionsV6): THREE.BufferGeometry {
  const torus = new THREE.TorusGeometry(spec.neckRadius * 1.38, spec.neckRadius * 0.42, 14, 28);
  torus.rotateX(Math.PI * 0.5 + 0.14);
  torus.scale(1.12, 0.9, 1.04);
  torus.translate(0, spec.pelvisY + spec.pelvisHeight * 0.5 + spec.torsoLength * 0.98, 0.008);
  torus.setAttribute('uv2', torus.attributes.uv.clone());
  computeVertexCurvatureAttribute(torus, 0.3);
  return torus;
}

/**
 * Generates a contoured leather belt cinched around the exact anatomical waist.
 */
export function createConformedBeltGeometry(spec: BodyProportionsV6): THREE.BufferGeometry {
  const beltH = spec.pelvisHeight * 0.34;
  const geo = new THREE.CylinderGeometry(
    spec.waistWidth * 0.625,
    spec.waistWidth * 0.64,
    beltH,
    32,
    1,
    false
  );
  geo.scale(1.0, 1.0, (spec.waistDepth * 1.08) / Math.max(0.01, spec.waistWidth));
  geo.translate(0, spec.pelvisY + spec.pelvisHeight * 0.5 + spec.torsoLength * 0.24, 0.006);
  geo.setAttribute('uv2', geo.attributes.uv.clone());
  computeVertexCurvatureAttribute(geo, 0.35);
  return geo;
}

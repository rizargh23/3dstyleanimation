import * as THREE from 'three';
import { computeVertexCurvatureAttribute } from '../../ArtDirection/materials/pennerSkinSss';
import type { BodyProportionsV6 } from '../anatomyV6';

function smoothBump(dx: number, dy: number, sx: number, sy: number): number {
  return Math.exp(-((dx / sx) ** 2 + (dy / sy) ** 2));
}

/**
 * Builds an anatomically sculpted 3D human head mesh (`56×42`) with:
 * - Balanced cranial vault, gentle temple narrowing, realistic rounded-square jawline
 * - Recessed orbital eye sockets, supraorbital brow ridge, zygomatic cheekbones
 * - Defined 3D nasal bridge, tip, and alae (nostril wings)
 * - Subtle sculpted mouth mount & philtrum groove
 *
 * When `isPlain === true`, keeps the smooth anatomical cranium/jaw/chin silhouette
 * with **zero** facial features (pure generic `'plain'` mode).
 */
export function createSculptedHeadGeometry(
  spec: BodyProportionsV6,
  isPlain = false
): THREE.BufferGeometry {
  const w = spec.headWidth;
  const h = spec.headHeight;
  const d = spec.headDepth;
  const isMasc = spec.sexPresentation > 0.55;

  const geo = new THREE.SphereGeometry(0.5, 56, 42);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i); // -0.5..0.5
    const uy = pos.getY(i);
    const uz = pos.getZ(i);
    const nx = ux * 2; // -1..1
    const ny = uy * 2;
    const nz = uz * 2;

    let x = ux * w;
    let y = uy * h;
    let z = uz * d;

    // 1. Cranial vault fullness (upper rear skull)
    if (ny > 0.05 && nz < 0.35) {
      const vault = Math.sin(Math.min(1, ny) * Math.PI * 0.88);
      z -= vault * d * 0.09;
      x *= 1 + vault * 0.055;
    }

    // 2. Forehead slight flatness & gentle temple narrowing
    if (ny > 0.16 && ny < 0.72 && nz > 0.0) {
      x *= 0.96;
      if (nz > 0.5) {
        z -= smoothBump(nx, ny - 0.42, 0.52, 0.25) * d * 0.025;
      }
    }

    // 3. Realistic human jawline & chin (avoid pointy alien-egg taper!)
    if (ny < -0.02) {
      const jt = Math.min(1, (-ny - 0.02) / 0.98);
      // Gentler jaw taper keeps mandible natural and human
      const jawTaper = isMasc ? 0.22 : 0.28;
      x *= 1 - jt ** 1.75 * jawTaper;
      if (nz > -0.2) {
        // Mandibular gonial corner prominence (ear-to-chin jaw angle)
        const gonial = smoothBump(Math.abs(nx) - 0.58, ny + 0.42, 0.26, 0.24);
        x += Math.sign(nx) * gonial * w * (isMasc ? 0.075 : 0.042);
        z += gonial * d * 0.03;
        // Rounded-flat chin mental protuberance (widens chin tip slightly)
        const chin = smoothBump(nx, ny + 0.82, 0.34, 0.16);
        z += chin * d * (isMasc ? 0.085 : 0.06);
        y += Math.max(0, -ny - 0.86) * h * 0.12;
      } else {
        // Clean under-jaw tuck into neck
        z *= 1 - jt * 0.34;
      }
    }

    if (!isPlain && nz > 0.12) {
      const frontMask = Math.min(1, (nz - 0.12) / 0.42);
      const absNx = Math.abs(nx);

      // 4. Orbital eye sockets (recessed cavities aligned cleanly with EyeV6 placement)
      const socket = smoothBump(absNx - 0.36, ny - 0.11, 0.22, 0.145);
      z -= socket * d * 0.11 * frontMask;

      // 5. Supraorbital brow ridge
      const brow = smoothBump(absNx - 0.3, ny - 0.29, 0.34, 0.08);
      z += brow * d * (isMasc ? 0.055 : 0.032) * frontMask;

      // 6. Zygomatic cheekbones (adds realistic mid-face breadth & light planes)
      const cheek = smoothBump(absNx - 0.46, ny + 0.06, 0.26, 0.16);
      z += cheek * d * 0.065 * frontMask;
      x += Math.sign(nx) * cheek * w * 0.04 * frontMask;

      // 7. Sculpted 3D Nose (refined bridge + rounded tip + defined alae wings)
      const noseBridge = smoothBump(nx, ny - 0.03, 0.095, 0.22);
      const noseTip = smoothBump(nx, ny + 0.16, 0.115, 0.085);
      const noseAla = smoothBump(absNx - 0.125, ny + 0.19, 0.08, 0.055);
      z += (noseBridge * 0.085 + noseTip * 0.145 + noseAla * 0.062) * d * frontMask;
      // Under-nose septum recess
      const underNose = smoothBump(nx, ny + 0.275, 0.13, 0.035);
      z -= underNose * d * 0.042 * frontMask;

      // 8. Subtle anatomical mouth barrel mound (supports curved 3D lip tubes cleanly without burying them)
      const mouthBarrel = smoothBump(nx, ny + 0.44, 0.32, 0.14);
      z += mouthBarrel * d * 0.02 * frontMask;
      const philtrum = smoothBump(nx, ny + 0.33, 0.055, 0.055);
      z -= philtrum * d * 0.018 * frontMask;

      // Seeded micro-asymmetry for organic realism
      x += spec.asymmetry.noseOffsetX * noseTip;
      x += spec.asymmetry.jawBiasX * Math.max(0, -ny);
    }

    y += h * 0.01;
    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  geo.setAttribute('uv2', geo.attributes.uv.clone());
  computeVertexCurvatureAttribute(geo, 0.34);
  return geo;
}

/**
 * Generates a sculpted hairline-trimmed cranial hair volume that sits cleanly
 * **above** the forehead & eyebrows, tapers neatly at the temples/sideburns,
 * and drapes softly over the occipital back of the skull (zero forehead/eye overlap!).
 */
export function createSculptedHairGeometry(spec: BodyProportionsV6): THREE.BufferGeometry {
  const w = spec.headWidth * 1.1;
  const h = spec.headHeight * 1.07;
  const d = spec.headDepth * 1.12;

  const geo = new THREE.SphereGeometry(0.5, 44, 32);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i);
    const uy = pos.getY(i);
    const uz = pos.getZ(i);
    const nx = ux * 2;
    const ny = uy * 2;
    const nz = uz * 2;
    const absNx = Math.abs(nx);

    // Dynamic curved hairline threshold: high across forehead (+0.42), drops smoothly over temples,
    // and sweeps low at the occipital nape (-0.58) so zero skin pokes through the back.
    const frontFactor = Math.max(0, Math.min(1, (nz + 0.25) / 1.0));
    const sideFactor = Math.max(0, Math.min(1, (absNx - 0.48) / 0.46));
    const foreheadLine = 0.42 - sideFactor * 0.4;
    const backLine = -0.58;
    const cutY = THREE.MathUtils.lerp(backLine, foreheadLine, frontFactor * frontFactor);

    let x = ux * w;
    let y = uy * h;
    let z = uz * d;

    // Rounded natural cranial silhouette covering the entire scalp with clean clearance
    if (ny > 0.1) {
      x *= 1 + Math.sin(Math.min(1, ny) * Math.PI) * 0.04;
    }
    if (nz < -0.15) {
      z -= Math.min(1, (-nz - 0.15) / 0.85) * d * 0.055;
    }

    if (ny < cutY) {
      const pull = cutY - ny;
      y = cutY * 0.5 * h + pull * 0.015 * h;
      const tuck = Math.min(0.92, 1 - pull * 0.12);
      x *= Math.max(0.76, tuck);
      z *= Math.max(0.74, tuck);
    } else {
      const ridge = Math.sin(Math.atan2(nx, nz + 0.001) * 18) * 0.005;
      x *= 1 + ridge;
      z *= 1 + ridge;
    }

    y += h * 0.025;
    z -= d * 0.02;
    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  geo.setAttribute('uv2', geo.attributes.uv.clone());
  return geo;
}

/**
 * Generates a sculpted 3D anatomical ear contour (helix + concha cup + lobe).
 */
export function createSculptedEarGeometry(spec: BodyProportionsV6): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.5, 16, 14);
  const pos = geo.attributes.position;
  const ew = spec.headWidth * 0.12;
  const eh = spec.headHeight * 0.25;
  const ed = spec.headDepth * 0.14;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i) * ew;
    const y = pos.getY(i) * eh;
    let z = pos.getZ(i) * ed;
    const ny = pos.getY(i) * 2;
    if (ny < 0) x *= 0.85;
    if (pos.getZ(i) > 0) z *= 0.72;
    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  geo.setAttribute('uv2', geo.attributes.uv.clone());
  computeVertexCurvatureAttribute(geo, 0.3);
  return geo;
}

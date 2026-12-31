import type React from 'react';
import { useMemo } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { CharacterReference3D, FacialSpec } from '../../schema/rig';
import {
  getDistanceOutlineMaterial,
  getStylizedToonMaterial,
  getToonGradientMap,
  OutlinedRoundedBox,
  useLightingMood,
} from '../core/materials';
import {
  type BodyProportionSpec,
  computeHeadScaleForAnatomy,
} from './anatomy';
import {
  getCharacterFacialTexture,
  getSharedFacialPlaneGeometry,
  type ResolvedFaceState,
} from './FacialDecal';
import { BeardMesh3D, HeadgearMesh } from './Headgear';
import { HEAD_PROPORTION_SCALE, RIG_DIMENSIONS } from './rigConfig';
import type { SkinToneSpec } from './skinTones';

let cachedSoftOvalHeadGeo: THREE.BufferGeometry | null = null;
const cachedRealisticHeadGeos = new Map<string, THREE.BufferGeometry>();

/**
 * Generates a cached Balanced Soft-Oval Tapered Head Geometry (v3.3: 0.44 x 0.52 x 0.43, ratio 1 : 1.182):
 * - Gently tapers toward the chin while preserving stylized chunky cheeks
 * - Keeps a wide quasi-planar front face so enlarged 512x512 facial decals map cleanly without clipping
 * - Recomputes smoothed vertex normals so the inverted-hull outline is crisp & unbroken
 */
export function getSoftOvalHeadGeometry(): THREE.BufferGeometry {
  if (cachedSoftOvalHeadGeo) return cachedSoftOvalHeadGeo;

  const [w, h, d] = RIG_DIMENSIONS.headSize;
  const geo = new RoundedBoxGeometry(w, h, d, 5, RIG_DIMENSIONS.headBevelRadius);
  const pos = geo.attributes.position;
  const halfH = h * 0.5;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);

    const ny = y / halfH; // -1 (chin) .. +1 (crown)

    // Soft chin tapering (y < 0 narrows gently to ~0.85x width & ~0.92x depth)
    if (ny < 0) {
      const chinT = Math.min(1, -ny);
      const chinCurve = chinT * chinT;
      x *= 1 - chinCurve * 0.15;
      z *= 1 - chinCurve * 0.08;
    } else {
      // Subtle rounded crown taper at very top so silhouette reads soft-oval
      const crownT = Math.max(0, (ny - 0.38) / 0.62);
      const crownCurve = crownT * crownT;
      x *= 1 - crownCurve * 0.07;
      z *= 1 - crownCurve * 0.055;
    }

    // Keep wide front face planar around eye/brow/mouth region for distortion-free enlarged decal
    if (z > d * 0.4 && Math.abs(x) < w * 0.4 && ny > -0.7 && ny < 0.7) {
      z = Math.min(z, d * 0.495);
    }

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  cachedSoftOvalHeadGeo = geo;
  return geo;
}

/**
 * Generates an anatomically sculpted cranium + cheekbone + jawline + chin head geometry (v5.0).
 * Keeps the front plane smooth & distortion-free for both `faceless` (blank) and `facial` (decal) modes.
 */
export function getRealisticHeadGeometry(spec: BodyProportionSpec): THREE.BufferGeometry {
  const key = `${spec.headWidth.toFixed(4)}x${spec.headHeight.toFixed(4)}x${spec.headDepth.toFixed(4)}x${spec.sex}`;
  const cached = cachedRealisticHeadGeos.get(key);
  if (cached) return cached;

  const w = spec.headWidth;
  const h = spec.headHeight;
  const d = spec.headDepth;
  const isFemale = spec.sex === 'female';

  const geo = new THREE.SphereGeometry(0.5, 24, 20);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i) * w;
    const y = pos.getY(i) * h;
    let z = pos.getZ(i) * d;

    const ny = (pos.getY(i)) * 2; // -1 (chin) .. +1 (crown)
    const nz = pos.getZ(i) * 2; // -1 (occiput) .. +1 (face)

    // Cranial vault fullness at upper-back skull
    if (ny > 0.1 && nz < 0.25) {
      const vault = Math.sin(Math.min(1, ny) * Math.PI * 0.85);
      z -= vault * d * 0.055;
      x *= 1 + vault * 0.03;
    }

    // Jawline & chin taper below cheekbone level (ny < -0.15)
    if (ny < -0.1) {
      const jawT = Math.min(1, (-ny - 0.1) / 0.9);
      const jawPower = isFemale ? 0.34 : 0.24;
      x *= 1 - jawT * jawT * jawPower;
      if (nz > 0) {
        // Subtle forward chin projection
        z += (1 - Math.abs(ny + 0.85) * 1.4) * Math.max(0, 1 - Math.abs(x) / (w * 0.35)) * d * 0.04;
      } else {
        // Clean under-jaw tuck into neck
        z *= 1 - jawT * 0.24;
      }
    }

    // Subtle brow ridge & zygomatic cheekbones (only in realistic facial geometry, smooth in silhouette)
    if (nz > 0.35 && ny > -0.25 && ny < 0.32) {
      const cheekMask = Math.exp(-(((ny + 0.02) / 0.22) ** 2)) * (1 - Math.exp(-((x / (w * 0.22)) ** 2)));
      z += cheekMask * d * 0.025;
      // Flatten face front plane slightly so 512px decal wraps seamlessly without skew
      const frontFlat = Math.min(1, (nz - 0.35) / 0.65);
      z = THREE.MathUtils.lerp(z, Math.min(z, d * 0.495), frontFlat * 0.32);
    }

    // Gentle temple narrowing
    if (ny > 0.12 && ny < 0.55 && nz > 0.0) {
      x *= 0.965;
    }

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  cachedRealisticHeadGeos.set(key, geo);
  return geo;
}

/**
 * Soft-Oval (v3.3 legacy) OR Anatomically Sculpted (v5.0 realistic) Character Head
 * + Ears + Dual-Policy Face (`faceless` / `facial`) + Headgear.
 */
export const HeadAndFace: React.FC<{
  character: CharacterReference3D;
  skin: SkinToneSpec;
  effectiveFacialSpec?: FacialSpec;
  faceState?: ResolvedFaceState;
  anatomy?: BodyProportionSpec;
  /** Optional override for local vertical head offset relative to parent neck group */
  offsetY?: number;
}> = ({ character, skin, effectiveFacialSpec, faceState, anatomy, offsetY }) => {
  const mood = useLightingMood();
  const isRealistic = anatomy?.profile === 'realistic-v5';

  const headGeo = useMemo(
    () => (isRealistic && anatomy ? getRealisticHeadGeometry(anatomy) : getSoftOvalHeadGeometry()),
    [isRealistic, anatomy]
  );
  const gradientMap = useMemo(() => getToonGradientMap(), []);
  const facialPlaneGeo = useMemo(() => getSharedFacialPlaneGeometry(), []);

  const headMat = useMemo(
    () =>
      getStylizedToonMaterial({
        color: skin.baseHex,
        mood,
        shadowTintOverride: skin.shadowTint,
        shadowStrengthOverride: skin.shadowStrength,
        highlightClamp: skin.highlightClamp,
        rimIntensityScale: isRealistic ? 0.52 : 0.72,
      }),
    [skin, mood, isRealistic]
  );

  const headOutlineMat = useMemo(
    () =>
      getDistanceOutlineMaterial(
        isRealistic ? 0.0042 : 0.0145,
        mood.outlineColor,
        mood.fogColor,
        mood.fogNear,
        mood.fogFar
      ),
    [isRealistic, mood.outlineColor, mood.fogColor, mood.fogNear, mood.fogFar]
  );

  const faceTexture =
    character.headMode === 'facial' && effectiveFacialSpec && faceState
      ? getCharacterFacialTexture(character.characterId, effectiveFacialSpec, skin, faceState)
      : null;

  const hideEars =
    character.headgear === 'headwrap-desert' || character.headgear === 'headscarf-draped';

  const headScale = anatomy ? computeHeadScaleForAnatomy(anatomy) : HEAD_PROPORTION_SCALE;
  const resolvedOffsetY =
    offsetY ?? (isRealistic && anatomy ? anatomy.headOffsetY : RIG_DIMENSIONS.headOffsetY);

  const decalScale: [number, number, number] =
    isRealistic && anatomy
      ? [
          (anatomy.headWidth * 0.86) / RIG_DIMENSIONS.facialDecalPlaneSize[0],
          (anatomy.headHeight * 0.82) / RIG_DIMENSIONS.facialDecalPlaneSize[1],
          1,
        ]
      : [1, 1, 1];
  const decalPosZ =
    isRealistic && anatomy ? anatomy.headDepth * 0.492 : RIG_DIMENSIONS.facialDecalOffsetZ;
  const decalPosY = isRealistic && anatomy ? anatomy.headHeight * 0.02 : RIG_DIMENSIONS.facialDecalOffsetY;

  const earSize: [number, number, number] =
    isRealistic && anatomy
      ? [anatomy.headWidth * 0.145, anatomy.headHeight * 0.25, anatomy.headDepth * 0.16]
      : RIG_DIMENSIONS.earSize;
  const earOffsetX =
    isRealistic && anatomy ? anatomy.headWidth * 0.49 : RIG_DIMENSIONS.earOffsetX;
  const earOffsetY =
    isRealistic && anatomy ? -anatomy.headHeight * 0.04 : RIG_DIMENSIONS.earOffsetY;
  const earOffsetZ =
    isRealistic && anatomy ? -anatomy.headDepth * 0.03 : RIG_DIMENSIONS.earOffsetZ;
  const earBevel = isRealistic && anatomy ? earSize[0] * 0.42 : RIG_DIMENSIONS.earBevelRadius;
  const earOutline = isRealistic ? 0.0028 : 0.01;

  // Subtle anatomical nasal ridge strictly for Mode B ('facial') on realistic heads
  const showNoseRidge = isRealistic && character.headMode === 'facial' && anatomy;

  return (
    <group position={[0, resolvedOffsetY, 0]}>
      {/* Sculpted Head Mesh + Distance-Attenuated Smooth-Normal Outline */}
      <mesh geometry={headGeo} material={headMat} castShadow receiveShadow />
      <mesh geometry={headGeo} material={headOutlineMat} />

      {/* Minimalist Anatomical Ears synchronized with SkinToneSpec */}
      {!hideEars ? (
        <>
          <OutlinedRoundedBox
            args={earSize}
            radius={earBevel}
            color={skin.baseHex}
            shadowTintOverride={skin.shadowTint}
            shadowStrengthOverride={skin.shadowStrength}
            highlightClamp={skin.highlightClamp}
            position={[-earOffsetX, earOffsetY, earOffsetZ]}
            outlineThickness={earOutline}
          />
          <OutlinedRoundedBox
            args={earSize}
            radius={earBevel}
            color={skin.baseHex}
            shadowTintOverride={skin.shadowTint}
            shadowStrengthOverride={skin.shadowStrength}
            highlightClamp={skin.highlightClamp}
            position={[earOffsetX, earOffsetY, earOffsetZ]}
            outlineThickness={earOutline}
          />
        </>
      ) : null}

      {/* Mode B (Facial): High-DPI 512x512 Lit Toon Decal + Subtle Nose Bridge + Scaled 3D Beard */}
      {character.headMode === 'facial' && faceTexture ? (
        <>
          <mesh
            geometry={facialPlaneGeo}
            position={[0, decalPosY, decalPosZ]}
            scale={decalScale}
          >
            <meshToonMaterial
              map={faceTexture}
              gradientMap={gradientMap}
              transparent
              alphaTest={0.04}
              depthWrite={false}
              polygonOffset
              polygonOffsetFactor={-2}
            />
          </mesh>
          {showNoseRidge ? (
            <OutlinedRoundedBox
              args={[anatomy.headWidth * 0.115, anatomy.headHeight * 0.155, anatomy.headDepth * 0.1]}
              radius={anatomy.headWidth * 0.045}
              color={skin.baseHex}
              shadowTintOverride={skin.shadowTint}
              shadowStrengthOverride={skin.shadowStrength}
              highlightClamp={skin.highlightClamp}
              position={[0, -anatomy.headHeight * 0.025, anatomy.headDepth * 0.49]}
              rotation={[0.24, 0, 0]}
              outlineThickness={0.0018}
            />
          ) : null}
          <group scale={headScale}>
            <BeardMesh3D
              beard={effectiveFacialSpec?.beard}
              color={effectiveFacialSpec?.beardColor ?? effectiveFacialSpec?.eyebrowColor ?? '#2A201B'}
            />
          </group>
        </>
      ) : null}

      <group scale={headScale}>
        <HeadgearMesh
          type={character.headgear}
          color={character.headgearColor}
          accentColor={character.headgearAccentColor}
        />
      </group>
    </group>
  );
};

import type React from 'react';
import { useMemo } from 'react';
import type * as THREE from 'three';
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
  getCharacterFacialTexture,
  getSharedFacialPlaneGeometry,
  type ResolvedFaceState,
} from './FacialDecal';
import { BeardMesh3D, HeadgearMesh } from './Headgear';
import { RIG_DIMENSIONS } from './rigConfig';
import type { SkinToneSpec } from './skinTones';

let cachedSoftOvalHeadGeo: THREE.BufferGeometry | null = null;

/**
 * Generates a cached Soft-Oval Tapered Head Geometry (width : height = 1 : 1.20):
 * - Gently tapers toward the chin while preserving stylized chunky cheeks
 * - Keeps the front face quasi-planar so Mode B 512x512 facial decals map cleanly
 * - Recomputes smoothed vertex normals so the inverted-hull outline is crisp & unbroken
 */
export function getSoftOvalHeadGeometry(): THREE.BufferGeometry {
  if (cachedSoftOvalHeadGeo) return cachedSoftOvalHeadGeo;

  const [w, h, d] = RIG_DIMENSIONS.headSize;
  const geo = new RoundedBoxGeometry(w, h, d, 5, 0.145);
  const pos = geo.attributes.position;
  const halfH = h * 0.5;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);

    const ny = y / halfH; // -1 (chin) .. +1 (crown)

    // Soft chin tapering (y < 0 narrows gently to ~0.83x width & ~0.90x depth)
    if (ny < 0) {
      const chinT = Math.min(1, -ny);
      const chinCurve = chinT * chinT;
      x *= 1 - chinCurve * 0.17;
      z *= 1 - chinCurve * 0.1;
    } else {
      // Subtle rounded crown taper at very top so silhouette reads soft-oval
      const crownT = Math.max(0, (ny - 0.35) / 0.65);
      const crownCurve = crownT * crownT;
      x *= 1 - crownCurve * 0.08;
      z *= 1 - crownCurve * 0.06;
    }

    // Keep front face planar around eye/mouth region for distortion-free decal
    if (z > d * 0.42 && Math.abs(x) < w * 0.34 && ny > -0.65 && ny < 0.65) {
      z = Math.min(z, d * 0.495);
    }

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  cachedSoftOvalHeadGeo = geo;
  return geo;
}

/**
 * Soft-Oval Character Head + Minimalist Ears + Dual-Policy Face (`faceless` / `facial`) + Headgear.
 */
export const HeadAndFace: React.FC<{
  character: CharacterReference3D;
  skin: SkinToneSpec;
  effectiveFacialSpec?: FacialSpec;
  faceState?: ResolvedFaceState;
}> = ({ character, skin, effectiveFacialSpec, faceState }) => {
  const mood = useLightingMood();
  const headGeo = useMemo(() => getSoftOvalHeadGeometry(), []);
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
        rimIntensityScale: 0.72,
      }),
    [skin, mood]
  );

  const headOutlineMat = useMemo(
    () =>
      getDistanceOutlineMaterial(
        0.0145,
        mood.outlineColor,
        mood.fogColor,
        mood.fogNear,
        mood.fogFar
      ),
    [mood.outlineColor, mood.fogColor, mood.fogNear, mood.fogFar]
  );

  const faceTexture =
    character.headMode === 'facial' && effectiveFacialSpec && faceState
      ? getCharacterFacialTexture(character.characterId, effectiveFacialSpec, skin, faceState)
      : null;

  const hideEars =
    character.headgear === 'headwrap-desert' || character.headgear === 'headscarf-draped';

  return (
    <group position={[0, RIG_DIMENSIONS.headOffsetY, 0]}>
      {/* Soft-Oval Sculpted Head Mesh + Smooth-Normal Outline */}
      <mesh geometry={headGeo} material={headMat} castShadow receiveShadow />
      <mesh geometry={headGeo} material={headOutlineMat} />

      {/* Minimalist Stylized Ears synchronized with SkinToneSpec */}
      {!hideEars ? (
        <>
          <OutlinedRoundedBox
            args={[0.075, 0.145, 0.085]}
            radius={0.032}
            color={skin.baseHex}
            shadowTintOverride={skin.shadowTint}
            shadowStrengthOverride={skin.shadowStrength}
            highlightClamp={skin.highlightClamp}
            position={[-RIG_DIMENSIONS.earOffsetX, RIG_DIMENSIONS.earOffsetY, RIG_DIMENSIONS.earOffsetZ]}
            outlineThickness={0.011}
          />
          <OutlinedRoundedBox
            args={[0.075, 0.145, 0.085]}
            radius={0.032}
            color={skin.baseHex}
            shadowTintOverride={skin.shadowTint}
            shadowStrengthOverride={skin.shadowStrength}
            highlightClamp={skin.highlightClamp}
            position={[RIG_DIMENSIONS.earOffsetX, RIG_DIMENSIONS.earOffsetY, RIG_DIMENSIONS.earOffsetZ]}
            outlineThickness={0.011}
          />
        </>
      ) : null}

      {/* Mode B (Facial): High-DPI 512x512 Lit Toon Decal + Sculpted 3D Beard */}
      {character.headMode === 'facial' && faceTexture ? (
        <>
          <mesh
            geometry={facialPlaneGeo}
            position={[0, 0.015, RIG_DIMENSIONS.facialDecalOffsetZ]}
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
          <BeardMesh3D
            beard={effectiveFacialSpec?.beard}
            color={effectiveFacialSpec?.beardColor ?? effectiveFacialSpec?.eyebrowColor ?? '#2A201B'}
          />
        </>
      ) : null}

      <HeadgearMesh
        type={character.headgear}
        color={character.headgearColor}
        accentColor={character.headgearAccentColor}
      />
    </group>
  );
};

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
import { HEAD_PROPORTION_SCALE, RIG_DIMENSIONS } from './rigConfig';
import type { SkinToneSpec } from './skinTones';

let cachedSoftOvalHeadGeo: THREE.BufferGeometry | null = null;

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

      {/* Minimalist Stylized Ears synchronized with SkinToneSpec & balanced head scale */}
      {!hideEars ? (
        <>
          <OutlinedRoundedBox
            args={RIG_DIMENSIONS.earSize}
            radius={RIG_DIMENSIONS.earBevelRadius}
            color={skin.baseHex}
            shadowTintOverride={skin.shadowTint}
            shadowStrengthOverride={skin.shadowStrength}
            highlightClamp={skin.highlightClamp}
            position={[-RIG_DIMENSIONS.earOffsetX, RIG_DIMENSIONS.earOffsetY, RIG_DIMENSIONS.earOffsetZ]}
            outlineThickness={0.01}
          />
          <OutlinedRoundedBox
            args={RIG_DIMENSIONS.earSize}
            radius={RIG_DIMENSIONS.earBevelRadius}
            color={skin.baseHex}
            shadowTintOverride={skin.shadowTint}
            shadowStrengthOverride={skin.shadowStrength}
            highlightClamp={skin.highlightClamp}
            position={[RIG_DIMENSIONS.earOffsetX, RIG_DIMENSIONS.earOffsetY, RIG_DIMENSIONS.earOffsetZ]}
            outlineThickness={0.01}
          />
        </>
      ) : null}

      {/* Mode B (Facial): High-DPI 512x512 Lit Toon Decal + Proportionally Scaled 3D Beard */}
      {character.headMode === 'facial' && faceTexture ? (
        <>
          <mesh
            geometry={facialPlaneGeo}
            position={[0, RIG_DIMENSIONS.facialDecalOffsetY, RIG_DIMENSIONS.facialDecalOffsetZ]}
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
          <group scale={HEAD_PROPORTION_SCALE}>
            <BeardMesh3D
              beard={effectiveFacialSpec?.beard}
              color={effectiveFacialSpec?.beardColor ?? effectiveFacialSpec?.eyebrowColor ?? '#2A201B'}
            />
          </group>
        </>
      ) : null}

      <group scale={HEAD_PROPORTION_SCALE}>
        <HeadgearMesh
          type={character.headgear}
          color={character.headgearColor}
          accentColor={character.headgearAccentColor}
        />
      </group>
    </group>
  );
};

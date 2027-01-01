import type React from 'react';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import {
  createPresetMaterialProfile,
  createV6Material,
} from '../ArtDirection/materials/materialFactory';
import { resolveStyleProfile } from '../ArtDirection/styleProfiles';
import type { CharacterSpec } from '../Core/contracts/characterSpec';
import type { FacialPose } from '../Core/contracts/facial';
import { resolveAnatomyV6, selectCharacterLod } from './anatomyV6';
import {
  createConformedBeltGeometry,
  createConformedCollarGeometry,
  createConformedCoatGeometry,
} from './garmentLayers';
import {
  createAnatomicalBodyGeometry,
  createSculptedFootGeometry,
} from './proceduralBodySculpt';
import { buildHumanoidSkeletonV6 } from './skeletonV6';

export interface CharacterV6Props {
  spec: CharacterSpec;
  position?: [number, number, number];
  rotationY?: number;
  skinColor?: string;
  garmentColor?: string;
  trouserColor?: string;
  bootColor?: string;
  collarColor?: string;
  hairColor?: string;
  irisColor?: string;
  cameraDistanceM?: number;
  /** Optional custom head element (e.g. Stage 5 `<HeadV6 />`); falls back to sculpted cranium. */
  headNode?: React.ReactNode;
  facialPose?: FacialPose;
  hemLengthFactor?: number;
}

/**
 * Engine3D V6 Universal Hero Character Component (`R-CHR-01..12`).
 * - ANSUR II exact-sum grounded proportions (`soles at y = 0`)
 * - 73-bone `humanoid-v6` skeleton
 * - Landmark-sculpted `SkinnedMesh` body (welded seam normals + `aCurvature`)
 * - Conformed Charlie-sheen wool/linen garment layers (zero box shoulders!)
 * - Penner skin SSS LUT + pebbled leather belt/boots
 * - Zero toon ramps or inverted-hull outlines in `expressive-cinematic-realism`.
 */
export const CharacterV6: React.FC<CharacterV6Props> = ({
  spec,
  position = [0, 0, 0],
  rotationY = 0,
  skinColor = '#CF9574',
  garmentColor = '#34495E',
  trouserColor = '#2A2D34',
  bootColor = '#3B281E',
  collarColor = '#6E322C',
  cameraDistanceM = 3.2,
  headNode,
  hemLengthFactor = 0.56,
}) => {
  const style = useMemo(() => resolveStyleProfile(spec.styleProfile), [spec.styleProfile]);
  const lod = selectCharacterLod(cameraDistanceM, spec.lodPolicy);

  const anatomy = useMemo(
    () => resolveAnatomyV6(spec.body, spec.face.asymmetrySeed, spec.face.asymmetryStrength),
    [spec.body, spec.face.asymmetrySeed, spec.face.asymmetryStrength]
  );

  const built = useMemo(() => buildHumanoidSkeletonV6(anatomy), [anatomy]);

  const bodyGeo = useMemo(
    () => createAnatomicalBodyGeometry(anatomy, built.boneIndexMap, lod),
    [anatomy, built.boneIndexMap, lod]
  );
  const footGeo = useMemo(() => createSculptedFootGeometry(anatomy), [anatomy]);
  const coatGeo = useMemo(
    () => createConformedCoatGeometry(anatomy, hemLengthFactor),
    [anatomy, hemLengthFactor]
  );
  const collarGeo = useMemo(() => createConformedCollarGeometry(anatomy), [anatomy]);
  const beltGeo = useMemo(() => createConformedBeltGeometry(anatomy), [anatomy]);

  const materials = useMemo(() => {
    const skinMat = createV6Material(
      createPresetMaterialProfile('skin', skinColor, { id: `chr-skin-${spec.id}`, seed: 101 }),
      style,
      { textureSize: 256, hasVertexCurvature: true, regionalSkinTint: true }
    );
    const garmentMat = createV6Material(
      createPresetMaterialProfile('cloth', garmentColor, {
        id: `chr-coat-${spec.id}`,
        seed: 202,
        repeat: [7, 7],
      }),
      style,
      { textureSize: 256, hasVertexCurvature: true }
    );
    const trouserMat = createV6Material(
      createPresetMaterialProfile('cloth', trouserColor, {
        id: `chr-trouser-${spec.id}`,
        seed: 303,
        repeat: [6, 8],
      }),
      style,
      { textureSize: 256, hasVertexCurvature: true }
    );
    const collarMat = createV6Material(
      createPresetMaterialProfile('cloth', collarColor, {
        id: `chr-collar-${spec.id}`,
        seed: 404,
        repeat: [6, 4],
      }),
      style,
      { textureSize: 256, hasVertexCurvature: true }
    );
    const leatherMat = createV6Material(
      createPresetMaterialProfile('leather', bootColor, {
        id: `chr-leather-${spec.id}`,
        seed: 505,
        weathering: { wearAmount: 0.35, dirtAmount: 0.25, wetness: 0, heightContrast: 0.5 },
      }),
      style,
      { textureSize: 256, hasVertexCurvature: true }
    );
    return { skinMat, garmentMat, trouserMat, collarMat, leatherMat };
  }, [spec.id, skinColor, garmentColor, trouserColor, collarColor, bootColor, style]);

  const skinnedBody = useMemo(() => {
    const mesh = new THREE.SkinnedMesh(bodyGeo, [
      materials.garmentMat,
      materials.skinMat,
      materials.trouserMat,
      materials.garmentMat,
    ]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.add(built.rootBone);
    mesh.bind(built.skeleton);
    mesh.frustumCulled = false;
    return mesh;
  }, [bodyGeo, materials, built]);

  useEffect(() => {
    return () => {
      bodyGeo.dispose();
      footGeo.dispose();
      coatGeo.dispose();
      collarGeo.dispose();
      beltGeo.dispose();
      built.skeleton.dispose();
    };
  }, [bodyGeo, footGeo, coatGeo, collarGeo, beltGeo, built]);

  const shoulderY =
    anatomy.pelvisY + anatomy.pelvisHeight * 0.5 + anatomy.torsoLength * 0.9;
  const wristY = shoulderY - anatomy.upperArmLength - anatomy.forearmLength;
  const headCenterY =
    anatomy.pelvisY +
    anatomy.pelvisHeight * 0.5 +
    anatomy.torsoLength +
    anatomy.neckLength +
    anatomy.headHeight * 0.48;

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Unified Anatomical 73-Bone SkinnedMesh Body */}
      <primitive object={skinnedBody} />

      {/* Conformed Draped Coat / Tunic, Collar & Leather Belt */}
      <mesh geometry={coatGeo} material={materials.garmentMat} castShadow receiveShadow />
      <mesh geometry={collarGeo} material={materials.collarMat} castShadow receiveShadow />
      <mesh geometry={beltGeo} material={materials.leatherMat} castShadow receiveShadow />

      {/* Organic Sculpted Feet (grounded cleanly at y = 0) */}
      {([-1, 1] as const).map((s) => (
        <mesh
          key={`foot-${s}`}
          geometry={footGeo}
          material={materials.leatherMat}
          position={[s * anatomy.hipOffsetX * 0.86, 0, 0]}
          castShadow
          receiveShadow
        />
      ))}

      {/* Organic Tapered Hands & Fingers */}
      {([-1, 1] as const).map((s) => {
        const handX = s * anatomy.shoulderWidth * 0.525;
        const hw = anatomy.handWidth;
        const hl = anatomy.handLength;
        return (
          <group key={`hand-${s}`} position={[handX, wristY, 0.008]}>
            {/* Sculpted Palm */}
            <mesh position={[0, -hl * 0.24, 0]} scale={[hw * 0.88, hl * 0.56, hw * 0.34]} material={materials.skinMat} castShadow>
              <sphereGeometry args={[0.5, 16, 12]} />
            </mesh>
            {/* 4 Tapered Fingers (seamless knuckle overlap) */}
            {[-0.3, -0.1, 0.1, 0.3].map((fx, fi) => {
              const fLen = hl * (fi === 1 ? 0.45 : fi === 2 ? 0.43 : fi === 0 ? 0.39 : 0.32);
              return (
                <mesh
                  key={`f-${fi}`}
                  position={[fx * hw, -hl * 0.42 - fLen * 0.34, 0.004]}
                  rotation={[0.12, 0, 0]}
                  material={materials.skinMat}
                  castShadow
                >
                  <capsuleGeometry args={[hw * 0.09, Math.max(0.014, fLen * 0.6), 5, 8]} />
                </mesh>
              );
            })}
            {/* Opposable Thumb */}
            <mesh
              position={[-s * hw * 0.38, -hl * 0.24, hw * 0.16]}
              rotation={[0.32, 0, s * 0.5]}
              material={materials.skinMat}
              castShadow
            >
              <capsuleGeometry args={[hw * 0.1, hl * 0.2, 5, 8]} />
            </mesh>
          </group>
        );
      })}

      {/* Head Slot (Stage 5 HeadV6, or smooth sculpted fallback cranium) */}
      <group position={[0, headCenterY, 0.012]}>
        {headNode ?? (
          <mesh scale={[anatomy.headWidth, anatomy.headHeight, anatomy.headDepth]} material={materials.skinMat} castShadow receiveShadow>
            <sphereGeometry args={[0.5, 28, 22]} />
          </mesh>
        )}
      </group>
    </group>
  );
};

import type React from 'react';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import {
  createPresetMaterialProfile,
  createV6Material,
} from '../../ArtDirection/materials/materialFactory';
import { resolveStyleProfile } from '../../ArtDirection/styleProfiles';
import type { FacialPose } from '../../Core/contracts/facial';
import type { HeadFaceMode } from '../../Core/contracts/types';
import { shaderPatchPipeline } from '../../Core/shader/shaderPatchPipeline';
import type { BodyProportionsV6 } from '../anatomyV6';
import { createRefractiveEyeMaterial, createTearlineMaterial } from './eyeShader';
import {
  createSculptedEarGeometry,
  createSculptedHairGeometry,
  createSculptedHeadGeometry,
} from './sculptedHeadMesh';
import { createFacialWrinklePatchHook, type WrinkleUniformBag } from './wrinkleOverlay';

export interface HeadV6Props {
  anatomy: BodyProportionsV6;
  mode?: HeadFaceMode;
  styleProfileId?: string;
  skinColor?: string;
  hairColor?: string;
  browColor?: string;
  irisColor?: string;
  pose?: FacialPose;
  idSeed?: string;
}

/**
 * Generates an organic curved 3D eyebrow arch sitting cleanly over the supraorbital ridge.
 * Built along `CatmullRomCurve3` so the inner head, mid peak, and outer tail flex seamlessly with FACS.
 */
function buildBrowGeometry(
  side: -1 | 1,
  w: number,
  h: number,
  d: number,
  innerLift: number,
  midLift: number,
  outerLift: number,
  innerPinch: number
): THREE.BufferGeometry {
  const xIn = side * (w * 0.068 - innerPinch * w * 0.018);
  const xMid = side * w * 0.19;
  const xOut = side * w * 0.305;

  const yBase = h * 0.15;
  const p0 = new THREE.Vector3(xIn, yBase + innerLift, d * 0.478);
  const p1 = new THREE.Vector3(side * w * 0.13, yBase + 0.014 * h + (innerLift + midLift) * 0.52, d * 0.476);
  const p2 = new THREE.Vector3(xMid, yBase + 0.024 * h + midLift, d * 0.452);
  const p3 = new THREE.Vector3(xOut, yBase + 0.002 * h + outerLift, d * 0.39);

  const curve = new THREE.CatmullRomCurve3([p0, p1, p2, p3]);
  const geo = new THREE.TubeGeometry(curve, 14, h * 0.0145, 7, false);
  // Subtle natural brow thickness taper from inner glabella toward outer tail
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = Math.min(1, Math.floor(i / 8) / 14);
    const center = curve.getPointAt(t);
    const scaleY = THREE.MathUtils.lerp(1.18, 0.48, t * t);
    const scaleZ = THREE.MathUtils.lerp(0.82, 0.55, t);
    pos.setXYZ(
      i,
      pos.getX(i),
      center.y + (pos.getY(i) - center.y) * scaleY,
      center.z + (pos.getZ(i) - center.z) * scaleZ
    );
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a continuous curved 3D lip contour (`upper` with cupid's bow or fuller `lower` lip)
 * driven smoothly by smile, frown, jaw open, funnel, pucker, and stretch morph weights.
 */
function buildLipTubeGeometry(
  isUpper: boolean,
  w: number,
  h: number,
  d: number,
  mouthWidth: number,
  openHalfH: number,
  cornerTiltL: number,
  cornerTiltR: number,
  pucker: number
): THREE.BufferGeometry {
  const halfW = mouthWidth * 0.5;
  const bow = isUpper ? h * 0.0055 : 0;
  const centerY = isUpper ? openHalfH + h * 0.004 : -openHalfH - h * 0.008;
  const edgeWrapZ = -halfW * 0.42;
  const poutZ = pucker * d * 0.025 + (isUpper ? d * 0.006 : d * 0.009);

  const pts = [
    new THREE.Vector3(-halfW, cornerTiltR * h * 0.036, edgeWrapZ),
    new THREE.Vector3(-halfW * 0.52, centerY * 0.65 + cornerTiltR * h * 0.015, edgeWrapZ * 0.25 + poutZ * 0.6),
    new THREE.Vector3(-halfW * 0.16, centerY + bow, poutZ),
    new THREE.Vector3(0, centerY - bow * 0.65, poutZ * 1.05),
    new THREE.Vector3(halfW * 0.16, centerY + bow, poutZ),
    new THREE.Vector3(halfW * 0.52, centerY * 0.65 + cornerTiltL * h * 0.015, edgeWrapZ * 0.25 + poutZ * 0.6),
    new THREE.Vector3(halfW, cornerTiltL * h * 0.036, edgeWrapZ),
  ];

  const curve = new THREE.CatmullRomCurve3(pts);
  const baseRadius = isUpper ? h * 0.018 : h * 0.023;
  const geo = new THREE.TubeGeometry(curve, 22, baseRadius, 8, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const t = Math.min(1, Math.floor(i / 9) / 22);
    const center = curve.getPointAt(t);
    const taper = Math.sin(t * Math.PI) ** 0.62;
    const s = 0.25 + 0.85 * taper;
    pos.setXYZ(
      i,
      pos.getX(i),
      center.y + (pos.getY(i) - center.y) * s * (isUpper ? 0.92 : 1.05),
      center.z + (pos.getZ(i) - center.z) * s * 0.82
    );
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Engine3D V6 Hybrid 3D Sculpted Head (`R-FAC-01`, `R-FAC-07..11`, `R-FAC-13..14`):
 * - Real orbital eye sockets, brow ridge, cheekbones, 3D nose, lips, ears & strong human jaw
 * - Hairline-trimmed sculpted cranial hair (exposes forehead & brows cleanly!)
 * - Physically based refractive cornea eyes (`IOR 1.376`) catching live HDR/IBL pinpoint highlights
 * - Curved tracking 3D upper & lower lashlines + wet tearline meniscus
 * - Continuous curved 3D eyebrows (`TubeGeometry`) & cupid's bow lips driven directly by FACS AUs
 * - Region-masked facial tension wrinkle normal blending (updated via uniforms, zero recompile)
 * - Clean generic `'plain'` mode (zero client-specific editorial rules).
 */
export const HeadV6: React.FC<HeadV6Props> = ({
  anatomy,
  mode = 'hybrid-3d',
  styleProfileId = 'expressive-cinematic-realism',
  skinColor = '#CF9574',
  hairColor = '#2E2119',
  browColor,
  irisColor = '#4D3A2A',
  pose,
  idSeed = 'head-v6',
}) => {
  const isPlain = mode === 'plain';
  const style = useMemo(() => resolveStyleProfile(styleProfileId), [styleProfileId]);
  const w = anatomy.headWidth;
  const h = anatomy.headHeight;
  const d = anatomy.headDepth;

  const headGeo = useMemo(() => createSculptedHeadGeometry(anatomy, isPlain), [anatomy, isPlain]);
  const hairGeo = useMemo(() => createSculptedHairGeometry(anatomy), [anatomy]);
  const earGeo = useMemo(() => createSculptedEarGeometry(anatomy), [anatomy]);
  const wrinkleUniformsRef = useRef<WrinkleUniformBag | null>(null);

  const skinMat = useMemo(() => {
    const mat = createV6Material(
      createPresetMaterialProfile('skin', skinColor, { id: `head-skin-${idSeed}`, seed: 303 }),
      style,
      { textureSize: 256, hasVertexCurvature: true, regionalSkinTint: true }
    );
    if (!isPlain) {
      shaderPatchPipeline.register(
        mat,
        createFacialWrinklePatchHook(
          {
            forehead: 0,
            glabella: 0,
            crowsFeetL: 0,
            crowsFeetR: 0,
            nasolabialL: 0,
            nasolabialR: 0,
            noseBridge: 0,
            chin: 0,
          },
          (bag) => {
            wrinkleUniformsRef.current = bag;
          }
        )
      );
    }
    return mat;
  }, [skinColor, idSeed, style, isPlain]);

  const hairMat = useMemo(() => {
    const mat = createV6Material(
      createPresetMaterialProfile('hair', hairColor, {
        id: `head-hair-${idSeed}`,
        seed: 404,
        roughness: 0.62,
        repeat: [5, 3],
      }),
      style,
      { textureSize: 256, hasVertexCurvature: false }
    );
    mat.envMapIntensity = 0.55;
    return mat;
  }, [hairColor, idSeed, style]);

  const browMat = useMemo(() => {
    const mat = createV6Material(
      createPresetMaterialProfile('hair', browColor ?? hairColor, {
        id: `head-brow-${idSeed}`,
        roughness: 0.72,
        seed: 505,
      }),
      style,
      { textureSize: 128, hasVertexCurvature: false }
    );
    mat.envMapIntensity = 0.35;
    return mat;
  }, [browColor, hairColor, idSeed, style]);

  const lashMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color('#191310'),
        roughness: 0.78,
        metalness: 0.0,
      }),
    []
  );

  const lipMat = useMemo(
    () =>
      createV6Material(
        createPresetMaterialProfile(
          'skin',
          new THREE.Color(skinColor).lerp(new THREE.Color('#843130'), 0.58).getStyle(),
          { id: `head-lip-${idSeed}`, roughness: 0.42, seed: 606 }
        ),
        style,
        { textureSize: 128, hasVertexCurvature: false }
      ),
    [skinColor, idSeed, style]
  );

  const eyeMat = useMemo(() => createRefractiveEyeMaterial(irisColor, 0.45), [irisColor]);
  const tearMat = useMemo(() => createTearlineMaterial(), []);

  // Extract facial drivers cleanly from FacialPose
  const m = pose?.morphs ?? {};
  const b = pose?.bones;
  const eyeRadius = w * 0.095;
  const eyeX = w * 0.185;
  const eyeY = h * 0.055;
  const eyeZ = d * 0.358;

  const jawOpen = m.jawOpen ?? 0;
  const smileL = m.mouthSmileLeft ?? 0;
  const smileR = m.mouthSmileRight ?? 0;
  const frownL = m.mouthFrownLeft ?? 0;
  const frownR = m.mouthFrownRight ?? 0;
  const press = ((m.mouthPressLeft ?? 0) + (m.mouthPressRight ?? 0)) * 0.5;
  const stretch = ((m.mouthStretchLeft ?? 0) + (m.mouthStretchRight ?? 0)) * 0.5;
  const funnel = m.mouthFunnel ?? 0;
  const pucker = m.mouthPucker ?? 0;

  const browIn = m.browInnerUp ?? 0;
  const browDownL = m.browDownLeft ?? 0;
  const browDownR = m.browDownRight ?? 0;
  const browOutL = m.browOuterUpLeft ?? 0;
  const browOutR = m.browOuterUpRight ?? 0;

  const mouthWidth =
    w * (0.31 + stretch * 0.08 + (smileL + smileR) * 0.042 - funnel * 0.1 - pucker * 0.11 - press * 0.025);
  const mouthCenterY = -h * 0.215 - jawOpen * h * 0.02;
  const openHalfH = Math.max(0.001, jawOpen * h * 0.045 + funnel * h * 0.015 - press * h * 0.004);
  const mouthCornerTiltL = (smileL - frownL) * 0.72;
  const mouthCornerTiltR = (smileR - frownR) * 0.72;

  const browGeoL = useMemo(
    () =>
      buildBrowGeometry(
        1,
        w,
        h,
        d,
        (browIn - browDownL * 1.15) * h * 0.036,
        (browIn * 0.35 + browOutL * 0.5 - browDownL * 0.72) * h * 0.032,
        (browOutL * 0.9 - browDownL * 0.28) * h * 0.03,
        browDownL
      ),
    [w, h, d, browIn, browDownL, browOutL]
  );
  const browGeoR = useMemo(
    () =>
      buildBrowGeometry(
        -1,
        w,
        h,
        d,
        (browIn - browDownR * 1.15) * h * 0.036,
        (browIn * 0.35 + browOutR * 0.5 - browDownR * 0.72) * h * 0.032,
        (browOutR * 0.9 - browDownR * 0.28) * h * 0.03,
        browDownR
      ),
    [w, h, d, browIn, browDownR, browOutR]
  );

  const upperLipGeo = useMemo(
    () => buildLipTubeGeometry(true, w, h, d, mouthWidth, openHalfH, mouthCornerTiltL, mouthCornerTiltR, pucker),
    [w, h, d, mouthWidth, openHalfH, mouthCornerTiltL, mouthCornerTiltR, pucker]
  );
  const lowerLipGeo = useMemo(
    () => buildLipTubeGeometry(false, w, h, d, mouthWidth, openHalfH, mouthCornerTiltL, mouthCornerTiltR, pucker),
    [w, h, d, mouthWidth, openHalfH, mouthCornerTiltL, mouthCornerTiltR, pucker]
  );

  useLayoutEffect(() => {
    const wBag = wrinkleUniformsRef.current;
    if (wBag && pose?.wrinkles) {
      wBag.uWrkForehead.value = pose.wrinkles.forehead;
      wBag.uWrkGlabella.value = pose.wrinkles.glabella;
      wBag.uWrkCrows.value = (pose.wrinkles.crowsFeetL + pose.wrinkles.crowsFeetR) * 0.5;
      wBag.uWrkNaso.value = (pose.wrinkles.nasolabialL + pose.wrinkles.nasolabialR) * 0.5;
    }
    const eBag = eyeMat.userData.v6EyeUniforms as { uPupilDilation?: { value: number } } | undefined;
    if (eBag?.uPupilDilation) {
      eBag.uPupilDilation.value = pose?.pupilDilation ?? 0.45;
    }
  }, [eyeMat, pose?.wrinkles, pose?.pupilDilation]);

  useEffect(() => {
    return () => {
      headGeo.dispose();
      hairGeo.dispose();
      earGeo.dispose();
      browGeoL.dispose();
      browGeoR.dispose();
      upperLipGeo.dispose();
      lowerLipGeo.dispose();
      skinMat.dispose();
      hairMat.dispose();
      browMat.dispose();
      lashMat.dispose();
      lipMat.dispose();
      eyeMat.dispose();
      tearMat.dispose();
    };
  }, [
    headGeo,
    hairGeo,
    earGeo,
    browGeoL,
    browGeoR,
    upperLipGeo,
    lowerLipGeo,
    skinMat,
    hairMat,
    browMat,
    lashMat,
    lipMat,
    eyeMat,
    tearMat,
  ]);

  return (
    <group>
      {/* Sculpted Anatomical Cranium / Face Mesh */}
      <mesh geometry={headGeo} material={skinMat} castShadow receiveShadow />

      {/* Sculpted 3D Ears */}
      {([-1, 1] as const).map((s) => (
        <mesh
          key={`ear-${s}`}
          geometry={earGeo}
          material={skinMat}
          position={[s * w * 0.495, -h * 0.015, -d * 0.04]}
          rotation={[0, s * (0.28 + anatomy.asymmetry.earYawRad), -s * 0.12]}
          castShadow
        />
      ))}

      {/* Hairline-Trimmed Sculpted Cranial Hair (forehead & brows completely unobstructed!) */}
      <mesh geometry={hairGeo} material={hairMat} castShadow receiveShadow />

      {/* Facial Features (strictly suppressed in generic 'plain' mode) */}
      {!isPlain ? (
        <>
          {/* Physically Based Refractive Eyeballs + Tracking Eyelids + Lashline + Tearline */}
          {([-1, 1] as const).map((s) => {
            const isLeft = s > 0;
            const yaw = isLeft ? (b?.eyeLeftYawRad ?? 0) : (b?.eyeRightYawRad ?? 0);
            const pitch = isLeft ? (b?.eyeLeftPitchRad ?? 0) : (b?.eyeRightPitchRad ?? 0);
            const lidUp = isLeft ? (b?.lidUpperLeftRad ?? 0) : (b?.lidUpperRightRad ?? 0);
            const lidLo = isLeft ? (b?.lidLowerLeftRad ?? 0) : (b?.lidLowerRightRad ?? 0);
            return (
              <group key={`eye-${s}`} position={[s * eyeX, eyeY, eyeZ]}>
                {/* Eyeball oriented with iris disc facing +Z */}
                <group rotation={[pitch, yaw - Math.PI * 0.5, 0]}>
                  <mesh material={eyeMat}>
                    <sphereGeometry args={[eyeRadius, 32, 22]} />
                  </mesh>
                </group>
                {/* Thin Upper Tracking Eyelid Hood */}
                <group rotation={[-0.74 + lidUp * 1.12, 0, 0]}>
                  <mesh material={skinMat} scale={[1.07, 1.07, 1.07]}>
                    <sphereGeometry args={[eyeRadius, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
                  </mesh>
                  {/* Crisp Dark Upper Eyelash Rim */}
                  <mesh material={lashMat} rotation={[Math.PI * 0.5, 0, 0]}>
                    <torusGeometry args={[eyeRadius * 1.06, eyeRadius * 0.068, 6, 20, Math.PI]} />
                  </mesh>
                </group>
                {/* Thin Lower Tracking Eyelid Rim */}
                <group rotation={[0.78 - lidLo * 0.68, 0, 0]}>
                  <mesh material={skinMat} scale={[1.06, 1.06, 1.06]}>
                    <sphereGeometry args={[eyeRadius, 24, 12, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5]} />
                  </mesh>
                </group>
                {/* Wet Tearline / Meniscus Glint Ribbon */}
                <mesh
                  material={tearMat}
                  position={[0, -eyeRadius * 0.44, eyeRadius * 0.88]}
                  rotation={[0.25, 0, 0]}
                >
                  <torusGeometry args={[eyeRadius * 0.72, eyeRadius * 0.04, 6, 16, Math.PI * 0.65]} />
                </mesh>
              </group>
            );
          })}

          {/* Curved 3D Articulated Eyebrows (TubeGeometry along supraorbital ridge) */}
          <mesh geometry={browGeoL} material={browMat} castShadow />
          <mesh geometry={browGeoR} material={browMat} castShadow />

          {/* Sculpted 3D Mouth Interior + Teeth + Continuous Curved Upper & Lower Lips */}
          <group position={[0, mouthCenterY, d * 0.478]}>
            {/* Recessed Dark Oral Cavity */}
            {openHalfH > h * 0.004 || jawOpen > 0.06 ? (
              <mesh
                position={[0, 0, -d * 0.008]}
                scale={[mouthWidth * 0.8, Math.max(h * 0.02, openHalfH * 2.05), d * 0.036]}
              >
                <sphereGeometry args={[0.5, 16, 12]} />
                <meshStandardMaterial color="#1F0909" roughness={0.95} metalness={0.0} />
              </mesh>
            ) : null}
            {/* Subtle Upper Teeth Strip on smiles / open mouth */}
            {jawOpen > 0.14 || smileL + smileR > 0.9 ? (
              <mesh
                position={[0, openHalfH * 0.48, 0.001]}
                scale={[mouthWidth * 0.58, Math.max(0.004, h * 0.017), d * 0.02]}
              >
                <boxGeometry args={[1, 1, 1]} />
                <meshStandardMaterial color="#EAE3D5" roughness={0.32} metalness={0.0} />
              </mesh>
            ) : null}
            {/* Continuous Curved Upper & Lower Lips */}
            <mesh geometry={upperLipGeo} material={lipMat} />
            <mesh geometry={lowerLipGeo} material={lipMat} />
          </group>
        </>
      ) : null}
    </group>
  );
};

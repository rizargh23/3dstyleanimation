import type React from 'react';
import { useEffect, useLayoutEffect, useMemo } from 'react';
import * as THREE from 'three';
import type {
  ActionTrackClip,
  CharacterActionType,
  CharacterReference3D,
  ExpressionCue,
  FacialExpression,
  FacialSpec,
  PropType,
  VisemeCue,
} from '../../schema/rig';
import {
  blendPoses,
  computeCharacterPose,
  computeFootSyncedTime,
  computeLookAtAngles,
  evaluateActionTrack,
  layerPoses,
} from '../core/animations';
import {
  ContactShadowDisc,
  getDistanceOutlineMaterial,
  getStylizedToonMaterial,
  OutlinedCapsule,
  OutlinedCylinder,
  OutlinedRoundedBox,
  OutlinedSphere,
  useLightingMood,
} from '../core/materials';
import { V5_OUTLINE_CALIBRATION } from '../core/organicMaterials';
import { clamp, phaseFromId } from '../core/prng';
import {
  evaluateHumanLocomotion,
  type LocomotionState,
  solveWeightAndBalance,
} from '../locomotion';
import { evaluateSecondarySpringMotion } from '../physics/secondaryMotion';
import { solveFullBodyIK } from '../rigging/ikSolvers';
import {
  computeLocalBoneAnchors,
  type HumanoidBoneId,
} from '../rigging/skeleton';
import {
  applyBonePoseToSkeleton,
  ArticulatedHandMesh,
  createSkinnedHumanoid,
  type HandGripPose,
} from '../rigging/skinning';
import {
  type BodyProportionSpec,
  resolveBodyProportions,
} from './anatomy';
import { resolveFacialState } from './FacialDecal';
import { HandPropMesh } from './HandProps';
import { HeadAndFace } from './HeadAndFace';
import {
  CONTACT_SHADOW_CHARACTER,
  LIMB_DIMENSIONS,
  RIG_DIMENSIONS,
  ZERO_POS,
} from './rigConfig';
import { resolveSkinTone } from './skinTones';
import {
  BackAccessoryMesh,
  PelvisOutfitMesh,
  resolveBackAccessory,
  resolveOutfitStyle,
  resolveSleeveStyle,
  TorsoOutfitMesh,
} from './WardrobeMeshes';

export interface CharacterRigProps {
  character: CharacterReference3D;
  action: CharacterActionType;
  upperBodyAction?: CharacterActionType;
  transitionFromAction?: CharacterActionType;
  transitionWeight?: number;
  timeSec: number;
  phaseOffset?: number;
  distanceTraveled?: number;
  position?: [number, number, number];
  rotationY?: number;
  lookAtTarget?: [number, number, number];
  rightProp?: PropType;
  leftProp?: PropType;
  expressionOverride?: FacialExpression;
  /** v3.4 Mid-scene deterministic expression transitions (facial headMode only) */
  expressionCues?: ExpressionCue[];
  speakingOverride?: boolean;
  /** v3.4 Explicit [startSec, endSec] windows when the character's mouth animates */
  speakingWindows?: Array<[number, number]>;
  /** v4.0 Explicit multi-clip action timeline with smooth cross-fades & upper-body layering */
  actionTrack?: ActionTrackClip[];
  /** v4.0 Explicit timed viseme cues for synchronized mouth shapes */
  visemeCues?: VisemeCue[];
  showContactShadow?: boolean;
  /** v3.5 Optional environmental wind intensity (0 = calm, 1 = brisk gale, 1.5+ = blizzard) */
  windStrength?: number;
  /** v5.0 Optional biomechanical locomotion state override (realistic-v5 profile) */
  locomotionState?: LocomotionState;
  /** v5.0 Optional world-space left/right hand IK targets */
  leftHandTarget?: [number, number, number];
  rightHandTarget?: [number, number, number];
  /** v5.0 Optional articulated hand grip pose */
  leftHandGrip?: HandGripPose;
  rightHandGrip?: HandGripPose;
  /** v5.0 Optional terrain height sampler for foot ground-contact IK */
  terrainHeightFn?: (x: number, z: number) => number;
  /** v5.0 Optional terrain normal sampler for foot slope alignment */
  terrainNormalFn?: (x: number, z: number) => [number, number, number];
  /** v5.0 Optional finite-state progress (0..1) for jump/land/turn/sit/stand-up */
  stateProgress?: number;
  /** v5.0 Optional linear acceleration (m/s^2) driving balance lean & secondary motion */
  linearAccel?: number;
  /** v5.0 Optional angular yaw velocity (rad/s) driving turn banking */
  angularVel?: number;
  /** v5.0 Optional environmental wind direction XZ unit vector */
  windDirXZ?: [number, number];
  /** v5.0 Optional override for proportion profile (defaults to character.proportionProfile ?? 'realistic-v5') */
  proportionProfileOverride?: 'realistic-v5' | 'stylized-v3';
}

function mapActionToLocomotion(action: CharacterActionType): LocomotionState | null {
  switch (action) {
    case 'walk':
    case 'formationMarch':
      return 'walk';
    case 'run':
      return 'run';
    case 'climbSlope':
      return 'walk-slope';
    case 'sitIdle':
    case 'sitWrite':
      return 'sit';
    case 'standUp':
      return 'stand-up';
    case 'turn':
      return 'turn';
    default:
      return null;
  }
}

function qEuler(x: number, y: number, z: number): THREE.Quaternion {
  return new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'XYZ')).normalize();
}

/**
 * V5.0 Realistic Anatomical Humanoid Rig (Hierarchical Skeleton + Smooth SkinnedMesh + IK + Wardrobe + Dual-Policy Head).
 */
const RealisticCharacterRigV5: React.FC<{
  props: CharacterRigProps;
  anatomy: BodyProportionSpec;
  effectivePhase: number;
  skin: ReturnType<typeof resolveSkinTone>;
  outfitStyle: ReturnType<typeof resolveOutfitStyle>;
  backAccessory: ReturnType<typeof resolveBackAccessory>;
  sleeveStyle: ReturnType<typeof resolveSleeveStyle>;
  effectiveFacialSpec?: FacialSpec;
  faceState?: ReturnType<typeof resolveFacialState>;
  activeRightProp: PropType;
  activeLeftProp: PropType;
}> = ({
  props,
  anatomy,
  effectivePhase,
  skin,
  outfitStyle,
  backAccessory,
  sleeveStyle,
  effectiveFacialSpec,
  faceState,
  activeRightProp,
  activeLeftProp,
}) => {
  const {
    character,
    action,
    timeSec,
    distanceTraveled,
    position = ZERO_POS,
    rotationY = 0,
    lookAtTarget,
    showContactShadow = true,
    windStrength = 0,
    windDirXZ = [0, -1],
    locomotionState,
    leftHandTarget,
    rightHandTarget,
    leftHandGrip = 'relaxed',
    rightHandGrip = 'relaxed',
    terrainHeightFn,
    terrainNormalFn,
    stateProgress,
    linearAccel = 0,
    angularVel = 0,
  } = props;

  const mood = useLightingMood();
  const scale = character.scale ?? 1.0;
  const shoulderW = character.shoulderWidthScale ?? 1.0;
  const isAlpine = outfitStyle === 'alpine-parka';

  // Build deterministic 4-material SkinnedMesh body + thin skinned outline once per anatomy/color set
  const bodyMaterials = useMemo(
    () => [
      // Group 0: torso
      getStylizedToonMaterial({
        color: character.tunicColor,
        mood,
        rimIntensityScale: 0.45,
      }),
      // Group 1: neck (skin tone)
      getStylizedToonMaterial({
        color: skin.baseHex,
        mood,
        shadowTintOverride: skin.shadowTint,
        shadowStrengthOverride: skin.shadowStrength,
        highlightClamp: skin.highlightClamp,
        rimIntensityScale: 0.52,
      }),
      // Group 2: legs (trouser color)
      getStylizedToonMaterial({
        color: character.trouserColor,
        mood,
        rimIntensityScale: 0.4,
      }),
      // Group 3: arms (sleeve color)
      getStylizedToonMaterial({
        color: sleeveStyle.upperColor,
        mood,
        rimIntensityScale: 0.45,
      }),
    ],
    [character.tunicColor, character.trouserColor, sleeveStyle.upperColor, skin, mood]
  );

  const bodyOutlineMat = useMemo(
    () =>
      getDistanceOutlineMaterial(
        V5_OUTLINE_CALIBRATION.realisticLimbOutlineThickness,
        mood.outlineColor,
        mood.fogColor,
        mood.fogNear,
        mood.fogFar
      ),
    [mood.outlineColor, mood.fogColor, mood.fogNear, mood.fogFar]
  );

  const skinnedBundle = useMemo(
    () => createSkinnedHumanoid(anatomy, bodyMaterials, bodyOutlineMat),
    [anatomy, bodyMaterials, bodyOutlineMat]
  );

  useEffect(() => {
    return () => {
      skinnedBundle.dispose();
    };
  }, [skinnedBundle]);

  // Evaluate legacy action pose for expressive upper-body / storytelling actions
  const locoTime = computeFootSyncedTime(action, distanceTraveled, timeSec);
  const hasActionTrack = Boolean(props.actionTrack && props.actionTrack.length > 0);
  let legacyPose = hasActionTrack
    ? evaluateActionTrack(props.actionTrack, action, timeSec, effectivePhase, windStrength)
    : computeCharacterPose(action, locoTime, effectivePhase, windStrength);

  if (!hasActionTrack && props.transitionFromAction && (props.transitionWeight ?? 1) < 1) {
    const prevPose = computeCharacterPose(
      props.transitionFromAction,
      timeSec,
      effectivePhase,
      windStrength
    );
    legacyPose = blendPoses(prevPose, legacyPose, props.transitionWeight ?? 1);
  }
  if (props.upperBodyAction) {
    const upperPose = computeCharacterPose(props.upperBodyAction, timeSec, effectivePhase, windStrength);
    legacyPose = layerPoses(legacyPose, upperPose);
  }

  // Evaluate V5 biomechanical locomotion + balance solver
  const resolvedLocoState = locomotionState ?? mapActionToLocomotion(action) ?? 'idle';
  const rawLoco = evaluateHumanLocomotion({
    state: resolvedLocoState,
    anatomy,
    timeSec: timeSec + effectivePhase * 0.35,
    distanceTraveled,
    terrainHeightFn,
    stateProgress,
    yaw: rotationY,
  });
  const balanced = solveWeightAndBalance(
    rawLoco,
    linearAccel,
    angularVel,
    rawLoco.speedMps,
    anatomy
  );
  const loco = balanced.pose;

  // Deterministic spring-damper secondary motion for cape/back-pack/cloth
  const secondary = evaluateSecondarySpringMotion(
    backAccessory === 'cloak-draped' ? 'cape' : backAccessory === 'none' ? 'cloth-hem' : 'bag',
    timeSec,
    windStrength,
    windDirXZ,
    loco.acceleration,
    effectivePhase
  );

  // Transform world-space IK/gaze targets accurately into character-local space (undo position, scale, rotationY)
  const toLocalTarget = (worldPt: [number, number, number]): [number, number, number] => {
    const invS = scale > 1e-4 ? 1 / scale : 1;
    const dx = (worldPt[0] - position[0]) * invS;
    const dy = (worldPt[1] - position[1]) * invS;
    const dz = (worldPt[2] - position[2]) * invS;
    const cosY = Math.cos(rotationY);
    const sinY = Math.sin(rotationY);
    return [dx * cosY - dz * sinY, dy, dx * sinY + dz * cosY];
  };

  const localLeftHand = leftHandTarget ? toLocalTarget(leftHandTarget) : undefined;
  const localRightHand = rightHandTarget ? toLocalTarget(rightHandTarget) : undefined;

  const pelvisPosLocal: [number, number, number] = [
    loco.pelvisOffset[0],
    anatomy.pelvisY + loco.pelvisOffset[1],
    loco.pelvisOffset[2],
  ];

  const ik = solveFullBodyIK({
    pelvisPos: pelvisPosLocal,
    characterYaw: 0,
    hipOffsetX: anatomy.hipOffsetX,
    shoulderOffsetX: anatomy.shoulderWidth * 0.5,
    shoulderOffsetY: anatomy.shoulderOffsetY,
    thighLen: anatomy.thighLength,
    shinLen: anatomy.calfLength,
    ankleHeight: anatomy.ankleHeight,
    upperArmLen: anatomy.upperArmLength,
    forearmLen: anatomy.forearmLength,
    leftFootTarget: [loco.leftFoot.position[0], loco.leftFoot.position[1] + anatomy.ankleHeight, loco.leftFoot.position[2]],
    rightFootTarget: [loco.rightFoot.position[0], loco.rightFoot.position[1] + anatomy.ankleHeight, loco.rightFoot.position[2]],
    leftHandTarget: localLeftHand,
    rightHandTarget: localRightHand,
    lookAtTarget: lookAtTarget ? toLocalTarget(lookAtTarget) : undefined,
    terrainHeightFn: terrainHeightFn
      ? (x, z) => terrainHeightFn(position[0] + x, position[2] + z) - position[1]
      : undefined,
    terrainNormalFn: terrainNormalFn
      ? (x, z) => terrainNormalFn(position[0] + x, position[2] + z)
      : undefined,
  });

  // Derive local bone quaternions from IK + locomotion + expressive legacy upper-body actions
  const useLegacyUpper =
    !locomotionState &&
    !localLeftHand &&
    !localRightHand &&
    !mapActionToLocomotion(action) &&
    action !== 'idle';

  const boneRotations = useMemo<Partial<Record<HumanoidBoneId, THREE.Quaternion>>>(() => {
    const pelvQ = loco.pelvisQuat.clone();
    const pelvInv = pelvQ.clone().invert();
    const torsoInv = pelvQ
      .clone()
      .multiply(loco.spineLowerQuat)
      .multiply(loco.spineMidQuat)
      .multiply(loco.chestQuat)
      .invert();

    const thighLQ = pelvInv.clone().multiply(ik.leftFoot.ik.upperQuat).normalize();
    const shinLQ = ik.leftFoot.ik.upperQuat.clone().invert().multiply(ik.leftFoot.ik.lowerQuat).normalize();
    const ankleLQ = qEuler(loco.leftFoot.pitch, 0, loco.leftFoot.roll);

    const thighRQ = pelvInv.clone().multiply(ik.rightFoot.ik.upperQuat).normalize();
    const shinRQ = ik.rightFoot.ik.upperQuat.clone().invert().multiply(ik.rightFoot.ik.lowerQuat).normalize();
    const ankleRQ = qEuler(loco.rightFoot.pitch, 0, loco.rightFoot.roll);

    const lUpperQ = ik.leftArm
      ? torsoInv.clone().multiply(ik.leftArm.ik.upperQuat).normalize()
      : useLegacyUpper
        ? qEuler(legacyPose.leftShoulder[0], legacyPose.leftShoulder[1], legacyPose.leftShoulder[2])
        : loco.leftShoulderQuat;
    const lForeQ = ik.leftArm
      ? ik.leftArm.ik.upperQuat.clone().invert().multiply(ik.leftArm.ik.lowerQuat).normalize()
      : qEuler(useLegacyUpper ? legacyPose.leftElbow : loco.leftElbowAngle, 0, 0);

    const rUpperQ = ik.rightArm
      ? torsoInv.clone().multiply(ik.rightArm.ik.upperQuat).normalize()
      : useLegacyUpper
        ? qEuler(legacyPose.rightShoulder[0], legacyPose.rightShoulder[1], legacyPose.rightShoulder[2])
        : loco.rightShoulderQuat;
    const rForeQ = ik.rightArm
      ? ik.rightArm.ik.upperQuat.clone().invert().multiply(ik.rightArm.ik.lowerQuat).normalize()
      : qEuler(useLegacyUpper ? legacyPose.rightElbow : loco.rightElbowAngle, 0, 0);

    const lookHeadYaw = ik.lookAt?.headYaw ?? (useLegacyUpper ? legacyPose.headYaw : 0);
    const lookHeadPitch = ik.lookAt?.headPitch ?? (useLegacyUpper ? legacyPose.headPitch : 0);

    return {
      pelvis: pelvQ,
      spineLower: useLegacyUpper
        ? qEuler(legacyPose.torsoPitch * 0.4, legacyPose.torsoYaw * 0.3, 0)
        : loco.spineLowerQuat,
      spineMid: useLegacyUpper
        ? qEuler(legacyPose.torsoPitch * 0.4, legacyPose.torsoYaw * 0.35, 0)
        : loco.spineMidQuat,
      chest: useLegacyUpper
        ? qEuler(legacyPose.torsoPitch * 0.2, legacyPose.torsoYaw * 0.35, 0)
        : loco.chestQuat,
      neck: ik.lookAt ? qEuler(ik.lookAt.neckPitch, ik.lookAt.neckYaw, 0) : loco.neckQuat,
      head: ik.lookAt || useLegacyUpper ? qEuler(lookHeadPitch, lookHeadYaw, legacyPose.headRoll) : loco.headQuat,
      upperArmL: lUpperQ,
      forearmL: lForeQ,
      upperArmR: rUpperQ,
      forearmR: rForeQ,
      thighL: thighLQ,
      shinL: shinLQ,
      ankleL: ankleLQ,
      thighR: thighRQ,
      shinR: shinRQ,
      ankleR: ankleRQ,
    };
  }, [ik, loco, legacyPose, useLegacyUpper]);

  // Synchronously apply bone rotations & extract pure character-local anchors (ZERO 1-frame lag, ZERO double-transform!)
  const { anchors, pelvisEuler, torsoNetEuler } = useMemo(() => {
    applyBonePoseToSkeleton(skinnedBundle.built, boneRotations, ik.adjustedPelvisPos);
    const localAnchors = computeLocalBoneAnchors(skinnedBundle.built);
    const pEuler = new THREE.Euler().setFromQuaternion(loco.pelvisQuat, 'XYZ');
    const tQ = loco.spineLowerQuat.clone().multiply(loco.spineMidQuat).multiply(loco.chestQuat);
    const tEuler = new THREE.Euler().setFromQuaternion(tQ, 'XYZ');
    return { anchors: localAnchors, pelvisEuler: pEuler, torsoNetEuler: tEuler };
  }, [skinnedBundle, boneRotations, ik.adjustedPelvisPos, loco.pelvisQuat, loco.spineLowerQuat, loco.spineMidQuat, loco.chestQuat]);

  // Refresh skeleton bone textures post-mount for headless Chromium single-frame captures
  useLayoutEffect(() => {
    skinnedBundle.built.skeleton.update();
  }, [skinnedBundle]);

  const headAnchor = anchors.head;
  const neckAnchor = anchors.neck;
  const wristLAnchor = anchors.wristL;
  const wristRAnchor = anchors.wristR;
  const ankleLAnchor = anchors.ankleL;
  const ankleRAnchor = anchors.ankleR;

  const bootScale: [number, number, number] = [
    anatomy.footWidth / 0.14,
    anatomy.footHeight / 0.085,
    anatomy.footLength / 0.25,
  ];
  const footOutline = 0.0028;

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={[scale, scale, scale]}>
      {showContactShadow && action !== 'rideMount' ? (
        <>
          <ContactShadowDisc
            position={[ik.adjustedPelvisPos[0] * 0.5, 0.014, 0]}
            radiusX={anatomy.pelvisWidth * 1.1}
            radiusZ={anatomy.pelvisDepth * 1.35}
            opacity={0.26}
          />
          <ContactShadowDisc
            position={[ankleLAnchor.position[0], 0.017, ankleLAnchor.position[2] + 0.04]}
            radiusX={anatomy.footWidth * 1.45}
            radiusZ={anatomy.footLength * 0.85}
            opacity={clamp(0.45 * (1 - loco.leftFoot.lift * 1.6), 0.12, 0.45)}
          />
          <ContactShadowDisc
            position={[ankleRAnchor.position[0], 0.017, ankleRAnchor.position[2] + 0.04]}
            radiusX={anatomy.footWidth * 1.45}
            radiusZ={anatomy.footLength * 0.85}
            opacity={clamp(0.45 * (1 - loco.rightFoot.lift * 1.6), 0.12, 0.45)}
          />
        </>
      ) : null}

      {/* Smooth Continuous 4-Material Anatomical SkinnedMesh Body + Thin Skinned Sable Outline */}
      <primitive object={skinnedBundle.skinnedMesh} />
      {skinnedBundle.outlineMesh ? <primitive object={skinnedBundle.outlineMesh} /> : null}

      {/* Proportion-Fitted Era-Authentic Wardrobe Overlay (11 OutfitStyles, zero boxy bloat) */}
      <group
        position={ik.adjustedPelvisPos}
        rotation={[pelvisEuler.x, pelvisEuler.y, pelvisEuler.z]}
      >
        <PelvisOutfitMesh
          style={outfitStyle}
          character={character}
          shoulderW={shoulderW}
          anatomy={anatomy}
        />
        <group
          position={[0, anatomy.torsoLength * 0.04, 0]}
          rotation={[torsoNetEuler.x, torsoNetEuler.y, torsoNetEuler.z]}
        >
          <TorsoOutfitMesh
            style={outfitStyle}
            character={character}
            shoulderW={shoulderW}
            anatomy={anatomy}
          />
          <BackAccessoryMesh
            type={backAccessory}
            character={character}
            shoulderW={shoulderW}
            cloakSway={secondary.pitch}
            cloakLowerSway={secondary.lowerPitch}
            anatomy={anatomy}
          />
        </group>
      </group>

      {/* Anatomically Sculpted Head + Dual-Policy Face (`faceless` / `facial`) + Scaled Headgear */}
      <group
        position={[neckAnchor.position[0], neckAnchor.position[1] + anatomy.neckLength * 0.28, neckAnchor.position[2]]}
        quaternion={headAnchor.quaternion}
      >
        <HeadAndFace
          character={character}
          skin={skin}
          effectiveFacialSpec={effectiveFacialSpec}
          faceState={faceState}
          anatomy={anatomy}
        />
      </group>

      {/* Articulated Hands + Prop Sockets */}
      <group position={wristLAnchor.position} quaternion={wristLAnchor.quaternion}>
        {sleeveStyle.isMitten ? (
          <OutlinedSphere
            args={[anatomy.handWidth * 0.62, 10, 8]}
            color={sleeveStyle.mittenColor}
            surfaceTexture="leather"
            scale={[0.92, 1.18, 0.96]}
            outlineThickness={0.003}
          />
        ) : (
          <ArticulatedHandMesh
            side="left"
            color={skin.baseHex}
            spec={anatomy}
            grip={leftHandGrip}
            outlineThickness={0.0022}
          />
        )}
        {activeLeftProp !== 'none' ? (
          <group scale={[0.72, 0.72, 0.72]}>
            <HandPropMesh prop={activeLeftProp} timeSec={timeSec} />
          </group>
        ) : null}
      </group>

      <group position={wristRAnchor.position} quaternion={wristRAnchor.quaternion}>
        {sleeveStyle.isMitten ? (
          <OutlinedSphere
            args={[anatomy.handWidth * 0.62, 10, 8]}
            color={sleeveStyle.mittenColor}
            surfaceTexture="leather"
            scale={[0.92, 1.18, 0.96]}
            outlineThickness={0.003}
          />
        ) : (
          <ArticulatedHandMesh
            side="right"
            color={skin.baseHex}
            spec={anatomy}
            grip={rightHandGrip}
            outlineThickness={0.0022}
          />
        )}
        {activeRightProp !== 'none' ? (
          <group scale={[0.72, 0.72, 0.72]}>
            <HandPropMesh prop={activeRightProp} timeSec={timeSec} />
          </group>
        ) : null}
      </group>

      {/* Grounded Articulated Feet / Boots */}
      {[
        { pos: ankleLAnchor.position, pitch: loco.leftFoot.pitch, roll: loco.leftFoot.roll, key: 'L' },
        { pos: ankleRAnchor.position, pitch: loco.rightFoot.pitch, roll: loco.rightFoot.roll, key: 'R' },
      ].map(({ pos, pitch, roll, key }) => (
        <group key={key} position={pos} rotation={[pitch, 0, roll]}>
          <group scale={bootScale}>
            <OutlinedRoundedBox
              args={[0.132, 0.068, 0.23]}
              radius={0.025}
              color={character.bootColor}
              surfaceTexture="leather"
              position={[0, -0.024, 0.045]}
              outlineThickness={footOutline}
            />
            <OutlinedRoundedBox
              args={[0.14, 0.022, 0.245]}
              radius={0.008}
              color="#1B1E24"
              position={[0, -0.065, 0.048]}
              outlineThickness={footOutline * 0.8}
            />
            {isAlpine ? (
              <group position={[0, -0.08, 0.05]}>
                {[-0.045, 0.045].map((cx, ci) =>
                  [-0.06, 0.02, 0.09].map((cz, zi) => (
                    <OutlinedCylinder
                      key={`${ci}-${zi}`}
                      args={[0.009, 0.003, 0.022, 6]}
                      color="#BCC5D0"
                      surfaceTexture="metal"
                      position={[cx, 0, cz]}
                      outlineLayer="none"
                    />
                  ))
                )}
              </group>
            ) : null}
          </group>
        </group>
      ))}
    </group>
  );
};

/**
 * Modular 3D Character Rig Assembler (Engine3D V5.0).
 * - Default `'realistic-v5'`: Anatomically proportioned ~7.3-head humanoid, smooth 29-bone SkinnedMesh,
 *   analytic IK, biomechanical locomotion, CoM balance, spring-damper secondary motion, articulated hands,
 *   and refined thin distance-attenuated Sable outlines.
 * - Opt-in `'stylized-v3'`: Preserves legacy v3.3–v4.0 capsule rig 100% unchanged for older episodes.
 */
export const CharacterRig: React.FC<CharacterRigProps> = (props) => {
  const {
    character,
    action,
    upperBodyAction,
    transitionFromAction,
    transitionWeight = 1,
    timeSec,
    phaseOffset,
    distanceTraveled,
    position = ZERO_POS,
    rotationY = 0,
    lookAtTarget,
    rightProp,
    leftProp,
    expressionOverride,
    expressionCues,
    speakingOverride,
    speakingWindows,
    actionTrack,
    visemeCues,
    showContactShadow = true,
    windStrength = 0,
    proportionProfileOverride,
  } = props;

  const autoPhase = useMemo(() => phaseFromId(character.characterId), [character.characterId]);
  const effectivePhase = phaseOffset ?? autoPhase;

  const anatomy = useMemo(
    () =>
      resolveBodyProportions({
        profile: proportionProfileOverride ?? character.proportionProfile ?? 'realistic-v5',
        sex: character.bodySex,
        build: character.bodyBuild,
        ageGroup: character.ageGroup,
        overrides: character.proportionOverrides,
      }),
    [
      proportionProfileOverride,
      character.proportionProfile,
      character.bodySex,
      character.bodyBuild,
      character.ageGroup,
      character.proportionOverrides,
    ]
  );

  const skin = useMemo(
    () => resolveSkinTone(character.skinTone, character.skinColor),
    [character.skinTone, character.skinColor]
  );

  const outfitStyle = useMemo(() => resolveOutfitStyle(character), [character]);
  const backAccessory = useMemo(
    () => resolveBackAccessory(character, outfitStyle),
    [character, outfitStyle]
  );
  const sleeveStyle = useMemo(
    () => resolveSleeveStyle(character, outfitStyle),
    [character, outfitStyle]
  );

  const activeRightProp = rightProp ?? character.defaultRightProp ?? 'none';
  const activeLeftProp = leftProp ?? character.defaultLeftProp ?? 'none';

  const effectiveFacialSpec: FacialSpec | undefined = character.facialSpec
    ? {
        ...character.facialSpec,
        expression: expressionOverride ?? character.facialSpec.expression,
        speaking: speakingOverride ?? character.facialSpec.speaking,
      }
    : undefined;

  const locoTime = computeFootSyncedTime(action, distanceTraveled, timeSec);
  const hasActionTrack = Boolean(actionTrack && actionTrack.length > 0);
  let pose = hasActionTrack
    ? evaluateActionTrack(actionTrack, action, timeSec, effectivePhase, windStrength)
    : computeCharacterPose(action, locoTime, effectivePhase, windStrength);

  if (!hasActionTrack && transitionFromAction && transitionWeight < 1) {
    const prevPose = computeCharacterPose(
      transitionFromAction,
      timeSec,
      effectivePhase,
      windStrength
    );
    pose = blendPoses(prevPose, pose, transitionWeight);
  }

  if (upperBodyAction) {
    const upperPose = computeCharacterPose(upperBodyAction, timeSec, effectivePhase, windStrength);
    pose = layerPoses(pose, upperPose);
  }

  if (lookAtTarget) {
    const look = computeLookAtAngles(position, rotationY, lookAtTarget);
    pose = {
      ...pose,
      torsoYaw: pose.torsoYaw * 0.35 + look.torsoYaw,
      headYaw: pose.headYaw * 0.25 + look.headYaw,
      headPitch: pose.headPitch * 0.3 + look.headPitch,
      eyeLeadYaw: pose.eyeLeadYaw + look.headYaw * 0.22,
    };
  }

  const faceState =
    character.headMode === 'facial' && effectiveFacialSpec
      ? resolveFacialState(
          effectiveFacialSpec,
          timeSec,
          effectivePhase,
          pose.eyeLeadYaw,
          pose.eyeLeadPitch,
          {
            expressionCues,
            speakingWindows,
            visemeCues,
          }
        )
      : undefined;

  if (anatomy.profile === 'realistic-v5') {
    return (
      <RealisticCharacterRigV5
        props={props}
        anatomy={anatomy}
        effectivePhase={effectivePhase}
        skin={skin}
        outfitStyle={outfitStyle}
        backAccessory={backAccessory}
        sleeveStyle={sleeveStyle}
        effectiveFacialSpec={effectiveFacialSpec}
        faceState={faceState}
        activeRightProp={activeRightProp}
        activeLeftProp={activeLeftProp}
      />
    );
  }

  // === Legacy v3.5 Stylized Smooth-Articulated Capsule Rig (`proportionProfile: 'stylized-v3'`) ===
  const scale = character.scale ?? 1.0;
  const shoulderW = character.shoulderWidthScale ?? 1.0;
  const isAlpine = outfitStyle === 'alpine-parka';
  const legScale = isAlpine ? 1.1 : 1.0;
  const armScale = sleeveStyle.armScale;

  const leftFootShadowZ = -Math.sin(pose.leftHip) * 0.34 - Math.sin(pose.leftHip + pose.leftKnee) * 0.22;
  const rightFootShadowZ = -Math.sin(pose.rightHip) * 0.34 - Math.sin(pose.rightHip + pose.rightKnee) * 0.22;
  const leftFootLift = clamp(pose.leftKnee * 0.35, 0, 0.38);
  const rightFootLift = clamp(pose.rightKnee * 0.35, 0, 0.38);
  const activeTrackClip = actionTrack?.find((c) => timeSec >= c.startSec && timeSec < c.endSec);
  const effectiveAction = activeTrackClip ? activeTrackClip.action : action;
  const isSeated = effectiveAction === 'sitIdle' || effectiveAction === 'sitWrite';
  const chestLocalYaw = pose.torsoYaw - pose.lowerTorsoYaw;

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={[scale, scale, scale]}>
      {showContactShadow && action !== 'rideMount' ? (
        isSeated ? (
          <ContactShadowDisc
            position={CONTACT_SHADOW_CHARACTER.position}
            radiusX={CONTACT_SHADOW_CHARACTER.radiusX}
            radiusZ={CONTACT_SHADOW_CHARACTER.radiusZ}
            opacity={CONTACT_SHADOW_CHARACTER.opacity * 0.85}
          />
        ) : (
          <>
            <ContactShadowDisc
              position={[pose.hipShiftX * 0.6, 0.015, 0]}
              radiusX={0.44}
              radiusZ={0.38}
              opacity={0.28}
            />
            <ContactShadowDisc
              position={[-RIG_DIMENSIONS.hipOffsetX + pose.hipShiftX * 0.5, 0.018, leftFootShadowZ + 0.04]}
              radiusX={LIMB_DIMENSIONS.footShadowRadiusX * (1 + leftFootLift * 0.25)}
              radiusZ={LIMB_DIMENSIONS.footShadowRadiusZ * (1 + leftFootLift * 0.25)}
              opacity={LIMB_DIMENSIONS.footShadowOpacity * (1 - leftFootLift * 0.65)}
            />
            <ContactShadowDisc
              position={[RIG_DIMENSIONS.hipOffsetX + pose.hipShiftX * 0.5, 0.018, rightFootShadowZ + 0.04]}
              radiusX={LIMB_DIMENSIONS.footShadowRadiusX * (1 + rightFootLift * 0.25)}
              radiusZ={LIMB_DIMENSIONS.footShadowRadiusZ * (1 + rightFootLift * 0.25)}
              opacity={LIMB_DIMENSIONS.footShadowOpacity * (1 - rightFootLift * 0.65)}
            />
          </>
        )
      ) : null}

      <group position={[pose.hipShiftX, pose.rootOffsetY, 0]}>
        <group
          position={[0, RIG_DIMENSIONS.pelvisY, 0]}
          rotation={[0, pose.lowerTorsoYaw, pose.hipRoll]}
        >
          <PelvisOutfitMesh style={outfitStyle} character={character} shoulderW={shoulderW} />

          {/* LEFT LEG */}
          <group
            position={[-RIG_DIMENSIONS.hipOffsetX, RIG_DIMENSIONS.hipOffsetY, 0]}
            rotation={[pose.leftHip, 0, pose.leftHipZ]}
          >
            <OutlinedSphere
              args={[LIMB_DIMENSIONS.hipJointRadius * legScale, 12, 10]}
              color={character.trouserColor}
              surfaceTexture="fabric"
              outlineThickness={0.011}
            />
            <OutlinedCapsule
              args={[LIMB_DIMENSIONS.thighRadius * legScale, LIMB_DIMENSIONS.thighLength, 8, 14]}
              color={character.trouserColor}
              surfaceTexture="fabric"
              position={[0, LIMB_DIMENSIONS.thighOffsetY, 0]}
              outlineThickness={0.013}
            />
            <group position={[0, LIMB_DIMENSIONS.kneeOffsetY, 0]} rotation={[pose.leftKnee, 0, 0]}>
              <OutlinedSphere
                args={[LIMB_DIMENSIONS.kneeJointRadius * legScale, 12, 10]}
                color={character.trouserColor}
                surfaceTexture="fabric"
                outlineThickness={0.011}
              />
              <OutlinedCapsule
                args={[LIMB_DIMENSIONS.calfRadius * legScale, LIMB_DIMENSIONS.calfLength, 8, 14]}
                color={character.trouserColor}
                surfaceTexture="fabric"
                position={[0, LIMB_DIMENSIONS.calfOffsetY, 0]}
                outlineThickness={0.012}
              />
              <group position={[0, LIMB_DIMENSIONS.ankleOffsetY, 0]} rotation={[pose.leftAnkle, 0, 0]}>
                <OutlinedSphere
                  args={[LIMB_DIMENSIONS.ankleJointRadius, 10, 8]}
                  color={character.bootColor}
                  surfaceTexture="leather"
                  outlineThickness={0.01}
                />
                <OutlinedRoundedBox
                  args={LIMB_DIMENSIONS.bootUpperSize}
                  radius={0.036}
                  color={character.bootColor}
                  surfaceTexture="leather"
                  position={LIMB_DIMENSIONS.bootUpperOffset}
                  outlineThickness={0.012}
                />
                <OutlinedRoundedBox
                  args={LIMB_DIMENSIONS.bootSoleSize}
                  radius={0.012}
                  color="#1B1E24"
                  position={LIMB_DIMENSIONS.bootSoleOffset}
                  outlineThickness={0.009}
                />
              </group>
            </group>
          </group>

          {/* RIGHT LEG */}
          <group
            position={[RIG_DIMENSIONS.hipOffsetX, RIG_DIMENSIONS.hipOffsetY, 0]}
            rotation={[pose.rightHip, 0, pose.rightHipZ]}
          >
            <OutlinedSphere
              args={[LIMB_DIMENSIONS.hipJointRadius * legScale, 12, 10]}
              color={character.trouserColor}
              surfaceTexture="fabric"
              outlineThickness={0.011}
            />
            <OutlinedCapsule
              args={[LIMB_DIMENSIONS.thighRadius * legScale, LIMB_DIMENSIONS.thighLength, 8, 14]}
              color={character.trouserColor}
              surfaceTexture="fabric"
              position={[0, LIMB_DIMENSIONS.thighOffsetY, 0]}
              outlineThickness={0.013}
            />
            <group position={[0, LIMB_DIMENSIONS.kneeOffsetY, 0]} rotation={[pose.rightKnee, 0, 0]}>
              <OutlinedSphere
                args={[LIMB_DIMENSIONS.kneeJointRadius * legScale, 12, 10]}
                color={character.trouserColor}
                surfaceTexture="fabric"
                outlineThickness={0.011}
              />
              <OutlinedCapsule
                args={[LIMB_DIMENSIONS.calfRadius * legScale, LIMB_DIMENSIONS.calfLength, 8, 14]}
                color={character.trouserColor}
                surfaceTexture="fabric"
                position={[0, LIMB_DIMENSIONS.calfOffsetY, 0]}
                outlineThickness={0.012}
              />
              <group position={[0, LIMB_DIMENSIONS.ankleOffsetY, 0]} rotation={[pose.rightAnkle, 0, 0]}>
                <OutlinedSphere
                  args={[LIMB_DIMENSIONS.ankleJointRadius, 10, 8]}
                  color={character.bootColor}
                  surfaceTexture="leather"
                  outlineThickness={0.01}
                />
                <OutlinedRoundedBox
                  args={LIMB_DIMENSIONS.bootUpperSize}
                  radius={0.036}
                  color={character.bootColor}
                  surfaceTexture="leather"
                  position={LIMB_DIMENSIONS.bootUpperOffset}
                  outlineThickness={0.012}
                />
                <OutlinedRoundedBox
                  args={LIMB_DIMENSIONS.bootSoleSize}
                  radius={0.012}
                  color="#1B1E24"
                  position={LIMB_DIMENSIONS.bootSoleOffset}
                  outlineThickness={0.009}
                />
              </group>
            </group>
          </group>

          {/* UPPER TORSO */}
          <group
            position={[0, RIG_DIMENSIONS.torsoOffsetY, 0]}
            rotation={[pose.torsoPitch, chestLocalYaw, -pose.hipRoll * 0.6]}
          >
            <TorsoOutfitMesh style={outfitStyle} character={character} shoulderW={shoulderW} />
            <BackAccessoryMesh
              type={backAccessory}
              character={character}
              shoulderW={shoulderW}
              cloakSway={pose.cloakSway}
              cloakLowerSway={pose.cloakLowerSway}
            />

            <group
              position={[0, RIG_DIMENSIONS.neckOffsetY + pose.shoulderLift * 0.35, 0]}
              rotation={[pose.headPitch, pose.headYaw, pose.headRoll]}
            >
              <OutlinedCylinder
                args={[0.1, 0.125, 0.15, 14]}
                color={skin.baseHex}
                shadowTintOverride={skin.shadowTint}
                shadowStrengthOverride={skin.shadowStrength}
                highlightClamp={skin.highlightClamp}
                position={[0, 0.045, 0]}
                outlineThickness={0.01}
              />
              <HeadAndFace
                character={character}
                skin={skin}
                effectiveFacialSpec={effectiveFacialSpec}
                faceState={faceState}
              />
            </group>

            {/* LEFT ARM */}
            <group
              position={[
                -RIG_DIMENSIONS.shoulderOffsetX * shoulderW,
                RIG_DIMENSIONS.shoulderOffsetY + pose.shoulderLift,
                0,
              ]}
              rotation={pose.leftShoulder}
            >
              <OutlinedSphere
                args={[LIMB_DIMENSIONS.shoulderJointRadius * armScale, 12, 10]}
                color={sleeveStyle.upperColor}
                surfaceTexture={sleeveStyle.surfaceTexture}
                outlineThickness={0.012}
              />
              <OutlinedCapsule
                args={[LIMB_DIMENSIONS.upperArmRadius * armScale, LIMB_DIMENSIONS.upperArmLength, 8, 14]}
                color={sleeveStyle.upperColor}
                surfaceTexture={sleeveStyle.surfaceTexture}
                position={[0, LIMB_DIMENSIONS.upperArmOffsetY, 0]}
                outlineThickness={0.013}
              />
              <group position={[0, LIMB_DIMENSIONS.elbowOffsetY, 0]} rotation={[pose.leftElbow, 0, 0]}>
                <OutlinedSphere
                  args={[LIMB_DIMENSIONS.elbowJointRadius * armScale, 12, 10]}
                  color={sleeveStyle.lowerColor}
                  surfaceTexture={sleeveStyle.surfaceTexture}
                  outlineThickness={0.011}
                />
                <OutlinedCapsule
                  args={[LIMB_DIMENSIONS.forearmRadius * armScale, LIMB_DIMENSIONS.forearmLength, 8, 14]}
                  color={sleeveStyle.lowerColor}
                  surfaceTexture={sleeveStyle.surfaceTexture}
                  position={[0, LIMB_DIMENSIONS.forearmOffsetY, 0]}
                  outlineThickness={0.012}
                />
                <group position={LIMB_DIMENSIONS.wristOffset}>
                  <OutlinedSphere
                    args={[sleeveStyle.isMitten ? LIMB_DIMENSIONS.mittenRadius : LIMB_DIMENSIONS.handRadius, 12, 10]}
                    color={sleeveStyle.isMitten ? sleeveStyle.mittenColor : skin.baseHex}
                    surfaceTexture={sleeveStyle.isMitten ? 'leather' : undefined}
                    scale={[0.92, 1.1, 0.96]}
                    outlineThickness={0.011}
                  />
                  {activeLeftProp !== 'none' ? (
                    <HandPropMesh prop={activeLeftProp} timeSec={timeSec} />
                  ) : null}
                </group>
              </group>
            </group>

            {/* RIGHT ARM */}
            <group
              position={[
                RIG_DIMENSIONS.shoulderOffsetX * shoulderW,
                RIG_DIMENSIONS.shoulderOffsetY + pose.shoulderLift,
                0,
              ]}
              rotation={pose.rightShoulder}
            >
              <OutlinedSphere
                args={[LIMB_DIMENSIONS.shoulderJointRadius * armScale, 12, 10]}
                color={sleeveStyle.upperColor}
                surfaceTexture={sleeveStyle.surfaceTexture}
                outlineThickness={0.012}
              />
              <OutlinedCapsule
                args={[LIMB_DIMENSIONS.upperArmRadius * armScale, LIMB_DIMENSIONS.upperArmLength, 8, 14]}
                color={sleeveStyle.upperColor}
                surfaceTexture={sleeveStyle.surfaceTexture}
                position={[0, LIMB_DIMENSIONS.upperArmOffsetY, 0]}
                outlineThickness={0.013}
              />
              <group position={[0, LIMB_DIMENSIONS.elbowOffsetY, 0]} rotation={[pose.rightElbow, 0, 0]}>
                <OutlinedSphere
                  args={[LIMB_DIMENSIONS.elbowJointRadius * armScale, 12, 10]}
                  color={sleeveStyle.lowerColor}
                  surfaceTexture={sleeveStyle.surfaceTexture}
                  outlineThickness={0.011}
                />
                <OutlinedCapsule
                  args={[LIMB_DIMENSIONS.forearmRadius * armScale, LIMB_DIMENSIONS.forearmLength, 8, 14]}
                  color={sleeveStyle.lowerColor}
                  surfaceTexture={sleeveStyle.surfaceTexture}
                  position={[0, LIMB_DIMENSIONS.forearmOffsetY, 0]}
                  outlineThickness={0.012}
                />
                <group position={LIMB_DIMENSIONS.wristOffset}>
                  <OutlinedSphere
                    args={[sleeveStyle.isMitten ? LIMB_DIMENSIONS.mittenRadius : LIMB_DIMENSIONS.handRadius, 12, 10]}
                    color={sleeveStyle.isMitten ? sleeveStyle.mittenColor : skin.baseHex}
                    surfaceTexture={sleeveStyle.isMitten ? 'leather' : undefined}
                    scale={[0.92, 1.1, 0.96]}
                    outlineThickness={0.011}
                  />
                  {activeRightProp !== 'none' ? (
                    <HandPropMesh prop={activeRightProp} timeSec={timeSec} />
                  ) : null}
                </group>
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
};

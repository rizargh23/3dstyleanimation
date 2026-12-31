import type React from 'react';
import { useMemo } from 'react';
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
  OutlinedCapsule,
  OutlinedCylinder,
  OutlinedRoundedBox,
  OutlinedSphere,
} from '../core/materials';
import { clamp, phaseFromId } from '../core/prng';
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
}

/**
 * Modular Smooth-Articulated 3D Character Rig Assembler v3.5:
 * - Soft-oval sculpted head (`HEAD_FACE_PRESET` v3.3) + minimalist ears + 9 calibrated skin tone palettes
 * - Smooth organic capsule limbs bridged by spherical joint caps (shoulders, elbows, hips, knees, ankles)
 * - Articulated ankles with sculpted boots (plus crampon spikes for `alpine-parka`) and rounded hands/mittens
 * - Pelvis-to-chest counter-twist (`lowerTorsoYaw` vs `torsoYaw`) & subtle chest breathing (`shoulderLift`)
 * - Theme-authentic 11-style wardrobe system (`WardrobeMeshes`) & smart back gear / cloak resolution
 * - Dual per-foot grounded contact shadows shifted cleanly with stride
 */
export const CharacterRig: React.FC<CharacterRigProps> = ({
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
}) => {
  const autoPhase = useMemo(() => phaseFromId(character.characterId), [character.characterId]);
  const effectivePhase = phaseOffset ?? autoPhase;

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

  const scale = character.scale ?? 1.0;
  const shoulderW = character.shoulderWidthScale ?? 1.0;
  const isAlpine = outfitStyle === 'alpine-parka';
  const legScale = isAlpine ? 1.1 : 1.0;
  const armScale = sleeveStyle.armScale;

  const activeRightProp = rightProp ?? character.defaultRightProp ?? 'none';
  const activeLeftProp = leftProp ?? character.defaultLeftProp ?? 'none';

  const effectiveFacialSpec: FacialSpec | undefined = character.facialSpec
    ? {
        ...character.facialSpec,
        expression: expressionOverride ?? character.facialSpec.expression,
        speaking: speakingOverride ?? character.facialSpec.speaking,
      }
    : undefined;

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

  // Approximate per-foot ground projection for dynamic dual contact shadows
  const leftFootShadowZ = -Math.sin(pose.leftHip) * 0.34 - Math.sin(pose.leftHip + pose.leftKnee) * 0.22;
  const rightFootShadowZ = -Math.sin(pose.rightHip) * 0.34 - Math.sin(pose.rightHip + pose.rightKnee) * 0.22;
  const leftFootLift = clamp(pose.leftKnee * 0.35, 0, 0.38);
  const rightFootLift = clamp(pose.rightKnee * 0.35, 0, 0.38);
  const activeTrackClip = actionTrack?.find((c) => timeSec >= c.startSec && timeSec < c.endSec);
  const effectiveAction = activeTrackClip ? activeTrackClip.action : action;
  const isSeated = effectiveAction === 'sitIdle' || effectiveAction === 'sitWrite';

  // Keep chest net yaw synchronized with pose.torsoYaw while pelvis rotates independently by lowerTorsoYaw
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
            {/* Soft overall ambient grounding shadow */}
            <ContactShadowDisc
              position={[pose.hipShiftX * 0.6, 0.015, 0]}
              radiusX={0.44}
              radiusZ={0.38}
              opacity={0.28}
            />
            {/* Dynamic left & right per-foot grounded shadows */}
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
        {/* PELVIS / LOWER GARMENT BASE WITH INDEPENDENT COUNTER-TWIST */}
        <group
          position={[0, RIG_DIMENSIONS.pelvisY, 0]}
          rotation={[0, pose.lowerTorsoYaw, pose.hipRoll]}
        >
          <PelvisOutfitMesh style={outfitStyle} character={character} shoulderW={shoulderW} />

          {/* LEFT ARTICULATED LEG (HIP SPHERE -> THIGH CAPSULE -> KNEE SPHERE -> CALF CAPSULE -> ANKLE + BOOT) */}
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
              {/* Articulated Ankle & Sculpted Boot */}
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
                {isAlpine ? (
                  <group position={[0, -0.074, 0.05]}>
                    {[-0.065, 0.065].map((cx, ci) =>
                      [-0.07, 0.02, 0.11].map((cz, zi) => (
                        <OutlinedCylinder
                          key={`${ci}-${zi}`}
                          args={[0.011, 0.003, 0.026, 6]}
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
          </group>

          {/* RIGHT ARTICULATED LEG */}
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
              {/* Articulated Ankle & Sculpted Boot */}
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
                {isAlpine ? (
                  <group position={[0, -0.074, 0.05]}>
                    {[-0.065, 0.065].map((cx, ci) =>
                      [-0.07, 0.02, 0.11].map((cz, zi) => (
                        <OutlinedCylinder
                          key={`${ci}-${zi}`}
                          args={[0.011, 0.003, 0.026, 6]}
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
          </group>

          {/* UPPER TORSO / CHEST WITH THEME-AUTHENTIC WARDROBE & BACK ATTACHMENT */}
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

            {/* NECK & SOFT-OVAL HEAD (HEAD_FACE_PRESET v3.3 PRESERVED 100%) */}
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

            {/* LEFT ARTICULATED ARM + PROP SOCKET */}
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
                args={[
                  LIMB_DIMENSIONS.upperArmRadius * armScale,
                  LIMB_DIMENSIONS.upperArmLength,
                  8,
                  14,
                ]}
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
                  args={[
                    LIMB_DIMENSIONS.forearmRadius * armScale,
                    LIMB_DIMENSIONS.forearmLength,
                    8,
                    14,
                  ]}
                  color={sleeveStyle.lowerColor}
                  surfaceTexture={sleeveStyle.surfaceTexture}
                  position={[0, LIMB_DIMENSIONS.forearmOffsetY, 0]}
                  outlineThickness={0.012}
                />
                <group position={LIMB_DIMENSIONS.wristOffset}>
                  {sleeveStyle.isMitten ? (
                    <>
                      <OutlinedSphere
                        args={[LIMB_DIMENSIONS.mittenRadius, 12, 10]}
                        color={sleeveStyle.mittenColor}
                        surfaceTexture="leather"
                        scale={[0.92, 1.15, 0.96]}
                        outlineThickness={0.011}
                      />
                      <OutlinedSphere
                        args={[0.042, 8, 8]}
                        color={sleeveStyle.mittenColor}
                        surfaceTexture="leather"
                        position={[0.058, 0.01, 0.042]}
                        outlineThickness={0.008}
                      />
                    </>
                  ) : (
                    <>
                      <OutlinedSphere
                        args={[LIMB_DIMENSIONS.handRadius, 12, 10]}
                        color={skin.baseHex}
                        shadowTintOverride={skin.shadowTint}
                        shadowStrengthOverride={skin.shadowStrength}
                        highlightClamp={skin.highlightClamp}
                        scale={[0.92, 1.08, 0.96]}
                        outlineThickness={0.011}
                      />
                      <OutlinedSphere
                        args={[0.036, 8, 8]}
                        color={skin.baseHex}
                        shadowTintOverride={skin.shadowTint}
                        shadowStrengthOverride={skin.shadowStrength}
                        highlightClamp={skin.highlightClamp}
                        position={[0.052, 0.012, 0.04]}
                        outlineThickness={0.007}
                      />
                    </>
                  )}
                  {activeLeftProp !== 'none' ? (
                    <HandPropMesh prop={activeLeftProp} timeSec={timeSec} />
                  ) : null}
                </group>
              </group>
            </group>

            {/* RIGHT ARTICULATED ARM + PROP SOCKET */}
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
                args={[
                  LIMB_DIMENSIONS.upperArmRadius * armScale,
                  LIMB_DIMENSIONS.upperArmLength,
                  8,
                  14,
                ]}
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
                  args={[
                    LIMB_DIMENSIONS.forearmRadius * armScale,
                    LIMB_DIMENSIONS.forearmLength,
                    8,
                    14,
                  ]}
                  color={sleeveStyle.lowerColor}
                  surfaceTexture={sleeveStyle.surfaceTexture}
                  position={[0, LIMB_DIMENSIONS.forearmOffsetY, 0]}
                  outlineThickness={0.012}
                />
                <group position={LIMB_DIMENSIONS.wristOffset}>
                  {sleeveStyle.isMitten ? (
                    <>
                      <OutlinedSphere
                        args={[LIMB_DIMENSIONS.mittenRadius, 12, 10]}
                        color={sleeveStyle.mittenColor}
                        surfaceTexture="leather"
                        scale={[0.92, 1.15, 0.96]}
                        outlineThickness={0.011}
                      />
                      <OutlinedSphere
                        args={[0.042, 8, 8]}
                        color={sleeveStyle.mittenColor}
                        surfaceTexture="leather"
                        position={[-0.058, 0.01, 0.042]}
                        outlineThickness={0.008}
                      />
                    </>
                  ) : (
                    <>
                      <OutlinedSphere
                        args={[LIMB_DIMENSIONS.handRadius, 12, 10]}
                        color={skin.baseHex}
                        shadowTintOverride={skin.shadowTint}
                        shadowStrengthOverride={skin.shadowStrength}
                        highlightClamp={skin.highlightClamp}
                        scale={[0.92, 1.08, 0.96]}
                        outlineThickness={0.011}
                      />
                      <OutlinedSphere
                        args={[0.036, 8, 8]}
                        color={skin.baseHex}
                        shadowTintOverride={skin.shadowTint}
                        shadowStrengthOverride={skin.shadowStrength}
                        highlightClamp={skin.highlightClamp}
                        position={[-0.052, 0.012, 0.04]}
                        outlineThickness={0.007}
                      />
                    </>
                  )}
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

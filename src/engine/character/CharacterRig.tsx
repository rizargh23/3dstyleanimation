import type React from 'react';
import { useMemo } from 'react';
import type {
  CharacterActionType,
  CharacterReference3D,
  FacialExpression,
  FacialSpec,
  PropType,
} from '../../schema/rig';
import {
  blendPoses,
  computeCharacterPose,
  computeFootSyncedTime,
  computeLookAtAngles,
  layerPoses,
} from '../core/animations';
import {
  ContactShadowDisc,
  getToonGradientMap,
  OUTLINE_DARK_COLOR,
  OutlinedCylinder,
  OutlinedRoundedBox,
} from '../core/materials';
import { getFacialDecalTexture, getSharedFacialPlaneGeometry } from './FacialDecal';
import { HandPropMesh } from './HandProps';
import { BeardMesh3D, HeadgearMesh } from './Headgear';
import {
  CONTACT_SHADOW_CHARACTER,
  RIG_CADENCE,
  RIG_DIMENSIONS,
  ZERO_POS,
} from './rigConfig';

export interface CharacterRigProps {
  character: CharacterReference3D;
  action: CharacterActionType;
  /** Optional upper-body action layered on top of locomotion (`walk` + `point`, etc.) */
  upperBodyAction?: CharacterActionType;
  /** Optional previous action blended smoothly into `action` */
  transitionFromAction?: CharacterActionType;
  transitionWeight?: number; // 0..1
  timeSec: number;
  phaseOffset?: number;
  /** World distance traveled so far (locks stride cycle to ground speed) */
  distanceTraveled?: number;
  position?: [number, number, number];
  rotationY?: number;
  /** World-space point that the character's head & upper torso look toward */
  lookAtTarget?: [number, number, number];
  rightProp?: PropType;
  leftProp?: PropType;
  expressionOverride?: FacialExpression;
  speakingOverride?: boolean;
  /** Show soft grounded contact shadow disc (set false when mounted) */
  showContactShadow?: boolean;
}

/**
 * Thin Modular Blocky-Beveled 3D Character Rig Assembler.
 * Composes rig hierarchy, Dual-Policy head (`faceless` / `facial`), headgear, beards, and prop sockets.
 */
export const CharacterRig: React.FC<CharacterRigProps> = ({
  character,
  action,
  upperBodyAction,
  transitionFromAction,
  transitionWeight = 1,
  timeSec,
  phaseOffset = 0,
  distanceTraveled,
  position = ZERO_POS,
  rotationY = 0,
  lookAtTarget,
  rightProp,
  leftProp,
  expressionOverride,
  speakingOverride,
  showContactShadow = true,
}) => {
  const locoTime = computeFootSyncedTime(action, distanceTraveled, timeSec);
  let pose = computeCharacterPose(action, locoTime, phaseOffset);

  if (transitionFromAction && transitionWeight < 1) {
    const prevPose = computeCharacterPose(transitionFromAction, timeSec, phaseOffset);
    pose = blendPoses(prevPose, pose, transitionWeight);
  }

  if (upperBodyAction) {
    const upperPose = computeCharacterPose(upperBodyAction, timeSec, phaseOffset);
    pose = layerPoses(pose, upperPose);
  }

  if (lookAtTarget) {
    const look = computeLookAtAngles(position, rotationY, lookAtTarget);
    pose = {
      ...pose,
      torsoYaw: pose.torsoYaw * 0.35 + look.torsoYaw,
      headYaw: pose.headYaw * 0.25 + look.headYaw,
      headPitch: pose.headPitch * 0.3 + look.headPitch,
    };
  }

  const scale = character.scale ?? 1.0;
  const shoulderW = character.shoulderWidthScale ?? 1.0;

  const activeRightProp = rightProp ?? character.defaultRightProp ?? 'none';
  const activeLeftProp = leftProp ?? character.defaultLeftProp ?? 'none';

  const effectiveFacialSpec: FacialSpec | undefined = character.facialSpec
    ? {
        ...character.facialSpec,
        expression: expressionOverride ?? character.facialSpec.expression,
        speaking: speakingOverride ?? character.facialSpec.speaking,
      }
    : undefined;

  const blinkCycle = (timeSec + phaseOffset * 0.7) % RIG_CADENCE.blinkCycleSec;
  const isBlinking =
    character.headMode === 'facial' &&
    Boolean(effectiveFacialSpec?.blinkEnabled ?? true) &&
    blinkCycle > RIG_CADENCE.blinkStartSec;

  let mouthState: 0 | 1 | 2 = 0;
  if (character.headMode === 'facial' && effectiveFacialSpec?.speaking) {
    const wave = Math.sin((timeSec + phaseOffset) * RIG_CADENCE.speakingWaveFreq);
    mouthState =
      wave > RIG_CADENCE.speakingOpenHighThreshold
        ? 2
        : wave > RIG_CADENCE.speakingOpenLowThreshold
          ? 1
          : 0;
  }

  const faceTexture =
    character.headMode === 'facial' && effectiveFacialSpec
      ? getFacialDecalTexture(effectiveFacialSpec, isBlinking, mouthState)
      : null;

  const gradientMap = useMemo(() => getToonGradientMap(), []);
  const facialPlaneGeo = useMemo(() => getSharedFacialPlaneGeometry(), []);

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={[scale, scale, scale]}>
      {showContactShadow && action !== 'rideMount' ? (
        <ContactShadowDisc
          position={CONTACT_SHADOW_CHARACTER.position}
          radiusX={CONTACT_SHADOW_CHARACTER.radiusX}
          radiusZ={CONTACT_SHADOW_CHARACTER.radiusZ}
          opacity={CONTACT_SHADOW_CHARACTER.opacity}
        />
      ) : null}

      <group position={[0, pose.rootOffsetY, 0]}>
        {/* PELVIS / LOWER ROBE BASE */}
        <group position={[0, RIG_DIMENSIONS.pelvisY, 0]}>
          <OutlinedRoundedBox
            args={[0.58 * shoulderW, 0.24, 0.36]}
            radius={0.05}
            color={character.tunicColor}
            surfaceTexture="fabric"
            outlineThickness={0.014}
          />

          {/* LEFT LEG */}
          <group
            position={[-RIG_DIMENSIONS.hipOffsetX, RIG_DIMENSIONS.hipOffsetY, 0]}
            rotation={[pose.leftHip, 0, pose.leftHipZ]}
          >
            <OutlinedRoundedBox args={[0.21, 0.38, 0.23]} radius={0.045} color={character.trouserColor} surfaceTexture="fabric" position={[0, -0.18, 0]} outlineThickness={0.013} />
            <group position={[0, -0.36, 0]} rotation={[pose.leftKnee, 0, 0]}>
              <OutlinedRoundedBox args={[0.19, 0.34, 0.21]} radius={0.04} color={character.trouserColor} surfaceTexture="fabric" position={[0, -0.16, 0]} outlineThickness={0.012} />
              <OutlinedRoundedBox args={[0.21, 0.14, 0.3]} radius={0.04} color={character.bootColor} surfaceTexture="leather" position={[0, -0.34, 0.04]} outlineThickness={0.012} />
            </group>
          </group>

          {/* RIGHT LEG */}
          <group
            position={[RIG_DIMENSIONS.hipOffsetX, RIG_DIMENSIONS.hipOffsetY, 0]}
            rotation={[pose.rightHip, 0, pose.rightHipZ]}
          >
            <OutlinedRoundedBox args={[0.21, 0.38, 0.23]} radius={0.045} color={character.trouserColor} surfaceTexture="fabric" position={[0, -0.18, 0]} outlineThickness={0.013} />
            <group position={[0, -0.36, 0]} rotation={[pose.rightKnee, 0, 0]}>
              <OutlinedRoundedBox args={[0.19, 0.34, 0.21]} radius={0.04} color={character.trouserColor} surfaceTexture="fabric" position={[0, -0.16, 0]} outlineThickness={0.012} />
              <OutlinedRoundedBox args={[0.21, 0.14, 0.3]} radius={0.04} color={character.bootColor} surfaceTexture="leather" position={[0, -0.34, 0.04]} outlineThickness={0.012} />
            </group>
          </group>

          {/* UPPER TORSO / CHEST */}
          <group position={[0, RIG_DIMENSIONS.torsoOffsetY, 0]} rotation={[pose.torsoPitch, pose.torsoYaw, 0]}>
            <OutlinedRoundedBox args={[0.64 * shoulderW, 0.58, 0.38]} radius={0.065} color={character.tunicColor} surfaceTexture="fabric" position={[0, 0.28, 0]} outlineThickness={0.015} />
            <OutlinedRoundedBox args={[0.67 * shoulderW, 0.12, 0.41]} radius={0.03} color={character.sashColor} surfaceTexture="leather" position={[0, 0.03, 0]} outlineThickness={0.012} />
            <OutlinedRoundedBox args={[0.11, 0.62, 0.42]} radius={0.025} color={character.sashColor} surfaceTexture="leather" position={[0, 0.28, 0]} rotation={[0, 0, 0.52]} outlineThickness={0.01} />

            {/* Two-Segment Articulated Cloak */}
            {character.cloakColor ? (
              <group position={[0, 0.54, -0.18]} rotation={[pose.cloakSway, 0, 0]}>
                <OutlinedRoundedBox args={[0.72 * shoulderW, 0.16, 0.46]} radius={0.05} color={character.cloakColor} surfaceTexture="fabric" position={[0, 0, 0.18]} outlineThickness={0.013} />
                <OutlinedRoundedBox args={[0.66 * shoulderW, 0.48, 0.09]} radius={0.04} color={character.cloakColor} surfaceTexture="fabric" position={[0, -0.24, -0.02]} rotation={[0.06, 0, 0]} outlineThickness={0.013} />
                <group position={[0, -0.46, -0.04]} rotation={[pose.cloakLowerSway, 0, 0]}>
                  <OutlinedRoundedBox args={[0.68 * shoulderW, 0.44, 0.085]} radius={0.035} color={character.cloakColor} surfaceTexture="fabric" position={[0, -0.2, 0]} rotation={[0.05, 0, 0]} outlineThickness={0.013} />
                </group>
              </group>
            ) : null}

            {/* NECK & PLANAR-FRONT BLOCKY HEAD */}
            <group position={[0, RIG_DIMENSIONS.neckOffsetY, 0]} rotation={[pose.headPitch, pose.headYaw, pose.headRoll]}>
              <OutlinedCylinder args={[0.11, 0.13, 0.14, 10]} color={character.skinColor} position={[0, 0.04, 0]} outlineThickness={0.01} />
              <group position={[0, RIG_DIMENSIONS.headOffsetY, 0]}>
                <OutlinedRoundedBox
                  args={RIG_DIMENSIONS.headSize}
                  radius={0.09}
                  smoothness={4}
                  color={character.skinColor}
                  outlineThickness={0.015}
                  outlineColor={OUTLINE_DARK_COLOR}
                />

                {/* Mode B (Facial): Lit 512x512 Toon Decal + Optional 3D Beard */}
                {character.headMode === 'facial' && faceTexture ? (
                  <>
                    <mesh geometry={facialPlaneGeo} position={[0, 0, RIG_DIMENSIONS.facialDecalOffsetZ]}>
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
            </group>

            {/* LEFT ARM + PROP SOCKET */}
            <group
              position={[-RIG_DIMENSIONS.shoulderOffsetX * shoulderW, RIG_DIMENSIONS.shoulderOffsetY, 0]}
              rotation={pose.leftShoulder}
            >
              <OutlinedRoundedBox args={[0.2, 0.36, 0.21]} radius={0.055} color={character.cloakColor ?? character.tunicColor} surfaceTexture="fabric" position={[0, -0.14, 0]} outlineThickness={0.013} />
              <group position={[0, -0.32, 0]} rotation={[pose.leftElbow, 0, 0]}>
                <OutlinedRoundedBox args={[0.17, 0.3, 0.18]} radius={0.045} color={character.tunicColor} surfaceTexture="fabric" position={[0, -0.13, 0]} outlineThickness={0.012} />
                <group position={[0, -0.3, 0.02]}>
                  <OutlinedRoundedBox args={[0.16, 0.16, 0.17]} radius={0.055} color={character.skinColor} outlineThickness={0.012} />
                  {activeLeftProp !== 'none' ? <HandPropMesh prop={activeLeftProp} timeSec={timeSec} /> : null}
                </group>
              </group>
            </group>

            {/* RIGHT ARM + PROP SOCKET */}
            <group
              position={[RIG_DIMENSIONS.shoulderOffsetX * shoulderW, RIG_DIMENSIONS.shoulderOffsetY, 0]}
              rotation={pose.rightShoulder}
            >
              <OutlinedRoundedBox args={[0.2, 0.36, 0.21]} radius={0.055} color={character.cloakColor ?? character.tunicColor} surfaceTexture="fabric" position={[0, -0.14, 0]} outlineThickness={0.013} />
              <group position={[0, -0.32, 0]} rotation={[pose.rightElbow, 0, 0]}>
                <OutlinedRoundedBox args={[0.17, 0.3, 0.18]} radius={0.045} color={character.tunicColor} surfaceTexture="fabric" position={[0, -0.13, 0]} outlineThickness={0.012} />
                <group position={[0, -0.3, 0.02]}>
                  <OutlinedRoundedBox args={[0.16, 0.16, 0.17]} radius={0.055} color={character.skinColor} outlineThickness={0.012} />
                  {activeRightProp !== 'none' ? <HandPropMesh prop={activeRightProp} timeSec={timeSec} /> : null}
                </group>
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
};

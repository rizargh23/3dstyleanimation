import type React from 'react';
import {
  ContactShadowDisc,
  OutlinedCapsule,
  OutlinedCylinder,
  OutlinedRoundedBox,
  OutlinedSphere,
} from '../core/materials';
import type { AnimalGaitType, AnimalSpeciesId } from '../../schema/animals';
import {
  computeAnimalGaitPose,
  mapAnimalSurfaceToTexture,
  SPECIES_SURFACE_MAP,
} from './animalGaits';

export interface ArticulatedAnimalProps {
  species: AnimalSpeciesId;
  gait?: AnimalGaitType;
  timeSec: number;
  position?: [number, number, number];
  rotationY?: number;
  scale?: number;
  phaseOffset?: number;
  speed?: number;
  coatColor?: string;
  secondaryColor?: string;
  saddleColor?: string;
  hasCargoPacks?: boolean;
  showContactShadow?: boolean;
  /** Optional rider mounted cleanly in the saddle socket (horse, camel, elephant) */
  children?: React.ReactNode;
}

const ZERO_POS: [number, number, number] = [0, 0, 0];

interface SpeciesPalette {
  coat: string;
  secondary: string;
  saddle: string;
}

const DEFAULT_PALETTES: Record<AnimalSpeciesId, SpeciesPalette> = {
  horse: { coat: '#5E3B26', secondary: '#1E1410', saddle: '#8B2E21' },
  camel: { coat: '#B38554', secondary: '#533B27', saddle: '#7E3524' },
  elephant: { coat: '#73777D', secondary: '#EFE6D2', saddle: '#8A2D28' },
  dog: { coat: '#A87444', secondary: '#4A311E', saddle: '#8B2E21' },
  wolf: { coat: '#6F747C', secondary: '#34383F', saddle: '#34383F' },
  sheep: { coat: '#EDE8DC', secondary: '#35312E', saddle: '#8B2E21' },
  ox: { coat: '#5A3D2E', secondary: '#E5DAC2', saddle: '#7A4C2C' },
  eagle: { coat: '#4C3626', secondary: '#F2EEE5', saddle: '#D19A36' },
  dove: { coat: '#F1EFEA', secondary: '#C9C4BA', saddle: '#D8A262' },
  raven: { coat: '#242730', secondary: '#3A4050', saddle: '#1B1D24' },
  crocodile: { coat: '#4A5D3B', secondary: '#2F3D24', saddle: '#7A8C58' },
};

/**
 * First-Class Smooth Organic Stylized Cel-Shaded 3D Animal & Creature System (v4.0).
 * Supports ALL 11 species with unmistakable silhouettes, procedural surface textures,
 * smooth capsule/sphere joints, and deterministic species-authentic gaits.
 */
export const ArticulatedAnimal: React.FC<ArticulatedAnimalProps> = ({
  species,
  gait = 'idle',
  timeSec,
  position = ZERO_POS,
  rotationY = 0,
  scale = 1,
  phaseOffset = 0,
  speed = 1,
  coatColor,
  secondaryColor,
  saddleColor,
  hasCargoPacks = false,
  showContactShadow = true,
  children,
}) => {
  const pal = DEFAULT_PALETTES[species];
  const coat = coatColor ?? pal.coat;
  const secondary = secondaryColor ?? pal.secondary;
  const saddle = saddleColor ?? pal.saddle;
  const surfaceTex = mapAnimalSurfaceToTexture(SPECIES_SURFACE_MAP[species]);
  const pose = computeAnimalGaitPose(species, gait, timeSec, phaseOffset, speed);

  const legOffsetsQuad = (
    x: number,
    y: number,
    zf: number,
    zb: number
  ): Array<[number, number, number]> => [
    [-x, y, zf],
    [x, y, zf],
    [-x, y, zb],
    [x, y, zb],
  ];

  // --- HORSE ---
  if (species === 'horse') {
    const legPos = legOffsetsQuad(0.24, 0.96, 0.52, -0.52);
    return (
      <group position={position} rotation={[0, rotationY, 0]} scale={[scale, scale, scale]}>
        {showContactShadow ? (
          <ContactShadowDisc position={[0, 0.02, 0]} radiusX={0.72} radiusZ={1.22} opacity={0.68} />
        ) : null}
        <group position={[0, pose.bodyBob, 0]} rotation={[pose.bodyPitch, 0, pose.bodyRoll]}>
          {/* Smooth organic barrel torso */}
          <OutlinedCapsule
            args={[0.34, 0.88, 10, 16]}
            color={coat}
            surfaceTexture={surfaceTex}
            position={[0, 1.24, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            outlineThickness={0.017}
          />
          <OutlinedSphere args={[0.36, 14, 12]} color={coat} surfaceTexture={surfaceTex} position={[0, 1.26, 0.44]} outlineThickness={0.016} />
          <OutlinedSphere args={[0.35, 14, 12]} color={coat} surfaceTexture={surfaceTex} position={[0, 1.22, -0.44]} outlineThickness={0.016} />

          {/* Saddle & blanket */}
          <OutlinedRoundedBox args={[0.8, 0.2, 0.72]} radius={0.07} color={saddle} surfaceTexture="fabric" position={[0, 1.54, -0.06]} outlineThickness={0.014} />
          <OutlinedRoundedBox args={[0.56, 0.14, 0.56]} radius={0.06} color="#3D2418" surfaceTexture="leather" position={[0, 1.63, -0.06]} outlineThickness={0.012} />

          {/* Arched neck, mane & sculpted head */}
          <group position={[0, 1.48, 0.62]} rotation={[-0.36 + pose.neckPitch, pose.neckYaw, 0]}>
            <OutlinedCapsule args={[0.17, 0.52, 8, 14]} color={coat} surfaceTexture={surfaceTex} position={[0, 0.3, 0.04]} outlineThickness={0.016} />
            <OutlinedRoundedBox args={[0.1, 0.64, 0.14]} radius={0.04} color={secondary} position={[0, 0.34, -0.16]} outlineThickness={0.012} />
            <group position={[0, 0.62, 0.18]} rotation={[0.72 + pose.headPitch, 0, 0]}>
              <OutlinedCapsule args={[0.14, 0.34, 8, 12]} color={coat} surfaceTexture={surfaceTex} rotation={[Math.PI / 2, 0, 0]} outlineThickness={0.015} />
              <OutlinedRoundedBox args={[0.28, 0.05, 0.1]} radius={0.02} color="#342016" surfaceTexture="leather" position={[0, 0, 0.14]} outlineThickness={0.01} />
              <OutlinedCapsule args={[0.036, 0.12, 6, 8]} color={coat} position={[-0.09, 0.15, -0.16]} rotation={[-0.25, 0, -0.12]} outlineThickness={0.01} />
              <OutlinedCapsule args={[0.036, 0.12, 6, 8]} color={coat} position={[0.09, 0.15, -0.16]} rotation={[-0.25, 0, 0.12]} outlineThickness={0.01} />
            </group>
          </group>

          {/* Sweeping tail */}
          <group position={[0, 1.32, -0.78]} rotation={[0.3 + pose.tailSwing, pose.tailYaw, 0]}>
            <OutlinedCapsule args={[0.075, 0.54, 8, 10]} color={secondary} position={[0, -0.28, -0.06]} outlineThickness={0.013} />
          </group>

          {/* Smooth 2-joint legs */}
          {legPos.map((lp, i) => {
            const leg = pose.legs[i] ?? { hip: 0, knee: 0 };
            return (
              <group key={i} position={lp} rotation={[leg.hip, 0, 0]}>
                <OutlinedSphere args={[0.1, 10, 8]} color={coat} surfaceTexture={surfaceTex} outlineThickness={0.012} />
                <OutlinedCapsule args={[0.088, 0.32, 6, 12]} color={coat} surfaceTexture={surfaceTex} position={[0, -0.22, 0]} outlineThickness={0.013} />
                <group position={[0, -0.44, 0]} rotation={[leg.knee, 0, 0]}>
                  <OutlinedSphere args={[0.078, 10, 8]} color={coat} surfaceTexture={surfaceTex} outlineThickness={0.011} />
                  <OutlinedCapsule args={[0.068, 0.32, 6, 12]} color={coat} surfaceTexture={surfaceTex} position={[0, -0.22, 0]} outlineThickness={0.012} />
                  <OutlinedCylinder args={[0.082, 0.095, 0.1, 10]} color={secondary} position={[0, -0.46, 0.02]} outlineThickness={0.011} />
                </group>
              </group>
            );
          })}

          {children ? <group position={[0, 1.24, -0.06]}>{children}</group> : null}
        </group>
      </group>
    );
  }

  // --- CAMEL ---
  if (species === 'camel') {
    const legPos = legOffsetsQuad(0.3, 1.15, 0.52, -0.52);
    return (
      <group position={position} rotation={[0, rotationY, 0]} scale={[scale, scale, scale]}>
        {showContactShadow ? (
          <ContactShadowDisc position={[0, 0.02, 0]} radiusX={0.82} radiusZ={1.25} opacity={0.68} />
        ) : null}
        <group position={[0, pose.bodyBob, 0]} rotation={[pose.bodyPitch, 0, pose.bodyRoll]}>
          {/* Smooth camel body & prominent central hump */}
          <OutlinedCapsule args={[0.4, 0.84, 10, 16]} color={coat} surfaceTexture={surfaceTex} position={[0, 1.48, 0]} rotation={[Math.PI / 2, 0, 0]} outlineThickness={0.018} />
          <OutlinedSphere args={[0.38, 14, 12]} color={coat} surfaceTexture={surfaceTex} position={[0, 1.94, -0.04]} scale={[0.88, 1.0, 1.1]} outlineThickness={0.017} />

          {/* Woven saddle & trim */}
          <OutlinedRoundedBox args={[0.94, 0.28, 0.84]} radius={0.07} color={saddle} surfaceTexture="fabric" position={[0, 1.84, -0.04]} outlineThickness={0.015} />
          <OutlinedRoundedBox args={[0.96, 0.08, 0.86]} radius={0.03} color="#D6A954" surfaceTexture="fabric" position={[0, 1.72, -0.04]} outlineThickness={0.012} />

          {hasCargoPacks ? (
            <>
              <OutlinedRoundedBox args={[0.3, 0.44, 0.64]} radius={0.08} color="#6B4C32" surfaceTexture="leather" position={[-0.58, 1.54, -0.05]} outlineThickness={0.015} />
              <OutlinedRoundedBox args={[0.3, 0.44, 0.64]} radius={0.08} color="#6B4C32" surfaceTexture="leather" position={[0.58, 1.54, -0.05]} outlineThickness={0.015} />
            </>
          ) : null}

          {/* S-curved camel neck & head */}
          <group position={[0, 1.42, 0.72]} rotation={[0.1 + pose.neckPitch * 0.5, pose.neckYaw, 0]}>
            <OutlinedCapsule args={[0.15, 0.44, 8, 12]} color={coat} surfaceTexture={surfaceTex} position={[0, -0.02, 0.22]} rotation={[1.25, 0, 0]} outlineThickness={0.016} />
            <group position={[0, 0.36, 0.48]} rotation={[-0.12 + pose.neckPitch * 0.6, 0, 0]}>
              <OutlinedCapsule args={[0.14, 0.58, 8, 12]} color={coat} surfaceTexture={surfaceTex} outlineThickness={0.016} />
              <group position={[0, 0.42, 0.14]} rotation={[0.08 + pose.headPitch, 0, 0]}>
                <OutlinedCapsule args={[0.14, 0.36, 8, 12]} color={coat} surfaceTexture={surfaceTex} rotation={[Math.PI / 2, 0, 0]} outlineThickness={0.015} />
                <OutlinedRoundedBox args={[0.32, 0.06, 0.12]} radius={0.02} color="#3C2418" surfaceTexture="leather" position={[0, 0, 0.14]} outlineThickness={0.01} />
                <OutlinedSphere args={[0.065, 8, 8]} color={coat} position={[-0.13, 0.14, -0.14]} outlineThickness={0.01} />
                <OutlinedSphere args={[0.065, 8, 8]} color={coat} position={[0.13, 0.14, -0.14]} outlineThickness={0.01} />
              </group>
            </group>
          </group>

          {/* Tail */}
          <OutlinedCapsule args={[0.048, 0.42, 6, 8]} color="#876038" position={[0, 1.32, -0.82]} rotation={[0.22 + pose.tailSwing, pose.tailYaw, 0]} outlineThickness={0.012} />

          {/* Smooth long pacing legs */}
          {legPos.map((lp, i) => {
            const leg = pose.legs[i] ?? { hip: 0, knee: 0 };
            return (
              <group key={i} position={lp} rotation={[leg.hip, 0, 0]}>
                <OutlinedSphere args={[0.11, 10, 8]} color={coat} surfaceTexture={surfaceTex} outlineThickness={0.013} />
                <OutlinedCapsule args={[0.095, 0.4, 6, 12]} color={coat} surfaceTexture={surfaceTex} position={[0, -0.28, 0]} outlineThickness={0.014} />
                <group position={[0, -0.56, 0]} rotation={[leg.knee, 0, 0]}>
                  <OutlinedSphere args={[0.09, 10, 8]} color={coat} surfaceTexture={surfaceTex} outlineThickness={0.012} />
                  <OutlinedCapsule args={[0.078, 0.38, 6, 12]} color={coat} surfaceTexture={surfaceTex} position={[0, -0.26, 0]} outlineThickness={0.013} />
                  <OutlinedCylinder args={[0.11, 0.13, 0.1, 12]} color={secondary} position={[0, -0.52, 0.02]} outlineThickness={0.012} />
                </group>
              </group>
            );
          })}

          {children ? <group position={[0, 1.66, -0.04]}>{children}</group> : null}
        </group>
      </group>
    );
  }

  // --- ELEPHANT ---
  if (species === 'elephant') {
    const legPos = legOffsetsQuad(0.46, 1.12, 0.62, -0.62);
    return (
      <group position={position} rotation={[0, rotationY, 0]} scale={[scale, scale, scale]}>
        {showContactShadow ? (
          <ContactShadowDisc position={[0, 0.02, 0]} radiusX={1.18} radiusZ={1.55} opacity={0.72} />
        ) : null}
        <group position={[0, pose.bodyBob, 0]} rotation={[pose.bodyPitch, 0, pose.bodyRoll]}>
          {/* Massive barrel torso */}
          <OutlinedSphere args={[0.78, 16, 14]} color={coat} surfaceTexture={surfaceTex} position={[0, 1.48, 0]} scale={[0.92, 0.88, 1.32]} outlineThickness={0.02} />
          <OutlinedRoundedBox args={[1.28, 0.24, 0.96]} radius={0.08} color={saddle} surfaceTexture="fabric" position={[0, 2.02, -0.04]} outlineThickness={0.016} />

          {/* Dome head, flapping ears, curved ivory tusks & 3-segment trunk */}
          <group position={[0, 1.72, 1.02]} rotation={[pose.neckPitch, pose.neckYaw, 0]}>
            <OutlinedSphere args={[0.5, 16, 14]} color={coat} surfaceTexture={surfaceTex} scale={[0.92, 0.98, 0.95]} outlineThickness={0.019} />

            {/* Large flapping fan ears */}
            <group position={[-0.44, 0.06, -0.1]} rotation={[0, -0.32 - pose.earFlap, 0.08]}>
              <OutlinedSphere args={[0.38, 12, 10]} color={coat} surfaceTexture={surfaceTex} scale={[0.22, 1.15, 0.85]} outlineThickness={0.015} />
            </group>
            <group position={[0.44, 0.06, -0.1]} rotation={[0, 0.32 + pose.earFlap, -0.08]}>
              <OutlinedSphere args={[0.38, 12, 10]} color={coat} surfaceTexture={surfaceTex} scale={[0.22, 1.15, 0.85]} outlineThickness={0.015} />
            </group>

            {/* Curved ivory tusks */}
            <group position={[-0.22, -0.22, 0.32]} rotation={[0.52, -0.16, 0]}>
              <OutlinedCapsule args={[0.055, 0.42, 6, 10]} color={secondary} position={[0, -0.14, 0.14]} rotation={[0.95, 0, 0]} outlineThickness={0.012} />
            </group>
            <group position={[0.22, -0.22, 0.32]} rotation={[0.52, 0.16, 0]}>
              <OutlinedCapsule args={[0.055, 0.42, 6, 10]} color={secondary} position={[0, -0.14, 0.14]} rotation={[0.95, 0, 0]} outlineThickness={0.012} />
            </group>

            {/* 3-segment articulated trunk */}
            <group position={[0, -0.16, 0.42]} rotation={[-0.12 - pose.trunkBend * 0.45, pose.trunkSwing * 0.5, 0]}>
              <OutlinedCapsule args={[0.145, 0.3, 8, 12]} color={coat} surfaceTexture={surfaceTex} position={[0, -0.18, 0.04]} outlineThickness={0.015} />
              <group position={[0, -0.38, 0.06]} rotation={[-0.18 - pose.trunkBend * 0.65, pose.trunkSwing * 0.4, 0]}>
                <OutlinedCapsule args={[0.115, 0.3, 8, 12]} color={coat} surfaceTexture={surfaceTex} position={[0, -0.18, 0.03]} outlineThickness={0.014} />
                <group position={[0, -0.38, 0.04]} rotation={[-0.24 - pose.trunkBend * 0.75, 0, 0]}>
                  <OutlinedCapsule args={[0.088, 0.24, 6, 10]} color={coat} surfaceTexture={surfaceTex} position={[0, -0.14, 0.02]} outlineThickness={0.013} />
                </group>
              </group>
            </group>
          </group>

          {/* Tufted tail */}
          <OutlinedCapsule args={[0.045, 0.52, 6, 8]} color={coat} position={[0, 1.32, -1.04]} rotation={[0.18 + pose.tailSwing, 0, 0]} outlineThickness={0.012} />

          {/* Heavy pillar legs */}
          {legPos.map((lp, i) => {
            const leg = pose.legs[i] ?? { hip: 0, knee: 0 };
            return (
              <group key={i} position={lp} rotation={[leg.hip, 0, 0]}>
                <OutlinedCapsule args={[0.21, 0.38, 8, 14]} color={coat} surfaceTexture={surfaceTex} position={[0, -0.24, 0]} outlineThickness={0.016} />
                <group position={[0, -0.52, 0]} rotation={[leg.knee, 0, 0]}>
                  <OutlinedCapsule args={[0.19, 0.36, 8, 14]} color={coat} surfaceTexture={surfaceTex} position={[0, -0.24, 0]} outlineThickness={0.015} />
                  <OutlinedCylinder args={[0.21, 0.23, 0.14, 12]} color="#5C6066" position={[0, -0.52, 0.02]} outlineThickness={0.014} />
                </group>
              </group>
            );
          })}

          {children ? <group position={[0, 1.72, -0.02]}>{children}</group> : null}
        </group>
      </group>
    );
  }

  // --- DOG & WOLF ---
  if (species === 'dog' || species === 'wolf') {
    const isWolf = species === 'wolf';
    const bodyW = isWolf ? 0.2 : 0.18;
    const legH = isWolf ? 0.28 : 0.22;
    const hipY = isWolf ? 0.56 : 0.46;
    const legPos = legOffsetsQuad(isWolf ? 0.15 : 0.14, hipY, isWolf ? 0.34 : 0.28, isWolf ? -0.34 : -0.28);
    return (
      <group position={position} rotation={[0, rotationY, 0]} scale={[scale, scale, scale]}>
        {showContactShadow ? (
          <ContactShadowDisc position={[0, 0.015, 0]} radiusX={0.38} radiusZ={0.62} opacity={0.58} />
        ) : null}
        <group position={[0, pose.bodyBob, 0]} rotation={[pose.bodyPitch, 0, pose.bodyRoll]}>
          <OutlinedCapsule args={[bodyW, isWolf ? 0.58 : 0.44, 8, 14]} color={coat} surfaceTexture={surfaceTex} position={[0, hipY + 0.08, 0]} rotation={[Math.PI / 2, 0, 0]} outlineThickness={0.014} />
          {isWolf ? (
            <OutlinedSphere args={[0.23, 12, 10]} color={secondary} surfaceTexture={surfaceTex} position={[0, hipY + 0.12, 0.26]} outlineThickness={0.013} />
          ) : null}

          {/* Head, muzzle & ears */}
          <group position={[0, hipY + 0.24, isWolf ? 0.42 : 0.34]} rotation={[pose.neckPitch, pose.neckYaw, 0]}>
            <OutlinedSphere args={[isWolf ? 0.16 : 0.15, 12, 10]} color={coat} surfaceTexture={surfaceTex} outlineThickness={0.013} />
            <OutlinedCapsule args={[0.068, isWolf ? 0.2 : 0.14, 6, 10]} color={coat} position={[0, -0.04, isWolf ? 0.19 : 0.15]} rotation={[Math.PI / 2, 0, 0]} outlineThickness={0.011} />
            <OutlinedSphere args={[0.04, 8, 8]} color="#1B1918" position={[0, -0.02, isWolf ? 0.3 : 0.24]} outlineThickness={0.008} />
            <OutlinedCapsule args={[0.036, 0.1, 6, 8]} color={secondary} position={[-0.09, 0.14, -0.02]} rotation={[0, 0, isWolf ? 0.2 : 0.55]} outlineThickness={0.009} />
            <OutlinedCapsule args={[0.036, 0.1, 6, 8]} color={secondary} position={[0.09, 0.14, -0.02]} rotation={[0, 0, isWolf ? -0.2 : -0.55]} outlineThickness={0.009} />
          </group>

          {/* Expressive tail */}
          <group position={[0, hipY + 0.14, isWolf ? -0.44 : -0.36]} rotation={[pose.tailSwing - (isWolf ? 0.7 : 0.2), pose.tailYaw, 0]}>
            <OutlinedCapsule args={[isWolf ? 0.062 : 0.045, isWolf ? 0.36 : 0.24, 6, 10]} color={isWolf ? secondary : coat} position={[0, 0.14, -0.14]} rotation={[-0.85, 0, 0]} outlineThickness={0.011} />
          </group>

          {legPos.map((lp, i) => {
            const leg = pose.legs[i] ?? { hip: 0, knee: 0 };
            return (
              <group key={i} position={lp} rotation={[leg.hip, 0, 0]}>
                <OutlinedCapsule args={[0.058, legH * 0.65, 6, 10]} color={coat} surfaceTexture={surfaceTex} position={[0, -legH * 0.55, 0]} outlineThickness={0.011} />
                <group position={[0, -legH, 0]} rotation={[leg.knee, 0, 0]}>
                  <OutlinedCapsule args={[0.048, legH * 0.62, 6, 10]} color={coat} surfaceTexture={surfaceTex} position={[0, -legH * 0.45, 0]} outlineThickness={0.01} />
                  <OutlinedSphere args={[0.052, 8, 8]} color={secondary} position={[0, -legH * 0.9, 0.02]} scale={[0.9, 0.65, 1.25]} outlineThickness={0.009} />
                </group>
              </group>
            );
          })}
        </group>
      </group>
    );
  }

  // --- SHEEP ---
  if (species === 'sheep') {
    const legPos = legOffsetsQuad(0.18, 0.46, 0.28, -0.28);
    return (
      <group position={position} rotation={[0, rotationY, 0]} scale={[scale, scale, scale]}>
        {showContactShadow ? (
          <ContactShadowDisc position={[0, 0.015, 0]} radiusX={0.48} radiusZ={0.62} opacity={0.6} />
        ) : null}
        <group position={[0, pose.bodyBob, 0]} rotation={[pose.bodyPitch, 0, pose.bodyRoll]}>
          {/* Fluffy layered wool silhouette */}
          <OutlinedSphere args={[0.36, 12, 10]} color={coat} surfaceTexture={surfaceTex} position={[0, 0.66, 0]} scale={[0.95, 0.88, 1.24]} outlineThickness={0.015} />
          <OutlinedSphere args={[0.24, 10, 8]} color={coat} surfaceTexture={surfaceTex} position={[-0.2, 0.72, 0.14]} outlineThickness={0.012} />
          <OutlinedSphere args={[0.24, 10, 8]} color={coat} surfaceTexture={surfaceTex} position={[0.2, 0.72, -0.1]} outlineThickness={0.012} />
          <OutlinedSphere args={[0.22, 10, 8]} color={coat} surfaceTexture={surfaceTex} position={[0, 0.82, 0.04]} outlineThickness={0.012} />
          <OutlinedSphere args={[0.18, 10, 8]} color={coat} surfaceTexture={surfaceTex} position={[0, 0.68, -0.44]} outlineThickness={0.011} />

          {/* Darker face & floppy ears */}
          <group position={[0, 0.72, 0.48]} rotation={[pose.neckPitch, pose.neckYaw, 0]}>
            <OutlinedCapsule args={[0.13, 0.14, 8, 10]} color={secondary} position={[0, -0.02, 0.08]} rotation={[Math.PI / 2 + 0.25, 0, 0]} outlineThickness={0.012} />
            <OutlinedSphere args={[0.055, 8, 8]} color={secondary} position={[-0.14, 0.06, -0.02]} scale={[1.35, 0.55, 0.7]} outlineThickness={0.009} />
            <OutlinedSphere args={[0.055, 8, 8]} color={secondary} position={[0.14, 0.06, -0.02]} scale={[1.35, 0.55, 0.7]} outlineThickness={0.009} />
          </group>

          {legPos.map((lp, i) => {
            const leg = pose.legs[i] ?? { hip: 0, knee: 0 };
            return (
              <group key={i} position={lp} rotation={[leg.hip, 0, 0]}>
                <OutlinedCapsule args={[0.052, 0.16, 6, 8]} color={secondary} position={[0, -0.11, 0]} outlineThickness={0.01} />
                <group position={[0, -0.22, 0]} rotation={[leg.knee, 0, 0]}>
                  <OutlinedCapsule args={[0.045, 0.16, 6, 8]} color={secondary} position={[0, -0.12, 0]} outlineThickness={0.01} />
                </group>
              </group>
            );
          })}
        </group>
      </group>
    );
  }

  // --- OX ---
  if (species === 'ox') {
    const legPos = legOffsetsQuad(0.32, 0.84, 0.52, -0.52);
    return (
      <group position={position} rotation={[0, rotationY, 0]} scale={[scale, scale, scale]}>
        {showContactShadow ? (
          <ContactShadowDisc position={[0, 0.02, 0]} radiusX={0.86} radiusZ={1.24} opacity={0.68} />
        ) : null}
        <group position={[0, pose.bodyBob, 0]} rotation={[pose.bodyPitch, 0, pose.bodyRoll]}>
          <OutlinedCapsule args={[0.44, 0.9, 10, 14]} color={coat} surfaceTexture={surfaceTex} position={[0, 1.12, 0]} rotation={[Math.PI / 2, 0, 0]} outlineThickness={0.018} />
          {/* Prominent humped muscular shoulders */}
          <OutlinedSphere args={[0.42, 12, 10]} color={coat} surfaceTexture={surfaceTex} position={[0, 1.44, 0.42]} scale={[0.92, 1.0, 1.05]} outlineThickness={0.016} />

          {/* Broad head & curved ivory horns */}
          <group position={[0, 1.18, 0.82]} rotation={[pose.neckPitch, pose.neckYaw, 0]}>
            <OutlinedRoundedBox args={[0.42, 0.42, 0.5]} radius={0.1} color={coat} surfaceTexture={surfaceTex} outlineThickness={0.015} />
            <OutlinedCapsule args={[0.045, 0.3, 6, 10]} color={secondary} position={[-0.28, 0.22, -0.02]} rotation={[0.25, 0, 0.95]} outlineThickness={0.011} />
            <OutlinedCapsule args={[0.045, 0.3, 6, 10]} color={secondary} position={[0.28, 0.22, -0.02]} rotation={[0.25, 0, -0.95]} outlineThickness={0.011} />
            <OutlinedRoundedBox args={[0.3, 0.14, 0.12]} radius={0.04} color="#2F221C" position={[0, -0.08, 0.25]} outlineThickness={0.01} />
          </group>

          {/* Tufted tail */}
          <OutlinedCapsule args={[0.045, 0.56, 6, 8]} color={coat} position={[0, 0.94, -0.84]} rotation={[0.15 + pose.tailSwing, 0, 0]} outlineThickness={0.012} />

          {legPos.map((lp, i) => {
            const leg = pose.legs[i] ?? { hip: 0, knee: 0 };
            return (
              <group key={i} position={lp} rotation={[leg.hip, 0, 0]}>
                <OutlinedCapsule args={[0.12, 0.28, 6, 10]} color={coat} surfaceTexture={surfaceTex} position={[0, -0.2, 0]} outlineThickness={0.013} />
                <group position={[0, -0.4, 0]} rotation={[leg.knee, 0, 0]}>
                  <OutlinedCapsule args={[0.095, 0.28, 6, 10]} color={coat} surfaceTexture={surfaceTex} position={[0, -0.2, 0]} outlineThickness={0.012} />
                  <OutlinedCylinder args={[0.1, 0.115, 0.1, 10]} color="#261D18" position={[0, -0.4, 0.02]} outlineThickness={0.011} />
                </group>
              </group>
            );
          })}
        </group>
      </group>
    );
  }

  // --- BIRDS: eagle, dove, raven ---
  if (species === 'eagle' || species === 'dove' || species === 'raven') {
    const isEagle = species === 'eagle';
    const isDove = species === 'dove';
    const bScale = isEagle ? 1.25 : isDove ? 0.68 : 0.92;
    const wingSpan = isEagle ? 0.88 : isDove ? 0.54 : 0.68;
    const headColor = isEagle ? secondary : coat;
    const foldAngle = pose.wingFold * 1.15;
    const isAirborne = gait === 'fly' || gait === 'glide' || gait === 'land';

    return (
      <group
        position={position}
        rotation={[0, rotationY, 0]}
        scale={[scale * bScale, scale * bScale, scale * bScale]}
      >
        {showContactShadow && !isAirborne ? (
          <ContactShadowDisc position={[0, 0.015, 0]} radiusX={0.28} radiusZ={0.36} opacity={0.48} />
        ) : null}
        <group
          position={[0, (isAirborne ? 0 : 0.34) + pose.bodyBob, 0]}
          rotation={[pose.bodyPitch, 0, pose.bodyRoll]}
        >
          {/* Streamlined bird body */}
          <OutlinedCapsule args={[0.16, 0.36, 8, 12]} color={coat} surfaceTexture={surfaceTex} rotation={[Math.PI / 2 - 0.12, 0, 0]} outlineThickness={0.012} />

          {/* Head & beak */}
          <group position={[0, 0.12, 0.28]} rotation={[pose.neckPitch + pose.headPitch, pose.neckYaw, 0]}>
            <OutlinedSphere args={[0.12, 10, 8]} color={headColor} surfaceTexture={surfaceTex} outlineThickness={0.011} />
            <OutlinedCylinder args={[0.008, 0.042, 0.14, 8]} color={saddle} position={[0, -0.02, 0.14]} rotation={[Math.PI / 2 + 0.18, 0, 0]} outlineThickness={0.009} />
          </group>

          {/* Articulated Left Wing (inner + outer sweeping tip) */}
          <group
            position={[-0.14, 0.06, 0.06]}
            rotation={[foldAngle * 0.25, -foldAngle * 0.72, -pose.wingFlapL - foldAngle * 0.9]}
          >
            <OutlinedRoundedBox args={[wingSpan * 0.56, 0.05, 0.3]} radius={0.02} color={coat} surfaceTexture={surfaceTex} position={[-wingSpan * 0.28, 0, -0.02]} outlineThickness={0.01} />
            <group position={[-wingSpan * 0.54, 0, 0]} rotation={[0, -foldAngle * 0.18, -pose.wingFlapL * 0.28]}>
              <OutlinedRoundedBox args={[wingSpan * 0.52, 0.036, 0.22]} radius={0.016} color={coat} surfaceTexture={surfaceTex} position={[-wingSpan * 0.25, 0, -0.04]} outlineThickness={0.009} />
            </group>
          </group>

          {/* Articulated Right Wing */}
          <group
            position={[0.14, 0.06, 0.06]}
            rotation={[foldAngle * 0.25, foldAngle * 0.72, pose.wingFlapR + foldAngle * 0.9]}
          >
            <OutlinedRoundedBox args={[wingSpan * 0.56, 0.05, 0.3]} radius={0.02} color={coat} surfaceTexture={surfaceTex} position={[wingSpan * 0.28, 0, -0.02]} outlineThickness={0.01} />
            <group position={[wingSpan * 0.54, 0, 0]} rotation={[0, foldAngle * 0.18, pose.wingFlapR * 0.28]}>
              <OutlinedRoundedBox args={[wingSpan * 0.52, 0.036, 0.22]} radius={0.016} color={coat} surfaceTexture={surfaceTex} position={[wingSpan * 0.25, 0, -0.04]} outlineThickness={0.009} />
            </group>
          </group>

          {/* Fanned tail */}
          <group position={[0, 0.02, -0.26]} rotation={[pose.tailSwing, 0, 0]}>
            <OutlinedRoundedBox args={[0.28, 0.032, 0.34]} radius={0.012} color={isEagle ? secondary : coat} position={[0, 0, -0.14]} outlineThickness={0.009} />
          </group>

          {/* Legs / Talons */}
          {[-0.08, 0.08].map((lx, i) => {
            const leg = pose.legs[i] ?? { hip: 0, knee: 0 };
            return (
              <group key={i} position={[lx, -0.12, -0.02]} rotation={[leg.hip, 0, 0]}>
                <OutlinedCapsule args={[0.022, 0.16, 4, 6]} color={saddle} position={[0, -0.1, 0]} outlineThickness={0.007} />
              </group>
            );
          })}
        </group>
      </group>
    );
  }

  // --- CROCODILE ---
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={[scale, scale, scale]}>
      {showContactShadow ? (
        <ContactShadowDisc position={[0, 0.015, 0]} radiusX={0.62} radiusZ={1.75} opacity={0.65} />
      ) : null}
      <group position={[0, 0.22 + pose.bodyBob, 0]} rotation={[pose.bodyPitch, pose.spineWave * 0.35, pose.bodyRoll]}>
        {/* Low wide armored torso */}
        <OutlinedCapsule args={[0.24, 1.05, 8, 12]} color={coat} surfaceTexture={surfaceTex} rotation={[Math.PI / 2, 0, 0]} scale={[1.22, 0.72, 1.0]} outlineThickness={0.015} />

        {/* Dorsal scute plates */}
        {[-0.4, -0.15, 0.1, 0.35].map((sz, i) => (
          <OutlinedRoundedBox
            key={i}
            args={[0.16, 0.08, 0.16]}
            radius={0.02}
            color={secondary}
            position={[0, 0.19, sz]}
            outlineThickness={0.01}
          />
        ))}

        {/* Elongated flat snout & eye ridges */}
        <group position={[0, 0.02, 0.68]} rotation={[pose.neckPitch, pose.neckYaw, 0]}>
          <OutlinedRoundedBox args={[0.36, 0.18, 0.38]} radius={0.05} color={coat} surfaceTexture={surfaceTex} position={[0, 0.02, 0.1]} outlineThickness={0.013} />
          <OutlinedRoundedBox args={[0.24, 0.11, 0.68]} radius={0.04} color={coat} surfaceTexture={surfaceTex} position={[0, -0.02, 0.56]} outlineThickness={0.012} />
          <OutlinedSphere args={[0.045, 8, 8]} color={secondary} position={[-0.12, 0.13, 0.18]} outlineThickness={0.008} />
          <OutlinedSphere args={[0.045, 8, 8]} color={secondary} position={[0.12, 0.13, 0.18]} outlineThickness={0.008} />
        </group>

        {/* 3-segment swaying tapered tail */}
        <group position={[0, 0, -0.68]} rotation={[0, pose.tailYaw * 0.55, 0]}>
          <OutlinedCapsule args={[0.16, 0.44, 6, 10]} color={coat} surfaceTexture={surfaceTex} position={[0, 0, -0.26]} rotation={[Math.PI / 2, 0, 0]} scale={[1.0, 0.72, 1.0]} outlineThickness={0.013} />
          <group position={[0, 0, -0.52]} rotation={[0, pose.tailYaw * 0.7, 0]}>
            <OutlinedCapsule args={[0.11, 0.42, 6, 10]} color={coat} surfaceTexture={surfaceTex} position={[0, 0, -0.26]} rotation={[Math.PI / 2, 0, 0]} scale={[0.92, 0.7, 1.0]} outlineThickness={0.012} />
            <group position={[0, 0, -0.5]} rotation={[0, pose.tailYaw * 0.8, 0]}>
              <OutlinedCapsule args={[0.068, 0.34, 6, 8]} color={secondary} position={[0, 0, -0.22]} rotation={[Math.PI / 2, 0, 0]} outlineThickness={0.01} />
            </group>
          </group>
        </group>

        {/* Sprawling lateral crawl legs */}
        {legOffsetsQuad(0.32, -0.02, 0.42, -0.4).map((lp, i) => {
          const leg = pose.legs[i] ?? { hip: 0, knee: 0, hipZ: i % 2 === 0 ? -0.45 : 0.45 };
          const sign = i % 2 === 0 ? -1 : 1;
          return (
            <group key={i} position={lp} rotation={[leg.hip, 0, leg.hipZ ?? sign * 0.45]}>
              <OutlinedCapsule args={[0.072, 0.24, 6, 8]} color={coat} surfaceTexture={surfaceTex} position={[sign * 0.14, -0.06, 0]} rotation={[0, 0, sign * 1.1]} outlineThickness={0.011} />
              <OutlinedSphere args={[0.078, 8, 8]} color={secondary} position={[sign * 0.24, -0.14, 0.04]} scale={[1.15, 0.55, 1.3]} outlineThickness={0.009} />
            </group>
          );
        })}
      </group>
    </group>
  );
};

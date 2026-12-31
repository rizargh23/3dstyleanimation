import type React from 'react';
import type {
  BackAccessoryType,
  CharacterReference3D,
  OutfitStyleId,
} from '../../schema/rig';
import {
  OutlinedCapsule,
  OutlinedCylinder,
  OutlinedRoundedBox,
  OutlinedSphere,
} from '../core/materials';
import type { SurfaceTextureKind } from '../core/textures';
import { type BodyProportionSpec, computeWardrobeFitScale } from './anatomy';

const NO_DEFAULT_CAPE_STYLES = new Set<OutfitStyleId>([
  'alpine-parka',
  'modern-suit',
  'industrial-coverall',
  'lab-scientist',
  'casual-civilian',
  'maritime-naval',
  'southeast-asian-court',
  'military-uniform',
]);

/**
 * Resolves the theme-authentic `OutfitStyleId` for a character.
 * Uses `character.outfitStyle` when explicitly provided; otherwise infers accurately
 * from `headgear`, `periodAndAge`, `historicalRole`, and `consistencyNotes` so
 * existing legacy episodes remain faithful without manual migration.
 */
export function resolveOutfitStyle(character: CharacterReference3D): OutfitStyleId {
  if (character.outfitStyle) {
    return character.outfitStyle;
  }

  switch (character.headgear) {
    case 'hard-hat':
      return 'industrial-coverall';
    case 'alpine-beanie':
    case 'alpine-hood-goggles':
    case 'ushanka-winter':
      return 'alpine-parka';
    case 'bicorne-napoleon':
    case 'peaked-officer-cap':
    case 'ww2-helmet-brodie':
      return 'military-uniform';
    case 'turban-arabian':
    case 'headwrap-desert':
      return 'desert-robe';
    case 'javanese-udheng-13c':
    case 'javanese-crown-13c':
      return 'southeast-asian-court';
    case 'mughal-pagri':
    case 'headscarf-draped':
      return 'royal-gown';
    case 'fedora-classic':
      return 'modern-suit';
    default:
      break;
  }

  const meta =
    `${character.periodAndAge} ${character.historicalRole} ${character.consistencyNotes}`.toLowerCase();

  if (/(everest|alpine|mountaineer|sherpa|parka|summit|arctic|antarctic|blizzard)/.test(meta)) {
    return 'alpine-parka';
  }
  if (/(lab coat|scientist|physicist|chemist|biologist|doctor|researcher|laboratory)/.test(meta)) {
    return 'lab-scientist';
  }
  if (/(naval|admiral|sailor|maritime|submarine|fleet captain|seaman)/.test(meta)) {
    return 'maritime-naval';
  }
  if (/(suit|diplomat|president|prime minister|executive|banker|politician|press)/.test(meta)) {
    return 'modern-suit';
  }
  if (/(reactor|factory|technician|plant worker|mechanic|industrial|operator)/.test(meta)) {
    return 'industrial-coverall';
  }
  if (/(emperor|empress|shah|sultan|queen|royal|mughal|gown|palace|aristocrat)/.test(meta)) {
    return 'royal-gown';
  }
  if (/(general|colonel|soldier|officer|army|military|commander|regiment|infantry)/.test(meta)) {
    return 'military-uniform';
  }
  if (/(civilian|journalist|writer|teacher|student|commuter)/.test(meta)) {
    return 'casual-civilian';
  }

  return 'historical-tunic';
}

/**
 * Resolves the back attachment / cloak for a character.
 * Guarantees modern, alpine, industrial, lab, naval, and civilian outfits NEVER get
 * an unintended flapping medieval cape unless `character.backAccessory === 'cloak-draped'`.
 */
export function resolveBackAccessory(
  character: CharacterReference3D,
  style: OutfitStyleId
): BackAccessoryType {
  if (character.backAccessory !== undefined) {
    return character.backAccessory;
  }
  if (NO_DEFAULT_CAPE_STYLES.has(style)) {
    return 'none';
  }
  if (character.cloakColor) {
    return 'cloak-draped';
  }
  return 'none';
}

/**
 * Resolves cohesive upper/lower sleeve colors, surface textures, and hand style
 * so modern/alpine outfits never render mismatched cape-colored upper sleeves.
 */
export function resolveSleeveStyle(
  character: CharacterReference3D,
  style: OutfitStyleId
): {
  upperColor: string;
  lowerColor: string;
  surfaceTexture: SurfaceTextureKind;
  isMitten: boolean;
  mittenColor: string;
  armScale: number;
} {
  switch (style) {
    case 'alpine-parka':
      return {
        upperColor: character.tunicColor,
        lowerColor: character.tunicColor,
        surfaceTexture: 'quilted-down',
        isMitten: true,
        mittenColor: character.bootColor || '#1F2733',
        armScale: 1.18,
      };
    case 'modern-suit':
    case 'military-uniform':
    case 'industrial-coverall':
    case 'lab-scientist':
    case 'maritime-naval':
    case 'casual-civilian':
      return {
        upperColor: character.tunicColor,
        lowerColor: character.tunicColor,
        surfaceTexture: 'fabric',
        isMitten: false,
        mittenColor: character.bootColor,
        armScale: style === 'maritime-naval' ? 1.08 : 1.0,
      };
    case 'southeast-asian-court':
      return {
        upperColor: character.tunicColor,
        lowerColor: character.tunicColor,
        surfaceTexture: 'fabric',
        isMitten: false,
        mittenColor: character.bootColor,
        armScale: 0.98,
      };
    default:
      return {
        upperColor: character.cloakColor ?? character.tunicColor,
        lowerColor: character.tunicColor,
        surfaceTexture: 'fabric',
        isMitten: false,
        mittenColor: character.bootColor,
        armScale: 1.0,
      };
  }
}

export interface TorsoOutfitMeshProps {
  style: OutfitStyleId;
  character: CharacterReference3D;
  shoulderW: number;
  /** v5.0 Optional anatomical proportion spec for fitted silhouette scaling */
  anatomy?: BodyProportionSpec;
}

const TorsoOutfitMeshInner: React.FC<Omit<TorsoOutfitMeshProps, 'anatomy'>> = ({
  style,
  character,
  shoulderW,
}) => {
  const tunic = character.tunicColor;
  const accent = character.accentColor ?? character.sashColor ?? '#C9A24D';
  const belt = character.sashColor ?? '#3A281D';
  const secondary = character.cloakColor ?? '#2B3648';

  switch (style) {
    case 'alpine-parka':
      return (
        <group>
          {/* Puffy horizontal baffled down-jacket segments */}
          <OutlinedRoundedBox
            args={[0.72 * shoulderW, 0.17, 0.45]}
            radius={0.075}
            color={tunic}
            surfaceTexture="quilted-down"
            position={[0, 0.47, 0]}
            outlineThickness={0.015}
          />
          <OutlinedRoundedBox
            args={[0.74 * shoulderW, 0.17, 0.47]}
            radius={0.078}
            color={tunic}
            surfaceTexture="quilted-down"
            position={[0, 0.32, 0]}
            outlineThickness={0.015}
          />
          <OutlinedRoundedBox
            args={[0.73 * shoulderW, 0.17, 0.46]}
            radius={0.075}
            color={tunic}
            surfaceTexture="quilted-down"
            position={[0, 0.17, 0]}
            outlineThickness={0.015}
          />
          <OutlinedRoundedBox
            args={[0.7 * shoulderW, 0.13, 0.44]}
            radius={0.06}
            color={tunic}
            surfaceTexture="quilted-down"
            position={[0, 0.04, 0]}
            outlineThickness={0.014}
          />
          {/* Reinforced dark shoulder yoke patches */}
          <OutlinedRoundedBox
            args={[0.74 * shoulderW, 0.11, 0.42]}
            radius={0.045}
            color={secondary}
            surfaceTexture="fabric"
            position={[0, 0.54, -0.01]}
            outlineThickness={0.012}
          />
          {/* High insulated storm collar */}
          <OutlinedCylinder
            args={[0.22, 0.24, 0.14, 16]}
            color={secondary}
            surfaceTexture="quilted-down"
            position={[0, 0.6, 0]}
            outlineThickness={0.012}
          />
          {/* Center wind-flap zipper placket */}
          <OutlinedRoundedBox
            args={[0.075, 0.56, 0.04]}
            radius={0.015}
            color={secondary}
            position={[0, 0.29, 0.23]}
            outlineThickness={0.009}
          />
          {/* Climbing harness chest straps & waist buckle (no diagonal royal sash) */}
          <OutlinedRoundedBox
            args={[0.055, 0.54, 0.48]}
            radius={0.012}
            color="#262C35"
            position={[-0.19 * shoulderW, 0.29, 0]}
            outlineThickness={0.008}
          />
          <OutlinedRoundedBox
            args={[0.055, 0.54, 0.48]}
            radius={0.012}
            color="#262C35"
            position={[0.19 * shoulderW, 0.29, 0]}
            outlineThickness={0.008}
          />
          <OutlinedRoundedBox
            args={[0.75 * shoulderW, 0.085, 0.48]}
            radius={0.02}
            color="#262C35"
            position={[0, 0.04, 0]}
            outlineThickness={0.011}
          />
          <OutlinedRoundedBox
            args={[0.09, 0.065, 0.04]}
            radius={0.012}
            color={accent}
            surfaceTexture="metal"
            position={[0, 0.04, 0.24]}
            outlineThickness={0.008}
          />
        </group>
      );

    case 'modern-suit':
      return (
        <group>
          {/* Tailored suit jacket body */}
          <OutlinedRoundedBox
            args={[0.64 * shoulderW, 0.57, 0.37]}
            radius={0.055}
            color={tunic}
            surfaceTexture="fabric"
            position={[0, 0.28, 0]}
            outlineThickness={0.015}
          />
          {/* Crisp light dress shirt V-front */}
          <OutlinedRoundedBox
            args={[0.21, 0.28, 0.04]}
            radius={0.012}
            color="#F3F5F9"
            position={[0, 0.43, 0.175]}
            outlineLayer="none"
          />
          {/* Necktie knot + blade */}
          <OutlinedRoundedBox
            args={[0.068, 0.055, 0.032]}
            radius={0.012}
            color={accent}
            position={[0, 0.525, 0.195]}
            outlineThickness={0.007}
          />
          <OutlinedRoundedBox
            args={[0.054, 0.23, 0.024]}
            radius={0.01}
            color={accent}
            position={[0, 0.39, 0.193]}
            outlineThickness={0.007}
          />
          {/* Structured V-notch lapels */}
          <OutlinedRoundedBox
            args={[0.085, 0.31, 0.035]}
            radius={0.012}
            color={tunic}
            surfaceTexture="fabric"
            position={[-0.11, 0.42, 0.188]}
            rotation={[0, 0, -0.22]}
            outlineThickness={0.009}
          />
          <OutlinedRoundedBox
            args={[0.085, 0.31, 0.035]}
            radius={0.012}
            color={tunic}
            surfaceTexture="fabric"
            position={[0.11, 0.42, 0.188]}
            rotation={[0, 0, 0.22]}
            outlineThickness={0.009}
          />
          {/* Left chest pocket square */}
          <OutlinedRoundedBox
            args={[0.078, 0.032, 0.02]}
            radius={0.006}
            color="#F3F5F9"
            position={[0.16 * shoulderW, 0.41, 0.188]}
            rotation={[0, 0, 0.08]}
            outlineThickness={0.006}
          />
          {/* Two tailored jacket buttons */}
          <OutlinedSphere
            args={[0.019, 10, 8]}
            color="#1E232B"
            position={[0, 0.23, 0.192]}
            outlineLayer="none"
          />
          <OutlinedSphere
            args={[0.019, 10, 8]}
            color="#1E232B"
            position={[0, 0.13, 0.192]}
            outlineLayer="none"
          />
        </group>
      );

    case 'military-uniform':
      return (
        <group>
          {/* Structured uniform tunic */}
          <OutlinedRoundedBox
            args={[0.65 * shoulderW, 0.58, 0.38]}
            radius={0.055}
            color={tunic}
            surfaceTexture="fabric"
            position={[0, 0.28, 0]}
            outlineThickness={0.015}
          />
          {/* Stand collar with collar tabs */}
          <OutlinedCylinder
            args={[0.175, 0.19, 0.1, 14]}
            color={tunic}
            surfaceTexture="fabric"
            position={[0, 0.58, 0]}
            outlineThickness={0.011}
          />
          <OutlinedRoundedBox
            args={[0.07, 0.04, 0.02]}
            radius={0.005}
            color={accent}
            position={[-0.08, 0.58, 0.175]}
            outlineLayer="none"
          />
          <OutlinedRoundedBox
            args={[0.07, 0.04, 0.02]}
            radius={0.005}
            color={accent}
            position={[0.08, 0.58, 0.175]}
            outlineLayer="none"
          />
          {/* Shoulder epaulettes */}
          <OutlinedRoundedBox
            args={[0.19 * shoulderW, 0.045, 0.13]}
            radius={0.015}
            color={accent}
            surfaceTexture="fabric"
            position={[-0.26 * shoulderW, 0.575, 0]}
            rotation={[0, 0, 0.12]}
            outlineThickness={0.009}
          />
          <OutlinedRoundedBox
            args={[0.19 * shoulderW, 0.045, 0.13]}
            radius={0.015}
            color={accent}
            surfaceTexture="fabric"
            position={[0.26 * shoulderW, 0.575, 0]}
            rotation={[0, 0, -0.12]}
            outlineThickness={0.009}
          />
          {/* Twin chest pockets */}
          <OutlinedRoundedBox
            args={[0.15, 0.14, 0.032]}
            radius={0.012}
            color={tunic}
            surfaceTexture="fabric"
            position={[-0.16 * shoulderW, 0.36, 0.19]}
            outlineThickness={0.009}
          />
          <OutlinedRoundedBox
            args={[0.15, 0.14, 0.032]}
            radius={0.012}
            color={tunic}
            surfaceTexture="fabric"
            position={[0.16 * shoulderW, 0.36, 0.19]}
            outlineThickness={0.009}
          />
          {/* Medal ribbon bar on left chest */}
          <OutlinedRoundedBox
            args={[0.13, 0.038, 0.02]}
            radius={0.005}
            color="#A83232"
            position={[0.16 * shoulderW, 0.46, 0.196]}
            outlineThickness={0.006}
          />
          <OutlinedRoundedBox
            args={[0.042, 0.038, 0.022]}
            radius={0.004}
            color="#D4AF37"
            position={[0.16 * shoulderW, 0.46, 0.198]}
            outlineLayer="none"
          />
          {/* Wide leather military waist belt + brass buckle */}
          <OutlinedRoundedBox
            args={[0.68 * shoulderW, 0.105, 0.41]}
            radius={0.025}
            color={belt}
            surfaceTexture="leather"
            position={[0, 0.04, 0]}
            outlineThickness={0.012}
          />
          <OutlinedRoundedBox
            args={[0.1, 0.082, 0.036]}
            radius={0.01}
            color="#D4AF37"
            surfaceTexture="metal"
            position={[0, 0.04, 0.21]}
            outlineThickness={0.008}
          />
          {/* Diagonal Sam Browne strap ONLY when explicitly requested */}
          {character.showBaldricSash === true ? (
            <OutlinedRoundedBox
              args={[0.085, 0.62, 0.42]}
              radius={0.02}
              color={belt}
              surfaceTexture="leather"
              position={[0, 0.29, 0]}
              rotation={[0, 0, 0.52]}
              outlineThickness={0.009}
            />
          ) : null}
        </group>
      );

    case 'industrial-coverall':
      return (
        <group>
          {/* Rugged work coverall torso */}
          <OutlinedRoundedBox
            args={[0.66 * shoulderW, 0.58, 0.39]}
            radius={0.06}
            color={tunic}
            surfaceTexture="fabric"
            position={[0, 0.28, 0]}
            outlineThickness={0.015}
          />
          {/* Horizontal high-visibility reflective chest bands */}
          <OutlinedRoundedBox
            args={[0.68 * shoulderW, 0.065, 0.41]}
            radius={0.015}
            color="#E8C547"
            position={[0, 0.39, 0]}
            outlineThickness={0.008}
          />
          <OutlinedRoundedBox
            args={[0.685 * shoulderW, 0.026, 0.415]}
            radius={0.008}
            color="#E8EEF5"
            position={[0, 0.39, 0]}
            outlineLayer="none"
          />
          <OutlinedRoundedBox
            args={[0.68 * shoulderW, 0.055, 0.41]}
            radius={0.015}
            color="#E8C547"
            position={[0, 0.19, 0]}
            outlineThickness={0.008}
          />
          {/* Front zipper & collar */}
          <OutlinedRoundedBox
            args={[0.05, 0.54, 0.03]}
            radius={0.008}
            color="#2B313B"
            position={[0, 0.28, 0.195]}
            outlineLayer="none"
          />
          {/* Chest pocket + radiation dosimeter / ID badge clip */}
          <OutlinedRoundedBox
            args={[0.13, 0.13, 0.03]}
            radius={0.01}
            color={tunic}
            position={[0.17 * shoulderW, 0.35, 0.2]}
            outlineThickness={0.008}
          />
          <OutlinedRoundedBox
            args={[0.065, 0.082, 0.025]}
            radius={0.008}
            color="#F4F6FA"
            position={[0.17 * shoulderW, 0.43, 0.212]}
            outlineThickness={0.007}
          />
          <OutlinedRoundedBox
            args={[0.065, 0.024, 0.027]}
            radius={0.004}
            color={accent}
            position={[0.17 * shoulderW, 0.456, 0.214]}
            outlineLayer="none"
          />
          {/* Utility waist belt with tool pouches */}
          <OutlinedRoundedBox
            args={[0.69 * shoulderW, 0.095, 0.42]}
            radius={0.022}
            color={belt}
            surfaceTexture="leather"
            position={[0, 0.04, 0]}
            outlineThickness={0.012}
          />
          <OutlinedRoundedBox
            args={[0.11, 0.13, 0.09]}
            radius={0.018}
            color="#3B312B"
            surfaceTexture="leather"
            position={[-0.31 * shoulderW, 0.03, 0.08]}
            outlineThickness={0.009}
          />
          <OutlinedRoundedBox
            args={[0.11, 0.13, 0.09]}
            radius={0.018}
            color="#3B312B"
            surfaceTexture="leather"
            position={[0.31 * shoulderW, 0.03, 0.08]}
            outlineThickness={0.009}
          />
        </group>
      );

    case 'lab-scientist':
      return (
        <group>
          {/* Crisp lab / drafting coat */}
          <OutlinedRoundedBox
            args={[0.65 * shoulderW, 0.58, 0.39]}
            radius={0.058}
            color={tunic}
            surfaceTexture="fabric"
            position={[0, 0.28, 0]}
            outlineThickness={0.015}
          />
          {/* Inner collared shirt V-panel + slim tie */}
          <OutlinedRoundedBox
            args={[0.19, 0.26, 0.04]}
            radius={0.01}
            color={secondary}
            position={[0, 0.44, 0.185]}
            outlineLayer="none"
          />
          <OutlinedRoundedBox
            args={[0.046, 0.21, 0.026]}
            radius={0.008}
            color={accent}
            position={[0, 0.41, 0.2]}
            outlineThickness={0.006}
          />
          {/* Coat notched lapels */}
          <OutlinedRoundedBox
            args={[0.085, 0.3, 0.034]}
            radius={0.012}
            color={tunic}
            position={[-0.115, 0.43, 0.195]}
            rotation={[0, 0, -0.2]}
            outlineThickness={0.009}
          />
          <OutlinedRoundedBox
            args={[0.085, 0.3, 0.034]}
            radius={0.012}
            color={tunic}
            position={[0.115, 0.43, 0.195]}
            rotation={[0, 0, 0.2]}
            outlineThickness={0.009}
          />
          {/* Chest pocket + 2 slim pen accents */}
          <OutlinedRoundedBox
            args={[0.13, 0.12, 0.025]}
            radius={0.01}
            color={tunic}
            position={[0.17 * shoulderW, 0.37, 0.198]}
            outlineThickness={0.008}
          />
          <OutlinedCylinder
            args={[0.008, 0.008, 0.08, 8]}
            color="#2E5DA8"
            position={[0.145 * shoulderW, 0.44, 0.206]}
            outlineLayer="none"
          />
          <OutlinedCylinder
            args={[0.008, 0.008, 0.08, 8]}
            color="#B83B32"
            position={[0.18 * shoulderW, 0.44, 0.206]}
            outlineLayer="none"
          />
          {/* Lab coat buttons */}
          {[0.25, 0.14, 0.04].map((by, idx) => (
            <OutlinedSphere
              key={idx}
              args={[0.018, 8, 8]}
              color="#C8CFD8"
              position={[0, by, 0.202]}
              outlineLayer="none"
            />
          ))}
        </group>
      );

    case 'royal-gown':
      return (
        <group>
          {/* Layered imperial robe / jama / peshwaz */}
          <OutlinedRoundedBox
            args={[0.64 * shoulderW, 0.58, 0.38]}
            radius={0.07}
            color={tunic}
            surfaceTexture="fabric"
            position={[0, 0.28, 0]}
            outlineThickness={0.015}
          />
          {/* Embroidered royal collar */}
          <OutlinedCylinder
            args={[0.185, 0.21, 0.11, 16]}
            color={accent}
            surfaceTexture="fabric"
            position={[0, 0.57, 0]}
            outlineThickness={0.011}
          />
          {/* Ornate central brocade placket */}
          <OutlinedRoundedBox
            args={[0.12, 0.52, 0.032]}
            radius={0.012}
            color={accent}
            surfaceTexture="fabric"
            position={[0, 0.29, 0.19]}
            outlineThickness={0.008}
          />
          {/* Decorative woven waist patka girdle (zero military baldric!) */}
          <OutlinedRoundedBox
            args={[0.68 * shoulderW, 0.135, 0.42]}
            radius={0.035}
            color={belt}
            surfaceTexture="fabric"
            position={[0, 0.05, 0]}
            outlineThickness={0.012}
          />
          <OutlinedRoundedBox
            args={[0.69 * shoulderW, 0.036, 0.425]}
            radius={0.01}
            color={accent}
            position={[0, 0.05, 0]}
            outlineLayer="none"
          />
          {/* Hanging decorative front patka tab */}
          <OutlinedRoundedBox
            args={[0.14, 0.24, 0.038]}
            radius={0.014}
            color={belt}
            surfaceTexture="fabric"
            position={[0, -0.1, 0.205]}
            outlineThickness={0.009}
          />
        </group>
      );

    case 'maritime-naval':
      return (
        <group>
          {/* Double-breasted heavy naval peacoat */}
          <OutlinedRoundedBox
            args={[0.68 * shoulderW, 0.59, 0.41]}
            radius={0.06}
            color={tunic}
            surfaceTexture="fabric"
            position={[0, 0.28, 0]}
            outlineThickness={0.015}
          />
          {/* Tall upturned naval storm collar */}
          <OutlinedRoundedBox
            args={[0.42, 0.15, 0.36]}
            radius={0.04}
            color={secondary}
            surfaceTexture="fabric"
            position={[0, 0.57, -0.02]}
            outlineThickness={0.012}
          />
          {/* Broad coat lapels */}
          <OutlinedRoundedBox
            args={[0.11, 0.26, 0.035]}
            radius={0.012}
            color={tunic}
            position={[-0.14, 0.44, 0.205]}
            rotation={[0, 0, -0.18]}
            outlineThickness={0.009}
          />
          <OutlinedRoundedBox
            args={[0.11, 0.26, 0.035]}
            radius={0.012}
            color={tunic}
            position={[0.14, 0.44, 0.205]}
            rotation={[0, 0, 0.18]}
            outlineThickness={0.009}
          />
          {/* Dual vertical columns of brass naval buttons */}
          {[0.38, 0.24, 0.1].map((by, idx) => (
            <group key={idx}>
              <OutlinedSphere
                args={[0.022, 10, 8]}
                color="#D4AF37"
                position={[-0.11, by, 0.212]}
                outlineThickness={0.005}
              />
              <OutlinedSphere
                args={[0.022, 10, 8]}
                color="#D4AF37"
                position={[0.11, by, 0.212]}
                outlineThickness={0.005}
              />
            </group>
          ))}
          {/* Naval rank waist band */}
          <OutlinedRoundedBox
            args={[0.7 * shoulderW, 0.055, 0.425]}
            radius={0.015}
            color={accent}
            position={[0, 0.03, 0]}
            outlineThickness={0.009}
          />
        </group>
      );

    case 'casual-civilian':
      return (
        <group>
          {/* Relaxed open jacket/cardigan over inner crew shirt */}
          <OutlinedRoundedBox
            args={[0.63 * shoulderW, 0.56, 0.37]}
            radius={0.065}
            color={tunic}
            surfaceTexture="fabric"
            position={[0, 0.28, 0]}
            outlineThickness={0.015}
          />
          {/* Inner crew-neck shirt front panel */}
          <OutlinedRoundedBox
            args={[0.22, 0.52, 0.036]}
            radius={0.014}
            color={accent}
            surfaceTexture="fabric"
            position={[0, 0.28, 0.178]}
            outlineThickness={0.008}
          />
          {/* Soft jacket front edges */}
          <OutlinedRoundedBox
            args={[0.07, 0.54, 0.04]}
            radius={0.014}
            color={tunic}
            position={[-0.135, 0.28, 0.185]}
            outlineThickness={0.008}
          />
          <OutlinedRoundedBox
            args={[0.07, 0.54, 0.04]}
            radius={0.014}
            color={tunic}
            position={[0.135, 0.28, 0.185]}
            outlineThickness={0.008}
          />
        </group>
      );

    case 'desert-robe':
      return (
        <group>
          {/* Flowing jubbah / thobe tunic */}
          <OutlinedRoundedBox
            args={[0.65 * shoulderW, 0.59, 0.39]}
            radius={0.075}
            color={tunic}
            surfaceTexture="fabric"
            position={[0, 0.28, 0]}
            outlineThickness={0.015}
          />
          {/* Woven neckline placket trim */}
          <OutlinedCylinder
            args={[0.17, 0.195, 0.09, 14]}
            color={accent}
            surfaceTexture="fabric"
            position={[0, 0.57, 0]}
            outlineThickness={0.01}
          />
          <OutlinedRoundedBox
            args={[0.068, 0.25, 0.025]}
            radius={0.01}
            color={accent}
            position={[0, 0.43, 0.195]}
            outlineThickness={0.007}
          />
          {/* Draped woven waist sash */}
          <OutlinedRoundedBox
            args={[0.68 * shoulderW, 0.13, 0.42]}
            radius={0.04}
            color={belt}
            surfaceTexture="fabric"
            position={[0, 0.04, 0]}
            outlineThickness={0.012}
          />
          <OutlinedRoundedBox
            args={[0.11, 0.22, 0.045]}
            radius={0.018}
            color={belt}
            surfaceTexture="fabric"
            position={[0.16 * shoulderW, -0.09, 0.195]}
            rotation={[0, 0, -0.08]}
            outlineThickness={0.009}
          />
        </group>
      );

    case 'southeast-asian-court':
      return (
        <group>
          {/* Tropical royal court upper torso / beskap or draped cloth */}
          <OutlinedRoundedBox
            args={[0.62 * shoulderW, 0.57, 0.37]}
            radius={0.068}
            color={tunic}
            surfaceTexture="fabric"
            position={[0, 0.28, 0]}
            outlineThickness={0.015}
          />
          {/* Ornate gold kalung royal collar */}
          <OutlinedCylinder
            args={[0.19, 0.23, 0.085, 16]}
            color="#D9AE4E"
            surfaceTexture="metal"
            position={[0, 0.55, 0]}
            outlineThickness={0.01}
          />
          {/* Diagonal woven silk selendang shoulder drape */}
          <OutlinedRoundedBox
            args={[0.14, 0.62, 0.41]}
            radius={0.03}
            color={belt}
            surfaceTexture="fabric"
            position={[0, 0.29, 0]}
            rotation={[0, 0, -0.48]}
            outlineThickness={0.01}
          />
          {/* Gold pending waist clasp + woven waist sash */}
          <OutlinedRoundedBox
            args={[0.66 * shoulderW, 0.125, 0.41]}
            radius={0.03}
            color={accent}
            surfaceTexture="fabric"
            position={[0, 0.04, 0]}
            outlineThickness={0.012}
          />
          <OutlinedRoundedBox
            args={[0.13, 0.09, 0.045]}
            radius={0.02}
            color="#D9AE4E"
            surfaceTexture="metal"
            position={[0, 0.04, 0.21]}
            outlineThickness={0.009}
          />
        </group>
      );

    default:
      // 'historical-tunic'
      return (
        <group>
          <OutlinedRoundedBox
            args={[0.64 * shoulderW, 0.58, 0.38]}
            radius={0.065}
            color={tunic}
            surfaceTexture="fabric"
            position={[0, 0.28, 0]}
            outlineThickness={0.015}
          />
          {character.sashColor ? (
            <OutlinedRoundedBox
              args={[0.67 * shoulderW, 0.12, 0.41]}
              radius={0.03}
              color={character.sashColor}
              surfaceTexture="leather"
              position={[0, 0.03, 0]}
              outlineThickness={0.012}
            />
          ) : null}
          {character.showBaldricSash !== false && character.sashColor ? (
            <OutlinedRoundedBox
              args={[0.11, 0.62, 0.42]}
              radius={0.025}
              color={character.sashColor}
              surfaceTexture="leather"
              position={[0, 0.28, 0]}
              rotation={[0, 0, 0.52]}
              outlineThickness={0.01}
            />
          ) : null}
        </group>
      );
  }
};

export const TorsoOutfitMesh: React.FC<TorsoOutfitMeshProps> = ({ anatomy, ...props }) => {
  if (!anatomy || anatomy.profile === 'stylized-v3') {
    return <TorsoOutfitMeshInner {...props} />;
  }
  const { torsoScale } = computeWardrobeFitScale(anatomy);
  return (
    <group scale={torsoScale}>
      <TorsoOutfitMeshInner {...props} />
    </group>
  );
};

export interface PelvisOutfitMeshProps {
  style: OutfitStyleId;
  character: CharacterReference3D;
  shoulderW: number;
  /** v5.0 Optional anatomical proportion spec for fitted pelvis scaling */
  anatomy?: BodyProportionSpec;
}

const PelvisOutfitMeshInner: React.FC<Omit<PelvisOutfitMeshProps, 'anatomy'>> = ({
  style,
  character,
  shoulderW,
}) => {
  const tunic = character.tunicColor;
  const trouser = character.trouserColor;
  const accent = character.accentColor ?? character.sashColor ?? '#C9A24D';

  switch (style) {
    case 'alpine-parka':
      return (
        <group>
          {/* Insulated windproof hip shell */}
          <OutlinedRoundedBox
            args={[0.62 * shoulderW, 0.24, 0.4]}
            radius={0.065}
            color={trouser}
            surfaceTexture="fabric"
            outlineThickness={0.014}
          />
          {/* Climbing harness waist + thigh leg loops */}
          <OutlinedRoundedBox
            args={[0.65 * shoulderW, 0.065, 0.425]}
            radius={0.018}
            color="#262C35"
            position={[0, 0.06, 0]}
            outlineThickness={0.01}
          />
          <OutlinedCylinder
            args={[0.115, 0.115, 0.055, 14]}
            color="#262C35"
            position={[-0.16, -0.11, 0]}
            outlineThickness={0.008}
          />
          <OutlinedCylinder
            args={[0.115, 0.115, 0.055, 14]}
            color="#262C35"
            position={[0.16, -0.11, 0]}
            outlineThickness={0.008}
          />
        </group>
      );

    case 'modern-suit':
    case 'casual-civilian':
      return (
        <group>
          <OutlinedRoundedBox
            args={[0.56 * shoulderW, 0.23, 0.35]}
            radius={0.05}
            color={trouser}
            surfaceTexture="fabric"
            outlineThickness={0.014}
          />
          <OutlinedRoundedBox
            args={[0.585 * shoulderW, 0.055, 0.37]}
            radius={0.015}
            color="#261F1C"
            surfaceTexture="leather"
            position={[0, 0.085, 0]}
            outlineThickness={0.009}
          />
          <OutlinedRoundedBox
            args={[0.068, 0.05, 0.025]}
            radius={0.008}
            color="#B8BEC6"
            surfaceTexture="metal"
            position={[0, 0.085, 0.19]}
            outlineLayer="none"
          />
        </group>
      );

    case 'lab-scientist':
      return (
        <group>
          <OutlinedRoundedBox
            args={[0.56 * shoulderW, 0.23, 0.35]}
            radius={0.05}
            color={trouser}
            surfaceTexture="fabric"
            outlineThickness={0.014}
          />
          {/* Lower lab coat tails wrapping sides & back */}
          <OutlinedRoundedBox
            args={[0.25 * shoulderW, 0.34, 0.38]}
            radius={0.03}
            color={tunic}
            surfaceTexture="fabric"
            position={[-0.19 * shoulderW, -0.05, -0.01]}
            outlineThickness={0.012}
          />
          <OutlinedRoundedBox
            args={[0.25 * shoulderW, 0.34, 0.38]}
            radius={0.03}
            color={tunic}
            surfaceTexture="fabric"
            position={[0.19 * shoulderW, -0.05, -0.01]}
            outlineThickness={0.012}
          />
          <OutlinedRoundedBox
            args={[0.62 * shoulderW, 0.34, 0.12]}
            radius={0.03}
            color={tunic}
            surfaceTexture="fabric"
            position={[0, -0.05, -0.15]}
            outlineThickness={0.012}
          />
        </group>
      );

    case 'royal-gown':
      return (
        <group>
          {/* Flared pleated royal skirt / jama lower panel */}
          <OutlinedRoundedBox
            args={[0.64 * shoulderW, 0.34, 0.42]}
            radius={0.065}
            color={tunic}
            surfaceTexture="fabric"
            position={[0, -0.05, 0]}
            outlineThickness={0.014}
          />
          <OutlinedRoundedBox
            args={[0.66 * shoulderW, 0.05, 0.435]}
            radius={0.014}
            color={accent}
            position={[0, -0.19, 0]}
            outlineThickness={0.009}
          />
        </group>
      );

    case 'maritime-naval':
      return (
        <group>
          <OutlinedRoundedBox
            args={[0.64 * shoulderW, 0.3, 0.4]}
            radius={0.055}
            color={tunic}
            surfaceTexture="fabric"
            position={[0, -0.02, 0]}
            outlineThickness={0.014}
          />
        </group>
      );

    case 'southeast-asian-court':
      return (
        <group>
          {/* Patterned dodot / kain wrap skirt */}
          <OutlinedRoundedBox
            args={[0.62 * shoulderW, 0.32, 0.4]}
            radius={0.06}
            color={character.cloakColor ?? trouser}
            surfaceTexture="fabric"
            position={[0, -0.04, 0]}
            outlineThickness={0.014}
          />
          {/* Front layered pleat fold with gold border */}
          <OutlinedRoundedBox
            args={[0.24, 0.34, 0.05]}
            radius={0.016}
            color={character.cloakColor ?? trouser}
            surfaceTexture="fabric"
            position={[0, -0.05, 0.195]}
            outlineThickness={0.01}
          />
          <OutlinedRoundedBox
            args={[0.63 * shoulderW, 0.042, 0.415]}
            radius={0.01}
            color="#D9AE4E"
            position={[0, -0.17, 0]}
            outlineThickness={0.008}
          />
        </group>
      );

    case 'desert-robe':
      return (
        <group>
          <OutlinedRoundedBox
            args={[0.62 * shoulderW, 0.32, 0.39]}
            radius={0.06}
            color={tunic}
            surfaceTexture="fabric"
            position={[0, -0.04, 0]}
            outlineThickness={0.014}
          />
        </group>
      );

    case 'industrial-coverall':
      return (
        <group>
          <OutlinedRoundedBox
            args={[0.6 * shoulderW, 0.25, 0.37]}
            radius={0.055}
            color={tunic}
            surfaceTexture="fabric"
            outlineThickness={0.014}
          />
        </group>
      );

    default:
      // 'historical-tunic' | 'military-uniform'
      return (
        <OutlinedRoundedBox
          args={[0.58 * shoulderW, 0.24, 0.36]}
          radius={0.05}
          color={tunic}
          surfaceTexture="fabric"
          outlineThickness={0.014}
        />
      );
  }
};

export const PelvisOutfitMesh: React.FC<PelvisOutfitMeshProps> = ({ anatomy, ...props }) => {
  if (!anatomy || anatomy.profile === 'stylized-v3') {
    return <PelvisOutfitMeshInner {...props} />;
  }
  const { pelvisScale } = computeWardrobeFitScale(anatomy);
  return (
    <group scale={pelvisScale}>
      <PelvisOutfitMeshInner {...props} />
    </group>
  );
};

export interface BackAccessoryMeshProps {
  type: BackAccessoryType;
  character: CharacterReference3D;
  shoulderW: number;
  cloakSway: number;
  cloakLowerSway: number;
  /** v5.0 Optional anatomical proportion spec for fitted back pack/cape scaling */
  anatomy?: BodyProportionSpec;
}

const BackAccessoryMeshInner: React.FC<Omit<BackAccessoryMeshProps, 'anatomy'>> = ({
  type,
  character,
  shoulderW,
  cloakSway,
  cloakLowerSway,
}) => {
  if (type === 'none') return null;

  const packColor = character.cloakColor ?? '#34475E';
  const accent = character.accentColor ?? character.sashColor ?? '#D98548';

  switch (type) {
    case 'cloak-draped': {
      const cloakCol = character.cloakColor ?? character.tunicColor;
      return (
        <group position={[0, 0.54, -0.18]} rotation={[cloakSway, 0, 0]}>
          <OutlinedRoundedBox
            args={[0.72 * shoulderW, 0.16, 0.46]}
            radius={0.05}
            color={cloakCol}
            surfaceTexture="fabric"
            position={[0, 0, 0.18]}
            outlineThickness={0.013}
          />
          <OutlinedRoundedBox
            args={[0.66 * shoulderW, 0.48, 0.09]}
            radius={0.04}
            color={cloakCol}
            surfaceTexture="fabric"
            position={[0, -0.24, -0.02]}
            rotation={[0.06, 0, 0]}
            outlineThickness={0.013}
          />
          <group position={[0, -0.46, -0.04]} rotation={[cloakLowerSway, 0, 0]}>
            <OutlinedRoundedBox
              args={[0.68 * shoulderW, 0.44, 0.085]}
              radius={0.035}
              color={cloakCol}
              surfaceTexture="fabric"
              position={[0, -0.2, 0]}
              rotation={[0.05, 0, 0]}
              outlineThickness={0.013}
            />
          </group>
        </group>
      );
    }

    case 'expedition-pack':
      return (
        <group position={[0, 0.34, -0.32]}>
          {/* Main tall alpine rucksack */}
          <OutlinedRoundedBox
            args={[0.46, 0.62, 0.28]}
            radius={0.075}
            color={packColor}
            surfaceTexture="fabric"
            outlineThickness={0.014}
          />
          {/* Top storm lid + compression straps */}
          <OutlinedRoundedBox
            args={[0.48, 0.14, 0.3]}
            radius={0.055}
            color={packColor}
            surfaceTexture="fabric"
            position={[0, 0.3, 0.01]}
            outlineThickness={0.012}
          />
          <OutlinedRoundedBox
            args={[0.045, 0.54, 0.03]}
            radius={0.008}
            color="#202630"
            position={[-0.13, 0.02, -0.145]}
            outlineLayer="none"
          />
          <OutlinedRoundedBox
            args={[0.045, 0.54, 0.03]}
            radius={0.008}
            color="#202630"
            position={[0.13, 0.02, -0.145]}
            outlineLayer="none"
          />
          {/* Rolled insulated sleeping pad strapped across top */}
          <OutlinedCylinder
            args={[0.085, 0.085, 0.52, 14]}
            color={accent}
            surfaceTexture="fabric"
            position={[0, 0.43, -0.02]}
            rotation={[0, 0, Math.PI / 2]}
            outlineThickness={0.011}
          />
          {/* Side gear pouches */}
          <OutlinedRoundedBox
            args={[0.1, 0.28, 0.18]}
            radius={0.03}
            color={packColor}
            surfaceTexture="fabric"
            position={[-0.25, -0.08, 0]}
            outlineThickness={0.01}
          />
          <OutlinedRoundedBox
            args={[0.1, 0.28, 0.18]}
            radius={0.03}
            color={packColor}
            surfaceTexture="fabric"
            position={[0.25, -0.08, 0]}
            outlineThickness={0.01}
          />
        </group>
      );

    case 'oxygen-tank':
      return (
        <group position={[0, 0.33, -0.31]}>
          {/* Compact high-altitude pack frame */}
          <OutlinedRoundedBox
            args={[0.42, 0.56, 0.22]}
            radius={0.06}
            color="#283342"
            surfaceTexture="fabric"
            position={[0, -0.02, 0.03]}
            outlineThickness={0.013}
          />
          {/* Metallic O2 cylinder strapped vertically */}
          <OutlinedCapsule
            args={[0.115, 0.42, 8, 16]}
            color="#4C8FB8"
            surfaceTexture="metal"
            position={[0, 0.06, -0.11]}
            outlineThickness={0.013}
          />
          {/* Cylinder retaining bands */}
          <OutlinedCylinder
            args={[0.125, 0.125, 0.045, 16]}
            color="#1E252E"
            position={[0, 0.16, -0.11]}
            outlineThickness={0.008}
          />
          <OutlinedCylinder
            args={[0.125, 0.125, 0.045, 16]}
            color="#1E252E"
            position={[0, -0.08, -0.11]}
            outlineThickness={0.008}
          />
          {/* Brass regulator valve & pressure dial */}
          <OutlinedCylinder
            args={[0.035, 0.042, 0.09, 12]}
            color="#D4A64A"
            surfaceTexture="metal"
            position={[0, 0.41, -0.11]}
            outlineThickness={0.009}
          />
          <OutlinedSphere
            args={[0.042, 10, 8]}
            color="#E8EEF5"
            position={[0.055, 0.42, -0.11]}
            outlineThickness={0.007}
          />
          {/* Curved breathing hose looping over right shoulder */}
          <OutlinedCapsule
            args={[0.024, 0.22, 6, 10]}
            color="#1D222A"
            position={[0.11, 0.39, -0.02]}
            rotation={[0.75, 0.35, -0.5]}
            outlineThickness={0.007}
          />
          <OutlinedCapsule
            args={[0.024, 0.24, 6, 10]}
            color="#1D222A"
            position={[0.2, 0.3, 0.14]}
            rotation={[1.25, 0.15, -0.25]}
            outlineThickness={0.007}
          />
        </group>
      );

    case 'backpack':
      return (
        <group position={[0, 0.3, -0.28]}>
          <OutlinedRoundedBox
            args={[0.42, 0.48, 0.22]}
            radius={0.065}
            color={packColor}
            surfaceTexture="fabric"
            outlineThickness={0.013}
          />
          <OutlinedRoundedBox
            args={[0.34, 0.2, 0.09]}
            radius={0.03}
            color={accent}
            surfaceTexture="fabric"
            position={[0, -0.1, -0.12]}
            outlineThickness={0.01}
          />
          <OutlinedRoundedBox
            args={[0.14, 0.045, 0.045]}
            radius={0.015}
            color="#262B33"
            position={[0, 0.26, 0]}
            outlineThickness={0.008}
          />
        </group>
      );

    case 'quiver':
      return (
        <group position={[0.06, 0.32, -0.24]} rotation={[0.08, 0, -0.44]}>
          <OutlinedCylinder
            args={[0.085, 0.065, 0.56, 12]}
            color="#5C3922"
            surfaceTexture="leather"
            outlineThickness={0.012}
          />
          <OutlinedCylinder
            args={[0.095, 0.095, 0.055, 12]}
            color="#362014"
            surfaceTexture="leather"
            position={[0, 0.22, 0]}
            outlineThickness={0.009}
          />
          {/* Fletched arrow shafts peeking out */}
          {[-0.03, 0, 0.03].map((ox, idx) => (
            <group key={idx} position={[ox, 0.35, (idx - 1) * 0.02]}>
              <OutlinedCylinder
                args={[0.01, 0.01, 0.22, 6]}
                color="#B88E58"
                outlineLayer="none"
              />
              <OutlinedRoundedBox
                args={[0.04, 0.075, 0.012]}
                radius={0.004}
                color={idx === 1 ? '#EFE3CA' : '#B5382C'}
                position={[0, 0.08, 0]}
                outlineLayer="none"
              />
            </group>
          ))}
        </group>
      );

    case 'radio-pack':
      return (
        <group position={[0, 0.31, -0.3]}>
          {/* Field military/expedition transceiver box */}
          <OutlinedRoundedBox
            args={[0.4, 0.48, 0.22]}
            radius={0.04}
            color="#475345"
            surfaceTexture="metal"
            outlineThickness={0.013}
          />
          {/* Recessed dial/meter faceplate */}
          <OutlinedRoundedBox
            args={[0.3, 0.16, 0.03]}
            radius={0.01}
            color="#262D28"
            position={[0, 0.11, -0.11]}
            outlineThickness={0.008}
          />
          <OutlinedSphere
            args={[0.035, 10, 8]}
            color="#DCE6CE"
            position={[-0.07, 0.11, -0.125]}
            outlineLayer="none"
          />
          <OutlinedSphere
            args={[0.025, 10, 8]}
            color="#D95338"
            position={[0.07, 0.11, -0.125]}
            outlineLayer="none"
          />
          {/* Whip antenna with gentle reactive sway */}
          <group position={[0.14, 0.24, -0.02]} rotation={[cloakSway * 0.45, 0, -0.06]}>
            <OutlinedCylinder
              args={[0.018, 0.024, 0.09, 8]}
              color="#262B30"
              surfaceTexture="metal"
              position={[0, 0.04, 0]}
              outlineThickness={0.007}
            />
            <OutlinedCylinder
              args={[0.007, 0.011, 0.85, 8]}
              color="#9BA4AE"
              surfaceTexture="metal"
              position={[0, 0.48, 0]}
              outlineLayer="none"
            />
          </group>
        </group>
      );

    default:
      return null;
  }
};

/**
 * Modular cel-shaded back attachments:
 * `'cloak-draped'`, `'expedition-pack'`, `'oxygen-tank'`, `'backpack'`, `'quiver'`, `'radio-pack'`.
 */
export const BackAccessoryMesh: React.FC<BackAccessoryMeshProps> = ({ anatomy, ...props }) => {
  if (!anatomy || anatomy.profile === 'stylized-v3') {
    return <BackAccessoryMeshInner {...props} />;
  }
  const { backScale } = computeWardrobeFitScale(anatomy);
  return (
    <group scale={backScale}>
      <BackAccessoryMeshInner {...props} />
    </group>
  );
};

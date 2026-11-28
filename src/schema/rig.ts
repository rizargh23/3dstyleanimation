/**
 * Modular 3D Character Rig, Facial Expressions, Headgear, Props, and Mounts Types.
 * Separated from storyboard timeline types so rig/asset edits stay lightweight.
 */

export type CharacterHeadMode = 'faceless' | 'facial' | 'restricted';

export type CharacterActionType =
  | 'idle'
  | 'walk'
  | 'run'
  | 'turn'
  | 'lookAt'
  | 'gesture'
  | 'point'
  | 'react'
  | 'inspectProp'
  | 'assistCarry'
  | 'twoWayTalk'
  | 'rideMount'
  | 'formationMarch';

export type HeadgearType =
  | 'turban-arabian'
  | 'headwrap-desert'
  | 'helmet-iron-early'
  | 'bicorne-napoleon'
  | 'hair-short-blocky'
  | 'hair-parted-classic'
  | 'hair-swept-back'
  | 'hair-wild-einstein'
  | 'scholar-cap'
  | 'headscarf-draped'
  | 'none';

export type PropType =
  | 'none'
  | 'spear'
  | 'shield-round'
  | 'sword-curved'
  | 'scroll'
  | 'supply-bundle'
  | 'torch'
  | 'waterskin'
  | 'staff';

export type FacialExpression =
  | 'calm'
  | 'serious'
  | 'focused'
  | 'stern'
  | 'concerned'
  | 'surprised'
  | 'determined'
  | 'somber';

export type MountKind = 'horse' | 'camel';

export interface FacialSpec {
  eyebrowColor: string;
  eyeColor: string;
  mustache?: 'none' | 'short' | 'full' | 'handlebar';
  beard?: 'none' | 'short' | 'trimmed' | 'full';
  beardColor?: string;
  glasses?: 'none' | 'round-wire' | 'rectangular';
  expression?: FacialExpression;
  ageLines?: boolean;
  blinkEnabled?: boolean;
  speaking?: boolean;
}

/**
 * 3D Historical Character Reference Sheet (Config-driven single source of truth).
 */
export interface CharacterReference3D {
  characterId: string;
  name: string;
  badgeLabel?: string;
  periodAndAge: string;
  historicalRole: string;
  headMode: CharacterHeadMode;
  visualReferences: string[];
  facialSpec?: FacialSpec; // Only populated when headMode === 'facial'
  headgear: HeadgearType;
  headgearColor: string;
  headgearAccentColor?: string;
  skinColor: string;
  tunicColor: string;
  cloakColor?: string;
  sashColor: string;
  trouserColor: string;
  bootColor: string;
  scale?: number;
  shoulderWidthScale?: number;
  defaultRightProp?: PropType;
  defaultLeftProp?: PropType;
  consistencyNotes: string;
}

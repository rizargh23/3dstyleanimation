/**
 * Modular 3D Character Rig, Skin Tone Palette, Rich Facial Expressions,
 * Headgear, Props, and Mounts Types (v3.0).
 */

export type CharacterHeadMode = 'faceless' | 'facial' | 'restricted';

export type SkinToneId =
  | 'porcelain'
  | 'fair-cool'
  | 'fair-warm'
  | 'light-olive'
  | 'medium-tan'
  | 'golden-brown'
  | 'warm-brown'
  | 'deep-brown'
  | 'rich-ebony'
  | 'custom';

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
  | 'formationMarch'
  | 'operateValve'
  | 'inspectPanel'
  // v3.4 Intimate Documentary & Storytelling Actions:
  | 'sitIdle'
  | 'sitWrite'
  | 'readDocument'
  | 'handOverProp'
  | 'somberPause';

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
  | 'hard-hat'
  | 'javanese-udheng-13c'
  | 'javanese-crown-13c'
  | 'yuan-helmet-13c'
  | 'none';

export type PropType =
  | 'none'
  | 'spear'
  | 'shield-round'
  | 'sword-curved'
  | 'keris-early'
  | 'composite-bow'
  | 'banner-pole'
  | 'scroll'
  | 'supply-bundle'
  | 'torch'
  | 'waterskin'
  | 'staff'
  | 'flashlight'
  | 'clipboard';

export type FacialExpression =
  | 'calm'
  | 'serious'
  | 'focused'
  | 'stern'
  | 'concerned'
  | 'surprised'
  | 'determined'
  | 'somber'
  | 'relieved'
  | 'warm-smile';

export type MouthShape =
  | 'neutral'
  | 'tense'
  | 'parted'
  | 'worried'
  | 'soft-smile'
  | 'talk-a'
  | 'talk-o'
  | 'talk-e';

export type MountKind = 'horse' | 'camel';

export interface ExpressionCue {
  /** Local scene time in seconds when this expression begins */
  atSec: number;
  expression: FacialExpression;
  /** Optional smooth transition duration in seconds (default 0.25s) */
  transitionSec?: number;
  /** Optional asymmetric brow tilt (-1..1; positive raises right brow, negative raises left brow) */
  browAsymmetry?: number;
  /** Optional mouth shape override for this cue */
  mouthShape?: MouthShape;
}

export interface FacialSpec {
  eyebrowColor: string;
  eyeColor: string;
  mustache?: 'none' | 'short' | 'full' | 'handlebar';
  beard?: 'none' | 'short' | 'trimmed' | 'full';
  beardColor?: string;
  glasses?: 'none' | 'round-wire' | 'rectangular';
  expression?: FacialExpression;
  /** Optional granular eyelid / brow / mouth overrides (auto-derived from expression when omitted) */
  upperEyelid?: number; // 0 (open) .. 1 (closed)
  lowerEyelid?: number; // 0 .. 1 (squint / focused / tired)
  innerBrowLift?: number; // -1 (furrowed) .. 1 (raised)
  outerBrowLift?: number; // -1 (drooped) .. 1 (raised)
  /** v3.4 Asymmetric brow offset (-1..1) for skeptical / questioning documentary expressions */
  browAsymmetry?: number;
  leftInnerBrowLift?: number;
  leftOuterBrowLift?: number;
  rightInnerBrowLift?: number;
  rightOuterBrowLift?: number;
  mouthShape?: MouthShape;
  /** Enables natural pupil saccades leading head turns */
  eyeSaccadeEnabled?: boolean;
  ageLines?: boolean;
  blinkEnabled?: boolean;
  speaking?: boolean;
}

/**
 * 3D Historical & Documentary Character Reference Sheet (Config-driven single source of truth).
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
  /** Curated stylized skin tone preset (auto-calibrates toon shadow ramp & highlight clamp) */
  skinTone?: SkinToneId;
  /** Base skin hex (used directly when skinTone is omitted or 'custom') */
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

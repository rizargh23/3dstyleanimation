/**
 * Modular 3D Character Rig, Skin Tone Palette, Rich Facial Expressions,
 * Theme-Authentic Wardrobe, Headgear, Props, Anatomy Profiles (v5.0), and Mounts Types.
 */

import type {
  AgeGroup,
  BodyBuild,
  BodyProportionSpec,
  BodySex,
  ProportionProfile,
} from '../engine/character/anatomy';

export type { AgeGroup, BodyBuild, BodyProportionSpec, BodySex, ProportionProfile };

export type CharacterHeadMode = 'faceless' | 'facial' | 'restricted';

export type OutfitStyleId =
  | 'historical-tunic'
  | 'alpine-parka'
  | 'modern-suit'
  | 'military-uniform'
  | 'industrial-coverall'
  | 'lab-scientist'
  | 'royal-gown'
  | 'maritime-naval'
  | 'casual-civilian'
  | 'desert-robe'
  | 'southeast-asian-court';

export type BackAccessoryType =
  | 'none'
  | 'expedition-pack'
  | 'oxygen-tank'
  | 'backpack'
  | 'cloak-draped'
  | 'quiver'
  | 'radio-pack';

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
  | 'somberPause'
  // v3.5 Expedition, Military & Documentary Actions (26 total):
  | 'climbSlope'
  | 'braceWind'
  | 'radioCall'
  | 'salute'
  | 'briefingGesture'
  | 'huddleCold'
  // v4.0 Vehicle, Transition & Group Interaction Actions (31 total):
  | 'standUp'
  | 'sitDown'
  | 'enterVehicle'
  | 'exitVehicle'
  | 'groupInteract';

export type CharacterTemplateId =
  | 'expedition-mountaineer'
  | 'historical-commander'
  | 'medieval-scholar'
  | 'diplomat-envoy'
  | 'industrial-engineer'
  | 'naval-officer'
  | 'desert-companion-faceless'
  | 'royal-dignitary'
  | 'sea-noble';

export interface ActionTrackClip {
  action: CharacterActionType;
  startSec: number;
  endSec: number;
  /** Optional cross-fade duration entering this clip (default 0.28s) */
  blendInSec?: number;
  /** Optional layered upper-body action during this clip */
  upperBodyAction?: CharacterActionType;
}

export interface VisemeCue {
  atSec: number;
  endSec: number;
  viseme: MouthShape;
}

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
  // v3.5 Theme-Authentic Headgear (+8 styles):
  | 'alpine-beanie'
  | 'alpine-hood-goggles'
  | 'peaked-officer-cap'
  | 'ww2-helmet-brodie'
  | 'mughal-pagri'
  | 'headset-comms'
  | 'fedora-classic'
  | 'ushanka-winter'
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
  | 'clipboard'
  // v3.5 Documentary & Modern Hand Props (+8 styles):
  | 'ice-axe'
  | 'trekking-pole'
  | 'briefcase'
  | 'dossier-folder'
  | 'blueprint-tube'
  | 'welding-torch'
  | 'radio-handset'
  | 'binoculars';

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
  /** v3.5 Theme-authentic wardrobe preset (auto-inferred from headgear/role when omitted) */
  outfitStyle?: OutfitStyleId;
  /** v3.5 Back gear / cloak attachment (no medieval cape on modern/alpine styles unless explicitly set) */
  backAccessory?: BackAccessoryType;
  /** v3.5 Explicitly control diagonal baldric sash visibility on historical/military tunics */
  showBaldricSash?: boolean;
  /** v3.5 Secondary trim/tie/lapel/collar accent hex */
  accentColor?: string;
  tunicColor: string;
  cloakColor?: string;
  sashColor?: string;
  trouserColor: string;
  bootColor: string;
  scale?: number;
  shoulderWidthScale?: number;
  /** v5.0 Anatomical proportion profile ('realistic-v5' default, 'stylized-v3' legacy opt-in) */
  proportionProfile?: ProportionProfile;
  /** v5.0 Biological build template for realistic anatomical proportions */
  bodySex?: BodySex;
  /** v5.0 Body volume / musculature build preset */
  bodyBuild?: BodyBuild;
  /** v5.0 Age-appropriate proportion modifier */
  ageGroup?: AgeGroup;
  /** v5.0 Optional exact metric overrides for custom character proportions */
  proportionOverrides?: Partial<BodyProportionSpec>;
  defaultRightProp?: PropType;
  defaultLeftProp?: PropType;
  consistencyNotes: string;
}

/**
 * First-Class Animal & Creature Generation, Species-Specific Gaits & GPU-Instanced Herd Schema (v4.0).
 */

import type { EasingKind } from '../engine/core/prng';

export type AnimalCategory =
  | 'mammal'
  | 'bird'
  | 'reptile'
  | 'livestock'
  | 'wild'
  | 'working'
  | 'riding';

export type AnimalSpeciesId =
  | 'horse'
  | 'camel'
  | 'elephant'
  | 'dog'
  | 'wolf'
  | 'sheep'
  | 'ox'
  | 'eagle'
  | 'dove'
  | 'raven'
  | 'crocodile';

export type AnimalGaitType =
  | 'idle'
  | 'walk'
  | 'trot'
  | 'gallop'
  | 'pace'
  | 'amble'
  | 'graze'
  | 'fly'
  | 'glide'
  | 'land'
  | 'jump'
  | 'swim'
  | 'turn';

export type AnimalSurfaceKind = 'fur' | 'feathers' | 'scales' | 'skin' | 'wool';

export interface AnimalPlacementSpec {
  animalId: string;
  species: AnimalSpeciesId;
  gait: AnimalGaitType;
  startPosition: [number, number, number];
  endPosition?: [number, number, number];
  moveEasing?: EasingKind;
  rotationY: number;
  endRotationY?: number;
  scale?: number;
  phaseOffset?: number;
  coatColor?: string;
  secondaryColor?: string;
  /** Optional tack/saddle/blanket color for riding or working animals */
  saddleColor?: string;
  hasCargoPacks?: boolean;
  /** Optional speed multiplier (default 1.0) */
  speed?: number;
  /** Optional character ID mounted on this animal's saddle socket */
  riderCharacterId?: string;
  /** Optional deterministic terrain alignment */
  alignToTerrain?: boolean;
}

export interface AnimalHerdSpec {
  herdId: string;
  species: AnimalSpeciesId;
  gait: AnimalGaitType;
  count: number;
  center: [number, number, number];
  endCenter?: [number, number, number];
  spreadRadiusX?: number;
  spreadRadiusZ?: number;
  /** For birds: altitude band `[minY, maxY]` above center.y */
  altitudeRange?: [number, number];
  rotationY?: number;
  seed?: number;
  coatColors?: string[];
  scaleRange?: [number, number];
  /** Minimum deterministic spacing between individuals */
  avoidanceRadius?: number;
  /** Distance-based animation update LOD thresholds */
  lodNear?: number;
  lodFar?: number;
  alignToTerrain?: boolean;
}

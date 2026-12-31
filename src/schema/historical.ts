/**
 * Modular Historical Vehicles, Architecture & Everyday Props Schema (v4.0).
 * Keeps period-authentic silhouettes and PBR surface aging separate from modern tech assets.
 */

import type { EasingKind } from '../engine/core/prng';
import type { AnimalSpeciesId } from './animals';
import type { PbrMaterialPresetId } from './quality';

export type HistoricalVehicleKind =
  | 'horse-cart'
  | 'supply-wagon'
  | 'royal-carriage'
  | 'war-chariot'
  | 'sailing-dhow'
  | 'sailing-caravel'
  | 'sailing-junk'
  | 'rowing-boat'
  | 'vintage-truck';

export interface HistoricalVehicleSpec {
  vehicleId: string;
  kind: HistoricalVehicleKind;
  startPosition: [number, number, number];
  endPosition?: [number, number, number];
  moveEasing?: EasingKind;
  rotationY: number;
  endRotationY?: number;
  scale?: number;
  /** Era year hint used by validateProductionConsistency() for anachronism checks */
  eraYear?: number;
  primaryColor?: string;
  secondaryColor?: string;
  accentColor?: string;
  /** Surface dirt/edge-wear factor (0 crisp .. 1 heavily weathered) */
  agingLevel?: number;
  /** Land vehicle wheel radius in meters for exact distance-synced rotation */
  wheelRadius?: number;
  /** Suspension bounce intensity (0..1, default 0.35) */
  suspensionBounce?: number;
  /** Hitch articulated draft animals ahead of land vehicle */
  hitchedAnimalKind?: Extract<AnimalSpeciesId, 'horse' | 'ox' | 'camel'>;
  hitchedAnimalCount?: 1 | 2;
  /** Vessel sail billow factor driven by scene wind (default 0.7) */
  sailWindScale?: number;
  /** Optional characterIds seated in vehicle passenger/crew sockets */
  passengerCharacterIds?: string[];
  alignToTerrain?: boolean;
}

export type ArchitectureKind =
  | 'adobe-house'
  | 'stone-house'
  | 'timber-house'
  | 'palace-arch'
  | 'dome-pavilion'
  | 'fortification-wall'
  | 'watch-tower'
  | 'stone-bridge'
  | 'cobble-road'
  | 'market-stall';

export interface ArchitecturePlacementSpec {
  id: string;
  kind: ArchitectureKind;
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
  width?: number;
  height?: number;
  depth?: number;
  primaryColor?: string;
  secondaryColor?: string;
  roofColor?: string;
  awningColor?: string;
  materialPreset?: PbrMaterialPresetId;
  agingLevel?: number;
  /** Repeating wall/road segments (e.g. fortification walls, cobble road sections) */
  segments?: number;
  /** Optional glowing warm interior windows for twilight/night shots */
  warmWindows?: boolean;
}

export type HistoricalPropKind =
  | 'wooden-table'
  | 'wooden-chair'
  | 'wooden-bench'
  | 'woven-rug'
  | 'treasure-chest'
  | 'amphora-cluster'
  | 'woven-baskets'
  | 'wooden-barrel'
  | 'oil-lantern'
  | 'astrolabe-stand'
  | 'bookshelf-scrolls'
  | 'market-crates'
  | 'anvil-forge'
  | 'wooden-plow';

export interface HistoricalPropSpec {
  id?: string;
  kind: HistoricalPropKind;
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
  primaryColor?: string;
  secondaryColor?: string;
  agingLevel?: number;
  emissiveIntensity?: number;
}

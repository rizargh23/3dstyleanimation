import type { EasingKind } from '../engine/core/prng';

/**
 * Hard-Surface, Vehicle & Technology History Schema (v3.2.0)
 * 100% additive & backward-compatible with character-driven historical dioramas.
 */

export type AviationPresetId =
  | 'f22'
  | 'f35'
  | 'j20'
  | 'su57'
  | 'b2'
  | 'b777'
  | 'a380';

export type GadgetPresetId =
  | 'smartphone'
  | 'turbofan-engine'
  | 'microchip-pcb'
  | 'satellite';

export type NavalPresetId = 'destroyer' | 'aircraft-carrier' | 'nuclear-submarine';

export type GroundTechPresetId = 'mbt-tank' | 'sam-launcher' | 'radar-station' | 'uav-drone';

export type TechPresetId =
  | AviationPresetId
  | GadgetPresetId
  | NavalPresetId
  | GroundTechPresetId
  | 'custom-glb';

export type TechAssetSource = 'procedural' | 'glb';

/**
 * Animatable mechanical sub-part keyframe specification.
 * Supports either a constant value or a deterministic `[start, end]` animated range across the scene.
 */
export type ScalarTrack = number | [number, number];

export interface ArticulationKeyframes {
  /** 0 = retracted, 1 = deployed */
  landingGear?: ScalarTrack;
  /** 0 = closed, 1 = open (F-22 / F-35 / J-20 / Su-57 internal weapons bay) */
  weaponsBay?: ScalarTrack;
  /** 0 = closed, 1 = open (B-2 Spirit dual rotary bomb bays) */
  bombBay?: ScalarTrack;
  /** 0 = flush, 1 = open split clamshell (B-2 Spirit wingtip split drag rudders) */
  splitDragRudders?: ScalarTrack;
  /** Pitch angle in radians for J-20 close-coupled canards or Su-57 LEVCON */
  canards?: ScalarTrack;
  /** Pitch/yaw deflection in radians for F-22 2D / Su-57 3D / F-35B STOVL nozzles */
  nozzleVector?: ScalarTrack;
  /** 0 = conventional flight, 1 = F-35B STOVL lift-fan door open + 90° swivel nozzle */
  stovlHover?: ScalarTrack;
  /** 0 = extended, 1 = folded wingtips (Boeing 777X optional) */
  foldingWingtips?: ScalarTrack;
  /** 0 = closed, 1 = open cockpit canopy */
  canopyOpen?: ScalarTrack;
  /** Rotations per second for turbofan blades / submarine propeller / radar dish */
  fanSpeed?: number;
  /** Turret rotation yaw in radians (tank / naval gun turret / radar array) */
  turretYaw?: ScalarTrack;
  /** Barrel elevation pitch in radians */
  barrelPitch?: ScalarTrack;
  /** 0..1 deterministic recoil impulse peak */
  recoil?: ScalarTrack;
  /** 0 = assembled, 1 = fully exploded along sub-component vectors (gadgets / turbofan) */
  explodeFactor?: ScalarTrack;
  /** Optional named-node overrides for GLB assets (`nodeName -> [rx, ry, rz]`) */
  glbNodeRotations?: Record<string, [number, number, number]>;
}

/**
 * Real-time Three.js Cross-Section Clipping Plane specification.
 * Reveals internal mechanisms (turbofan airflow, B-2 rotary bomb bay, gadget PCB).
 */
export interface CutawayPlaneSpec {
  enabled: boolean;
  /** Axis along which the clipping normal points */
  axis: 'x' | 'y' | 'z';
  /** Invert normal direction to reveal opposite half */
  invert?: boolean;
  /** Clipping plane offset along chosen axis (scalar or `[start, end]` animated sweep) */
  position: ScalarTrack;
  /** Accent color for internal cutaway highlight */
  highlightColor?: string;
}

/**
 * Deterministic 3D Spline Flight / Motion Path Controller specification.
 */
export interface FlightPathSpec {
  /** Ordered 3D world-space spline waypoints (minimum 2 points) */
  waypoints: Array<[number, number, number]>;
  /** Interpolation easing along spline (default 'linear' for smooth cruise) */
  easing?: EasingKind;
  /** Multiplier for automatic banking roll when turning (default 1.0, 0 = level flight) */
  bankMultiplier?: number;
  /** Explicit extra bank/roll angle in radians (scalar or `[start, end]`) */
  bankAngle?: ScalarTrack;
  /** Optional flight maneuver profile overlay */
  maneuver?: 'cruise' | 'takeoff' | 'landing' | 'dogfight' | 'flyby';
  /** Optional wingman / formation offset relative to spline tangent frame `[right, up, back]` */
  formationOffset?: [number, number, number];
  /** Curve tension for Catmull-Rom spline (default 0.5) */
  tension?: number;
}

export interface TechLiveryPalette {
  primary?: string;
  secondary?: string;
  accent?: string;
  canopy?: string;
  emissive?: string;
  /** Screen UI theme for dynamic gadget screens */
  screenMode?: 'radar' | 'terminal' | 'modern-os' | 'telemetry';
}

export interface TechEntitySpec {
  entityId: string;
  preset: TechPresetId;
  /** Asset pipeline: 'procedural' (built-in parametric 3D) or 'glb' (external GLB + Auto-Toon Injector) */
  source?: TechAssetSource;
  /** Static URL/path for GLB assets (e.g. staticFile('models/f22.glb')) when source === 'glb' */
  glbUrl?: string;
  /** Base world-space position (overridden if `flightPath` is active) */
  position?: [number, number, number];
  /** Optional end position for simple linear translation without spline */
  endPosition?: [number, number, number];
  /** Base Euler rotation `[rx, ry, rz]` in radians */
  rotation?: [number, number, number];
  /** Optional end Euler rotation `[rx, ry, rz]` */
  endRotation?: [number, number, number];
  /** Uniform scale multiplier (default 1.0) */
  scale?: number;
  livery?: TechLiveryPalette;
  articulations?: ArticulationKeyframes;
  cutaway?: CutawayPlaneSpec;
  flightPath?: FlightPathSpec;
  /** Enables thermal/IR overlay tint on fuselage/exhausts */
  thermalOverlay?: boolean;
  /** Enables internal circuit pulse animation on PCB/gadgets */
  circuitPulse?: boolean;
}

export type TechVfxKind =
  | 'afterburner'
  | 'contrails'
  | 'mach-cone'
  | 'radar-pulse'
  | 'stealth-deflect'
  | 'thermal-overlay'
  | 'airflow'
  | 'flares'
  | 'missile-launch'
  | 'muzzle-flash'
  | 'wake';

export interface TechVfxEvent {
  id: string;
  kind: TechVfxKind;
  /** Attach VFX relative to a techEntity's animated transform, or leave undefined for world space */
  targetEntityId?: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number;
  color?: string;
  secondaryColor?: string;
  /** Start/end window in local scene seconds */
  startSec?: number;
  endSec?: number;
  /** Mode for radar deflection visualization: stealth deflects rays away; conventional reflects back */
  stealthMode?: 'stealth' | 'conventional';
  intensity?: number;
}

/**
 * 3D-Anchored Technical Callout projected cleanly into 2D Safe Zone (9:16 & 16:9).
 */
export interface Callout3DSpec {
  id: string;
  /** Target world coordinate OR local offset if `anchorEntityId` is set */
  target: [number, number, number];
  anchorEntityId?: string;
  label: string;
  sublabel?: string;
  /** Preferred side for safe-zone label dock */
  side?: 'left' | 'right' | 'auto';
  /** Vertical slot index (0..3) to guarantee zero label overlap on 9:16 screens */
  slotIndex?: number;
  accentColor?: string;
  startSec?: number;
  endSec?: number;
}

export interface ScaleComparisonItemSpec {
  entityId: string;
  preset: AviationPresetId | NavalPresetId | GroundTechPresetId;
  label: string;
  /** Real-world span/length in meters used for precision proportional scaling & dimension lines */
  realMeters: number;
  dimensionKind?: 'wingspan' | 'length';
  livery?: TechLiveryPalette;
}

export interface ScaleComparisonSpec {
  title?: string;
  /** World units per real-world meter (default auto-fitted to stage width) */
  metersPerUnit?: number;
  /** Show top-down blueprint ruler grid & dimension lines */
  showRulers?: boolean;
  items: ScaleComparisonItemSpec[];
}

export interface SpecCardComparisonItem {
  name: string;
  tag?: string;
  highlight?: boolean;
  metrics: Array<{
    label: string;
    value: string;
    barRatio?: number; // 0..1 visual comparison bar
  }>;
}

export interface TechEnvironmentOptions {
  /** 'day' or 'night-stealth' for high-altitude-sky; 'dawn' | 'dusk' | 'storm' for open-ocean */
  moodVariant?: 'day' | 'night-stealth' | 'dawn' | 'dusk' | 'storm';
  /** Cloud / ocean scroll speed multiplier */
  motionSpeed?: number;
  /** Show carrier deck markings instead of runway tarmac in hangar-tarmac */
  carrierDeck?: boolean;
  /** Floor grid color override for studio-blueprint */
  gridColor?: string;
}

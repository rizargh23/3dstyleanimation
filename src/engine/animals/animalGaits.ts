import type {
  AnimalCategory,
  AnimalGaitType,
  AnimalSpeciesId,
  AnimalSurfaceKind,
} from '../../schema/animals';
import type { SurfaceTextureKind } from '../core/textures';

export interface AnimalLegPose {
  hip: number;
  knee: number;
  hipZ?: number;
}

/**
 * Deterministic articulated pose output for all v4.0 animal & creature species.
 * Quadruped leg order: [0] Front-Left (FL), [1] Front-Right (FR), [2] Hind-Left (HL), [3] Hind-Right (HR).
 */
export interface AnimalJointPose {
  bodyBob: number;
  bodyPitch: number;
  bodyRoll: number;
  neckPitch: number;
  neckYaw: number;
  headPitch: number;
  tailSwing: number;
  tailYaw: number;
  wingFlapL: number;
  wingFlapR: number;
  wingFold: number;
  earFlap: number;
  trunkBend: number;
  trunkSwing: number;
  spineWave: number;
  legs: AnimalLegPose[];
}

export const SPECIES_DEFAULT_CATEGORY: Record<AnimalSpeciesId, AnimalCategory> = {
  horse: 'riding',
  camel: 'riding',
  elephant: 'working',
  dog: 'mammal',
  wolf: 'wild',
  sheep: 'livestock',
  ox: 'livestock',
  eagle: 'bird',
  dove: 'bird',
  raven: 'bird',
  crocodile: 'reptile',
};

export const SPECIES_SURFACE_MAP: Record<AnimalSpeciesId, AnimalSurfaceKind> = {
  horse: 'fur',
  camel: 'fur',
  elephant: 'skin',
  dog: 'fur',
  wolf: 'fur',
  sheep: 'wool',
  ox: 'fur',
  eagle: 'feathers',
  dove: 'feathers',
  raven: 'feathers',
  crocodile: 'scales',
};

export function mapAnimalSurfaceToTexture(surface: AnimalSurfaceKind): SurfaceTextureKind {
  switch (surface) {
    case 'skin':
      return 'leather';
    case 'scales':
      return 'stone';
    default:
      return 'fabric';
  }
}

export function isBirdSpecies(species: AnimalSpeciesId): boolean {
  return species === 'eagle' || species === 'dove' || species === 'raven';
}

function makeLegCycle(
  cyclePhase: number,
  strideAmp: number,
  kneeAmp: number,
  isHind: boolean
): AnimalLegPose {
  const s = Math.sin(cyclePhase);
  const lift = Math.max(0, Math.cos(cyclePhase));
  return {
    hip: s * strideAmp,
    knee: isHind ? -lift * kneeAmp : lift * kneeAmp,
  };
}

function createZeroPose(): AnimalJointPose {
  return {
    bodyBob: 0,
    bodyPitch: 0,
    bodyRoll: 0,
    neckPitch: 0,
    neckYaw: 0,
    headPitch: 0,
    tailSwing: 0,
    tailYaw: 0,
    wingFlapL: 0,
    wingFlapR: 0,
    wingFold: 0,
    earFlap: 0,
    trunkBend: 0,
    trunkSwing: 0,
    spineWave: 0,
    legs: [
      { hip: 0, knee: 0 },
      { hip: 0, knee: 0 },
      { hip: 0, knee: 0 },
      { hip: 0, knee: 0 },
    ],
  };
}

const TWO_PI = Math.PI * 2;

/**
 * Pure deterministic species-specific gait evaluator (ZERO Math.random()).
 * Distinguishes true biological rhythms:
 * - horse: 4-beat walk (0, 0.5, 0.25, 0.75), diagonal 2-beat trot, asymmetric 3-beat gallop
 * - camel: TRUE ipsilateral pacing (FL+HL synced, FR+HR synced) with pendulum neck bob
 * - elephant: heavy slow 4-beat amble, subtle body roll, articulated trunk & ear flap
 * - dog / wolf: snappy bounding trot/gallop & lively tail wag
 * - sheep / ox: compact plodding walk & grazing head dip
 * - eagle / dove / raven: smooth downstroke/upstroke wing flap & fold/land flare
 * - crocodile: S-curve spine wave & sprawling lateral hipZ crawl
 */
export function computeAnimalGaitPose(
  species: AnimalSpeciesId,
  gait: AnimalGaitType,
  timeSec: number,
  phaseOffset = 0,
  speed = 1
): AnimalJointPose {
  const safeSpeed = Math.max(0.1, speed);
  const t = timeSec * safeSpeed + phaseOffset;
  const pose = createZeroPose();

  // --- BIRDS: eagle, dove, raven ---
  if (isBirdSpecies(species)) {
    const baseFreq = species === 'dove' ? 10.5 : species === 'raven' ? 6.8 : 4.2;
    const flapPhase = t * baseFreq;
    if (gait === 'fly') {
      const wave = Math.sin(flapPhase);
      const asymStroke = wave > 0 ? wave * 0.92 : wave * 0.68;
      pose.bodyBob = -Math.sin(flapPhase - 0.5) * (species === 'eagle' ? 0.14 : 0.09);
      pose.bodyPitch = 0.08 + Math.cos(flapPhase) * 0.06;
      pose.bodyRoll = Math.sin(t * 0.7) * 0.08;
      pose.wingFlapL = asymStroke;
      pose.wingFlapR = asymStroke;
      pose.wingFold = 0;
      pose.tailSwing = Math.sin(flapPhase) * 0.09;
      pose.neckPitch = -0.05;
      pose.legs = [
        { hip: 0.95, knee: 0.3 },
        { hip: 0.95, knee: 0.3 },
      ];
      return pose;
    }
    if (gait === 'glide') {
      const micro = Math.sin(t * 1.8) * 0.08;
      pose.bodyBob = Math.sin(t * 1.1) * 0.08;
      pose.bodyPitch = 0.04;
      pose.bodyRoll = Math.sin(t * 0.65) * 0.14;
      pose.wingFlapL = 0.14 + micro;
      pose.wingFlapR = 0.14 + micro;
      pose.wingFold = 0.08;
      pose.tailSwing = Math.sin(t * 0.9) * 0.06;
      pose.neckPitch = -0.03;
      pose.legs = [
        { hip: 1.0, knee: 0.35 },
        { hip: 1.0, knee: 0.35 },
      ];
      return pose;
    }
    if (gait === 'land') {
      const flare = Math.sin(flapPhase * 1.25) * 0.42;
      pose.bodyBob = Math.sin(t * 2.5) * 0.04;
      pose.bodyPitch = -0.38;
      pose.wingFlapL = 0.48 + flare;
      pose.wingFlapR = 0.48 + flare;
      pose.wingFold = 0.22;
      pose.tailSwing = 0.32;
      pose.neckPitch = 0.24;
      pose.legs = [
        { hip: -0.58, knee: 0.18 },
        { hip: -0.58, knee: 0.18 },
      ];
      return pose;
    }
    if (gait === 'walk' || gait === 'trot') {
      const hop = Math.abs(Math.sin(t * 5.2));
      pose.bodyBob = hop * 0.04;
      pose.bodyPitch = 0.1 + hop * 0.06;
      pose.wingFold = 0.88;
      pose.neckPitch = Math.sin(t * 5.2) * 0.16;
      pose.neckYaw = Math.sin(t * 1.8) * 0.18;
      pose.legs = [
        { hip: Math.sin(t * 5.2) * 0.35, knee: 0.12 },
        { hip: -Math.sin(t * 5.2) * 0.35, knee: 0.12 },
      ];
      return pose;
    }
    // Idle perched
    pose.bodyBob = Math.sin(t * 2.1) * 0.014;
    pose.wingFold = 0.94;
    pose.neckYaw = Math.sin(t * 1.15) * 0.26;
    pose.headPitch = Math.sin(t * 1.9) * 0.07;
    pose.tailSwing = Math.sin(t * 2.4) * 0.05;
    pose.legs = [
      { hip: 0.04, knee: 0.08 },
      { hip: 0.04, knee: 0.08 },
    ];
    return pose;
  }

  // --- REPTILE: crocodile ---
  if (species === 'crocodile') {
    if (gait === 'walk' || gait === 'amble' || gait === 'trot' || gait === 'swim') {
      const freq = gait === 'swim' ? 3.8 : 3.0;
      const phase = t * freq;
      const isSwim = gait === 'swim';
      pose.spineWave = Math.sin(phase) * (isSwim ? 0.28 : 0.18);
      pose.bodyRoll = Math.sin(phase) * (isSwim ? 0.06 : 0.045);
      pose.bodyBob = isSwim ? Math.sin(phase * 0.5) * 0.03 : Math.abs(Math.sin(phase)) * 0.014;
      pose.neckYaw = -pose.spineWave * 0.65;
      pose.tailYaw = Math.sin(phase - 0.9) * (isSwim ? 0.52 : 0.32);
      if (isSwim) {
        pose.legs = [
          { hip: 0.95, knee: 0.2, hipZ: -0.58 },
          { hip: 0.95, knee: 0.2, hipZ: 0.58 },
          { hip: 1.05, knee: 0.25, hipZ: -0.52 },
          { hip: 1.05, knee: 0.25, hipZ: 0.52 },
        ];
      } else {
        const sFL = Math.sin(phase);
        const sFR = Math.sin(phase + Math.PI);
        const sHL = Math.sin(phase + Math.PI);
        const sHR = Math.sin(phase);
        pose.legs = [
          { hip: sFL * 0.42, knee: Math.max(0, Math.cos(phase)) * 0.28, hipZ: -0.44 },
          { hip: sFR * 0.42, knee: Math.max(0, Math.cos(phase + Math.PI)) * 0.28, hipZ: 0.44 },
          { hip: sHL * 0.38, knee: Math.max(0, Math.cos(phase + Math.PI)) * 0.24, hipZ: -0.46 },
          { hip: sHR * 0.38, knee: Math.max(0, Math.cos(phase)) * 0.24, hipZ: 0.46 },
        ];
      }
      return pose;
    }
    // Idle crocodile
    pose.bodyBob = Math.sin(t * 1.1) * 0.006;
    pose.spineWave = Math.sin(t * 0.7) * 0.03;
    pose.tailYaw = Math.sin(t * 0.9) * 0.09;
    pose.legs = [
      { hip: 0, knee: 0.1, hipZ: -0.46 },
      { hip: 0, knee: 0.1, hipZ: 0.46 },
      { hip: 0, knee: 0.1, hipZ: -0.48 },
      { hip: 0, knee: 0.1, hipZ: 0.48 },
    ];
    return pose;
  }

  // --- HORSE ---
  if (species === 'horse') {
    if (gait === 'walk') {
      // 4-beat walk: exact phase offsets [0, 0.5, 0.25, 0.75] for [FL, FR, HL, HR]
      const phase = t * 4.4;
      const phases = [0, 0.5, 0.25, 0.75];
      pose.bodyBob = Math.abs(Math.sin(phase)) * 0.032;
      pose.bodyPitch = Math.sin(phase * 2) * 0.018;
      pose.bodyRoll = Math.sin(phase) * 0.022;
      pose.neckPitch = Math.sin(phase * 2 - 0.3) * 0.065;
      pose.neckYaw = Math.sin(t * 0.9) * 0.06;
      pose.tailSwing = 0.12 + Math.sin(t * 2.8) * 0.08;
      pose.tailYaw = Math.sin(t * 1.9) * 0.1;
      pose.legs = phases.map((p, i) => makeLegCycle(phase + p * TWO_PI, 0.36, 0.52, i >= 2));
      return pose;
    }
    if (gait === 'trot' || gait === 'pace') {
      // Diagonal 2-beat trot: FL+HR synced (0), FR+HL synced (0.5)
      const phase = t * 6.2;
      const phases = [0, 0.5, 0.5, 0];
      pose.bodyBob = Math.abs(Math.sin(phase)) * 0.058;
      pose.bodyPitch = Math.cos(phase) * 0.04;
      pose.bodyRoll = Math.sin(phase) * 0.016;
      pose.neckPitch = Math.sin(phase) * 0.11;
      pose.neckYaw = Math.sin(t * 1.1) * 0.07;
      pose.tailSwing = 0.22 + Math.sin(t * 4.4) * 0.1;
      pose.tailYaw = Math.sin(t * 2.2) * 0.08;
      pose.legs = phases.map((p, i) => makeLegCycle(phase + p * TWO_PI, 0.52, 0.82, i >= 2));
      return pose;
    }
    if (gait === 'gallop' || gait === 'jump') {
      // Asymmetric 3-beat gallop with strong pitch surge
      const phase = t * (gait === 'jump' ? 6.8 : 8.6);
      const phases = [0.0, 0.22, 0.52, 0.72];
      pose.bodyBob = Math.max(0, Math.sin(phase)) * 0.13 + (gait === 'jump' ? 0.28 : 0);
      pose.bodyPitch = Math.sin(phase - 0.45) * 0.15 + (gait === 'jump' ? -0.18 : 0);
      pose.bodyRoll = Math.sin(phase * 0.5) * 0.03;
      pose.neckPitch = 0.18 + Math.sin(phase - 0.2) * 0.18;
      pose.headPitch = -0.12;
      pose.tailSwing = 0.42 + Math.sin(phase) * 0.16;
      pose.legs = phases.map((p, i) => makeLegCycle(phase + p * TWO_PI, 0.76, 1.05, i >= 2));
      return pose;
    }
    if (gait === 'graze') {
      pose.bodyBob = Math.sin(t * 1.4) * 0.01;
      pose.neckPitch = 0.92 + Math.sin(t * 1.6) * 0.08;
      pose.neckYaw = Math.sin(t * 0.8) * 0.14;
      pose.headPitch = 0.22 + Math.sin(t * 3.1) * 0.06;
      pose.tailSwing = Math.sin(t * 2.2) * 0.09;
      pose.legs = [
        { hip: -0.12, knee: 0.06 },
        { hip: 0.14, knee: 0.04 },
        { hip: -0.05, knee: -0.04 },
        { hip: 0.05, knee: -0.04 },
      ];
      return pose;
    }
    // Horse idle
    pose.bodyBob = Math.sin(t * 2.1) * 0.012;
    pose.neckPitch = Math.sin(t * 1.9) * 0.055;
    pose.neckYaw = Math.sin(t * 1.1) * 0.07;
    pose.tailSwing = Math.sin(t * 3.4) * 0.1;
    pose.tailYaw = Math.sin(t * 1.5) * 0.08;
    pose.legs = [
      { hip: 0, knee: 0.04 },
      { hip: 0, knee: 0.04 },
      { hip: 0, knee: -0.05 },
      { hip: 0, knee: -0.05 },
    ];
    return pose;
  }

  // --- CAMEL: TRUE IPSILATERAL PACING ---
  if (species === 'camel') {
    if (gait === 'pace' || gait === 'walk' || gait === 'trot' || gait === 'amble') {
      // TRUE ipsilateral pacing: FL+HL synced (0), FR+HR synced (0.5)
      const freq = gait === 'walk' ? 3.8 : 4.6;
      const phase = t * freq;
      const phases = [0, 0.5, 0, 0.5];
      pose.bodyBob = Math.abs(Math.sin(phase)) * 0.052;
      pose.bodyPitch = Math.sin(phase) * 0.032;
      // Distinct lateral sway from both left legs then both right legs advancing together
      pose.bodyRoll = Math.sin(phase) * 0.058;
      // Smooth pendulum neck bob
      pose.neckPitch = Math.sin(phase - 0.35) * 0.11;
      pose.neckYaw = Math.sin(phase * 0.5) * 0.07;
      pose.headPitch = -Math.sin(phase - 0.6) * 0.06;
      pose.tailSwing = Math.sin(t * 2.9) * 0.09;
      pose.legs = phases.map((p, i) => makeLegCycle(phase + p * TWO_PI, 0.38, 0.56, i >= 2));
      return pose;
    }
    if (gait === 'gallop') {
      const phase = t * 6.8;
      const phases = [0, 0.42, 0.08, 0.5];
      pose.bodyBob = Math.abs(Math.sin(phase)) * 0.095;
      pose.bodyPitch = Math.sin(phase - 0.4) * 0.11;
      pose.bodyRoll = Math.sin(phase) * 0.05;
      pose.neckPitch = Math.sin(phase - 0.3) * 0.16;
      pose.tailSwing = 0.25 + Math.sin(phase) * 0.12;
      pose.legs = phases.map((p, i) => makeLegCycle(phase + p * TWO_PI, 0.56, 0.72, i >= 2));
      return pose;
    }
    if (gait === 'graze') {
      pose.bodyBob = Math.sin(t * 1.2) * 0.012;
      pose.neckPitch = 0.85 + Math.sin(t * 1.4) * 0.08;
      pose.neckYaw = Math.sin(t * 0.75) * 0.15;
      pose.headPitch = 0.18;
      return pose;
    }
    // Camel idle
    pose.bodyBob = Math.sin(t * 1.8) * 0.015;
    pose.neckPitch = Math.sin(t * 1.4) * 0.065;
    pose.neckYaw = Math.sin(t * 0.9) * 0.08;
    pose.tailSwing = Math.sin(t * 2.6) * 0.08;
    return pose;
  }

  // --- ELEPHANT ---
  if (species === 'elephant') {
    const isMoving =
      gait === 'amble' || gait === 'walk' || gait === 'trot' || gait === 'gallop';
    if (isMoving) {
      const phase = t * (gait === 'gallop' ? 3.8 : 2.5);
      // Heavy slow 4-beat amble
      const phases = [0, 0.5, 0.25, 0.75];
      pose.bodyBob = Math.abs(Math.sin(phase * 2)) * 0.028;
      pose.bodyPitch = Math.sin(phase) * 0.02;
      pose.bodyRoll = Math.sin(phase) * 0.048;
      pose.neckPitch = Math.sin(phase) * 0.04;
      pose.trunkBend = 0.22 + Math.sin(phase - 0.5) * 0.28;
      pose.trunkSwing = Math.sin(phase) * 0.18;
      pose.earFlap = 0.22 + Math.sin(t * 2.2) * 0.24;
      pose.tailSwing = Math.sin(phase * 1.5) * 0.14;
      pose.legs = phases.map((p, i) => makeLegCycle(phase + p * TWO_PI, 0.26, 0.34, i >= 2));
      return pose;
    }
    // Idle elephant
    pose.bodyBob = Math.sin(t * 1.2) * 0.012;
    pose.bodyRoll = Math.sin(t * 0.7) * 0.02;
    pose.trunkBend = 0.18 + Math.sin(t * 1.45) * 0.32;
    pose.trunkSwing = Math.sin(t * 1.1) * 0.24;
    pose.earFlap = 0.16 + Math.max(0, Math.sin(t * 1.85)) * 0.32;
    pose.tailSwing = Math.sin(t * 2.1) * 0.1;
    return pose;
  }

  // --- DOG / WOLF ---
  if (species === 'dog' || species === 'wolf') {
    const isDog = species === 'dog';
    if (gait === 'trot' || gait === 'walk' || gait === 'pace') {
      const freq = gait === 'walk' ? 6.2 : 8.4;
      const phase = t * freq;
      const phases = [0, 0.5, 0.5, 0];
      pose.bodyBob = Math.abs(Math.sin(phase)) * 0.045;
      pose.bodyPitch = Math.sin(phase) * 0.045;
      pose.neckPitch = Math.sin(phase) * 0.06;
      pose.tailSwing = isDog ? 0.18 : -0.14;
      pose.tailYaw = Math.sin(t * (isDog ? 12.0 : 4.2)) * (isDog ? 0.52 : 0.18);
      pose.earFlap = Math.sin(phase) * (isDog ? 0.14 : 0.04);
      pose.legs = phases.map((p, i) => makeLegCycle(phase + p * TWO_PI, 0.52, 0.76, i >= 2));
      return pose;
    }
    if (gait === 'gallop' || gait === 'jump') {
      const phase = t * 11.2;
      const phases = [0.0, 0.14, 0.5, 0.64];
      pose.bodyBob = Math.max(0, Math.sin(phase)) * 0.09 + (gait === 'jump' ? 0.18 : 0);
      pose.bodyPitch = Math.sin(phase - 0.3) * 0.18;
      pose.neckPitch = 0.1 + Math.sin(phase) * 0.12;
      pose.tailSwing = isDog ? 0.3 : 0.05;
      pose.tailYaw = Math.sin(t * 10.5) * (isDog ? 0.42 : 0.15);
      pose.legs = phases.map((p, i) => makeLegCycle(phase + p * TWO_PI, 0.78, 1.0, i >= 2));
      return pose;
    }
    if (gait === 'graze') {
      pose.neckPitch = 0.65 + Math.sin(t * 2.2) * 0.08;
      pose.tailYaw = Math.sin(t * 8.0) * (isDog ? 0.38 : 0.1);
      return pose;
    }
    // Idle dog/wolf
    pose.bodyBob = Math.sin(t * 3.1) * 0.012;
    pose.neckYaw = Math.sin(t * 1.1) * 0.14;
    pose.tailYaw = Math.sin(t * (isDog ? 9.5 : 2.6)) * (isDog ? 0.46 : 0.14);
    pose.tailSwing = isDog ? 0.22 : -0.18;
    return pose;
  }

  // --- SHEEP / OX: compact plodding walk & grazing ---
  const isOx = species === 'ox';
  if (gait === 'walk' || gait === 'amble' || gait === 'trot' || gait === 'pace') {
    const freq = isOx ? 3.6 : 4.8;
    const phase = t * freq;
    const phases = [0, 0.5, 0.25, 0.75];
    pose.bodyBob = Math.abs(Math.sin(phase)) * (isOx ? 0.025 : 0.03);
    pose.bodyRoll = Math.sin(phase) * (isOx ? 0.038 : 0.028);
    pose.neckPitch = Math.sin(phase * 2) * 0.04;
    pose.tailSwing = Math.sin(t * 2.4) * (isOx ? 0.18 : 0.08);
    pose.legs = phases.map((p, i) =>
      makeLegCycle(phase + p * TWO_PI, isOx ? 0.3 : 0.34, isOx ? 0.42 : 0.46, i >= 2)
    );
    return pose;
  }
  if (gait === 'gallop') {
    const phase = t * 6.4;
    const phases = [0, 0.2, 0.52, 0.72];
    pose.bodyBob = Math.abs(Math.sin(phase)) * 0.06;
    pose.bodyPitch = Math.sin(phase) * 0.09;
    pose.legs = phases.map((p, i) => makeLegCycle(phase + p * TWO_PI, 0.5, 0.65, i >= 2));
    return pose;
  }
  if (gait === 'graze') {
    pose.bodyBob = Math.sin(t * 1.4) * 0.008;
    pose.neckPitch = (isOx ? 0.68 : 0.82) + Math.sin(t * 1.8) * 0.06;
    pose.neckYaw = Math.sin(t * 0.9) * 0.14;
    pose.headPitch = 0.22 + Math.sin(t * 2.8) * 0.05;
    pose.tailSwing = Math.sin(t * 2.2) * 0.08;
    return pose;
  }
  // Idle sheep / ox
  pose.bodyBob = Math.sin(t * 1.8) * 0.01;
  pose.neckYaw = Math.sin(t * 0.8) * 0.09;
  pose.tailSwing = Math.sin(t * 2.0) * (isOx ? 0.14 : 0.05);
  return pose;
}

import type { AnimalGaitType, AnimalSpeciesId } from '../../schema/animals';

/**
 * Engine3D V5.0 — Species-Specific Animal Biomechanics & Terrain Contact.
 *
 * Each of the 11 species has its own anatomical mass, limb geometry, spine flexibility,
 * gait beat pattern, and terrain-slope alignment. Never uses a single universal cycle.
 */

export type DetailedHorseGait = 'idle' | 'walk' | 'trot' | 'canter' | 'gallop' | 'turn' | 'stop';
export type DetailedBirdGait = 'walk' | 'takeoff' | 'flight' | 'glide' | 'landing';

export interface SpeciesBiomechanicsSpec {
  species: AnimalSpeciesId;
  massKg: number;
  strideLengthM: number;
  bodyLengthM: number;
  bodyWidthM: number;
  shoulderHeightM: number;
  spineFlexibility: number; // 0 (rigid ox) .. 1 (undulating crocodile)
  neckFlexibility: number;
  tailFlexibility: number;
  gaitBeatLabel: string;
  /** Phase offsets [FL, FR, BL, BR] in normalized 0..1 stride cycle */
  quadrupedPhaseOffsets: [number, number, number, number];
  /** Duty factor (fraction of stride spent on ground) */
  defaultDutyFactor: number;
  maxSpeedMps: number;
}

export const SPECIES_BIOMECHANICS: Record<AnimalSpeciesId, SpeciesBiomechanicsSpec> = {
  horse: {
    species: 'horse',
    massKg: 520,
    strideLengthM: 2.35,
    bodyLengthM: 1.55,
    bodyWidthM: 0.58,
    shoulderHeightM: 1.55,
    spineFlexibility: 0.35,
    neckFlexibility: 0.7,
    tailFlexibility: 0.85,
    gaitBeatLabel: '4-beat walk / 2-beat diagonal trot / 3-beat canter / 4-beat gallop',
    quadrupedPhaseOffsets: [0, 0.5, 0.5, 0], // diagonal trot baseline
    defaultDutyFactor: 0.48,
    maxSpeedMps: 14.5,
  },
  camel: {
    species: 'camel',
    massKg: 580,
    strideLengthM: 2.4,
    bodyLengthM: 1.75,
    bodyWidthM: 0.66,
    shoulderHeightM: 1.85,
    spineFlexibility: 0.25,
    neckFlexibility: 0.82,
    tailFlexibility: 0.45,
    gaitBeatLabel: '2-beat ipsilateral pace with lateral body sway',
    quadrupedPhaseOffsets: [0, 0.5, 0.0, 0.5], // true camel pace!
    defaultDutyFactor: 0.58,
    maxSpeedMps: 10.5,
  },
  elephant: {
    species: 'elephant',
    massKg: 4800,
    strideLengthM: 2.6,
    bodyLengthM: 2.6,
    bodyWidthM: 1.35,
    shoulderHeightM: 2.75,
    spineFlexibility: 0.12,
    neckFlexibility: 0.28,
    tailFlexibility: 0.55,
    gaitBeatLabel: 'heavy 4-beat ambling walk with mass transfer & trunk sway',
    quadrupedPhaseOffsets: [0, 0.5, 0.25, 0.75],
    defaultDutyFactor: 0.74,
    maxSpeedMps: 5.5,
  },
  ox: {
    species: 'ox',
    massKg: 760,
    strideLengthM: 1.48,
    bodyLengthM: 1.65,
    bodyWidthM: 0.78,
    shoulderHeightM: 1.4,
    spineFlexibility: 0.18,
    neckFlexibility: 0.35,
    tailFlexibility: 0.6,
    gaitBeatLabel: 'slow heavy 4-beat draft walk',
    quadrupedPhaseOffsets: [0, 0.5, 0.28, 0.78],
    defaultDutyFactor: 0.68,
    maxSpeedMps: 3.8,
  },
  wolf: {
    species: 'wolf',
    massKg: 42,
    strideLengthM: 1.35,
    bodyLengthM: 0.96,
    bodyWidthM: 0.3,
    shoulderHeightM: 0.72,
    spineFlexibility: 0.78,
    neckFlexibility: 0.74,
    tailFlexibility: 0.85,
    gaitBeatLabel: '2-beat loping trot / rotary gallop',
    quadrupedPhaseOffsets: [0, 0.5, 0.5, 0],
    defaultDutyFactor: 0.44,
    maxSpeedMps: 13.5,
  },
  dog: {
    species: 'dog',
    massKg: 28,
    strideLengthM: 1.05,
    bodyLengthM: 0.78,
    bodyWidthM: 0.26,
    shoulderHeightM: 0.56,
    spineFlexibility: 0.72,
    neckFlexibility: 0.78,
    tailFlexibility: 0.95,
    gaitBeatLabel: '2-beat energetic trot / bounding run',
    quadrupedPhaseOffsets: [0, 0.5, 0.5, 0],
    defaultDutyFactor: 0.46,
    maxSpeedMps: 11.2,
  },
  dove: {
    species: 'dove',
    massKg: 0.38,
    strideLengthM: 0.14,
    bodyLengthM: 0.26,
    bodyWidthM: 0.12,
    shoulderHeightM: 0.19,
    spineFlexibility: 0.28,
    neckFlexibility: 0.82,
    tailFlexibility: 0.65,
    gaitBeatLabel: 'quick crisp wingbeat / gentle descending glide',
    quadrupedPhaseOffsets: [0, 0.5, 0, 0.5],
    defaultDutyFactor: 0.5,
    maxSpeedMps: 16.0,
  },
  eagle: {
    species: 'eagle',
    massKg: 4.8,
    strideLengthM: 0.34,
    bodyLengthM: 0.62,
    bodyWidthM: 0.26,
    shoulderHeightM: 0.48,
    spineFlexibility: 0.26,
    neckFlexibility: 0.78,
    tailFlexibility: 0.72,
    gaitBeatLabel: 'deep majestic wingbeat / thermal soar',
    quadrupedPhaseOffsets: [0, 0.5, 0, 0.5],
    defaultDutyFactor: 0.5,
    maxSpeedMps: 22.0,
  },
  raven: {
    species: 'raven',
    massKg: 1.15,
    strideLengthM: 0.22,
    bodyLengthM: 0.42,
    bodyWidthM: 0.16,
    shoulderHeightM: 0.3,
    spineFlexibility: 0.34,
    neckFlexibility: 0.88,
    tailFlexibility: 0.68,
    gaitBeatLabel: 'steady flap / gliding bank / bipedal hop',
    quadrupedPhaseOffsets: [0, 0.5, 0, 0.5],
    defaultDutyFactor: 0.5,
    maxSpeedMps: 15.0,
  },
  crocodile: {
    species: 'crocodile',
    massKg: 420,
    strideLengthM: 0.88,
    bodyLengthM: 2.35,
    bodyWidthM: 0.58,
    shoulderHeightM: 0.42,
    spineFlexibility: 0.96,
    neckFlexibility: 0.4,
    tailFlexibility: 1.0,
    gaitBeatLabel: 'sprawling walk with traveling lateral S-wave undulation',
    quadrupedPhaseOffsets: [0, 0.5, 0.5, 0],
    defaultDutyFactor: 0.72,
    maxSpeedMps: 4.2,
  },
  sheep: {
    species: 'sheep',
    massKg: 68,
    strideLengthM: 0.92,
    bodyLengthM: 0.88,
    bodyWidthM: 0.42,
    shoulderHeightM: 0.68,
    spineFlexibility: 0.28,
    neckFlexibility: 0.62,
    tailFlexibility: 0.45,
    gaitBeatLabel: 'nimble 4-beat flock walk / springy trot',
    quadrupedPhaseOffsets: [0, 0.5, 0.26, 0.76],
    defaultDutyFactor: 0.56,
    maxSpeedMps: 7.4,
  },
};

export interface BiomechanicalGaitSample {
  /** Hip/shoulder swing angles [FL, FR, BL, BR] in radians */
  limbAngles: [number, number, number, number];
  /** Grounded contact booleans [FL, FR, BL, BR] */
  limbPlanted: [boolean, boolean, boolean, boolean];
  /** Multi-segment spine pitch flexion (gallop/canter) */
  spineFlexPitch: number;
  /** Lateral spine S-wave yaw (crocodile/camel/canids) */
  spineWaveYaw: number;
  /** Head/neck stabilization pitch */
  neckStabilizePitch: number;
  /** Vertical CoM displacement (meters) */
  bodyBounceY: number;
  /** Lateral body sway roll (camel/elephant) */
  bodySwayRoll: number;
  /** True during suspension phase (e.g. horse gallop, wolf run) */
  airborne: boolean;
  /** Wing angle for birds (radians, 0 = horizontal glide) */
  wingFlapAngle: number;
  /** Tail counter-balance yaw/pitch */
  tailYaw: number;
  tailPitch: number;
}

/**
 * Computes physically distinct gait kinematics for any of the 11 species and gait state.
 */
export function evaluateBiomechanicalAnimalGait(
  species: AnimalSpeciesId,
  gait: AnimalGaitType | DetailedHorseGait | DetailedBirdGait,
  timeSec: number,
  speedMps?: number
): BiomechanicalGaitSample {
  const spec = SPECIES_BIOMECHANICS[species];
  const isBird = species === 'dove' || species === 'eagle' || species === 'raven';

  if (isBird) {
    const flapFreq =
      species === 'eagle' ? 2.4 : species === 'raven' ? 4.4 : 6.2;
    if (gait === 'glide') {
      return {
        limbAngles: [0, 0, 0, 0],
        limbPlanted: [false, false, false, false],
        spineFlexPitch: 0,
        spineWaveYaw: Math.sin(timeSec * 0.9) * 0.04,
        neckStabilizePitch: -0.05,
        bodyBounceY: Math.sin(timeSec * 1.1) * 0.08,
        bodySwayRoll: Math.sin(timeSec * 0.7) * 0.14,
        airborne: true,
        wingFlapAngle: 0.1 + Math.sin(timeSec * 1.2) * 0.04,
        tailYaw: Math.sin(timeSec * 0.7) * 0.12,
        tailPitch: 0.06,
      };
    }
    if (gait === 'takeoff') {
      const f = Math.sin(timeSec * flapFreq * 1.35 * Math.PI * 2);
      return {
        limbAngles: [-0.35, -0.35, 0.2, 0.2],
        limbPlanted: [false, false, false, false],
        spineFlexPitch: -0.28,
        spineWaveYaw: 0,
        neckStabilizePitch: 0.18,
        bodyBounceY: f * 0.12,
        bodySwayRoll: 0,
        airborne: true,
        wingFlapAngle: f * 0.95,
        tailYaw: 0,
        tailPitch: 0.22,
      };
    }
    if (gait === 'landing' || gait === 'land') {
      const f = Math.sin(timeSec * flapFreq * 1.2 * Math.PI * 2);
      return {
        limbAngles: [0.55, 0.55, 0, 0],
        limbPlanted: [false, false, false, false],
        spineFlexPitch: -0.45,
        spineWaveYaw: 0,
        neckStabilizePitch: 0.25,
        bodyBounceY: f * 0.06,
        bodySwayRoll: 0,
        airborne: true,
        wingFlapAngle: 0.35 + f * 0.55,
        tailYaw: 0,
        tailPitch: -0.38,
      };
    }
    if (gait === 'walk') {
      const hop = Math.abs(Math.sin(timeSec * 5.0));
      return {
        limbAngles: [Math.sin(timeSec * 5) * 0.25, -Math.sin(timeSec * 5) * 0.25, 0, 0],
        limbPlanted: [hop < 0.35, hop >= 0.35, true, true],
        spineFlexPitch: 0.08 * hop,
        spineWaveYaw: 0,
        neckStabilizePitch: Math.sin(timeSec * 10) * 0.12,
        bodyBounceY: hop * 0.045,
        bodySwayRoll: Math.sin(timeSec * 5) * 0.06,
        airborne: false,
        wingFlapAngle: -0.9,
        tailYaw: Math.sin(timeSec * 5) * 0.1,
        tailPitch: -0.05,
      };
    }
    const f = Math.sin(timeSec * flapFreq * Math.PI * 2);
    return {
      limbAngles: [0, 0, 0, 0],
      limbPlanted: [false, false, false, false],
      spineFlexPitch: -0.05 * f,
      spineWaveYaw: 0,
      neckStabilizePitch: 0.04 * f,
      bodyBounceY: -f * 0.065,
      bodySwayRoll: Math.sin(timeSec * 1.1) * 0.04,
      airborne: true,
      wingFlapAngle: f * 0.72,
      tailYaw: Math.sin(timeSec * 1.2) * 0.08,
      tailPitch: -f * 0.12,
    };
  }

  // Quadruped / Reptile gait beats
  let offsets: [number, number, number, number] = [...spec.quadrupedPhaseOffsets];
  let duty = spec.defaultDutyFactor;
  let freq = 1.65;
  let amp = 0.42;

  if (species === 'horse') {
    if (gait === 'walk') {
      offsets = [0, 0.5, 0.25, 0.75]; // 4-beat lateral walk
      duty = 0.65;
      freq = 1.15;
      amp = 0.34;
    } else if (gait === 'trot') {
      offsets = [0, 0.5, 0.5, 0]; // 2-beat diagonal trot
      duty = 0.48;
      freq = 1.85;
      amp = 0.48;
    } else if (gait === 'canter') {
      offsets = [0.1, 0.35, 0.68, 0.35]; // 3-beat asymmetric canter!
      duty = 0.38;
      freq = 2.25;
      amp = 0.62;
    } else if (gait === 'gallop') {
      offsets = [0.0, 0.18, 0.52, 0.68]; // 4-beat rotary gallop with suspension phase
      duty = 0.28;
      freq = 2.95;
      amp = 0.78;
    } else if (gait === 'stop') {
      return {
        limbAngles: [0.38, 0.38, -0.32, -0.32],
        limbPlanted: [true, true, true, true],
        spineFlexPitch: -0.14,
        spineWaveYaw: 0,
        neckStabilizePitch: 0.24,
        bodyBounceY: -0.06,
        bodySwayRoll: 0,
        airborne: false,
        wingFlapAngle: 0,
        tailYaw: Math.sin(timeSec * 2.5) * 0.14,
        tailPitch: 0.18,
      };
    }
  } else if (species === 'camel') {
    offsets = [0, 0.5, 0, 0.5]; // True ipsilateral pace
    duty = gait === 'gallop' ? 0.36 : 0.6;
    freq = gait === 'idle' ? 0.4 : gait === 'walk' ? 0.92 : 1.55;
    amp = gait === 'idle' ? 0.02 : 0.38;
  } else if (species === 'elephant') {
    freq = gait === 'idle' ? 0.35 : 0.78;
    amp = gait === 'idle' ? 0.01 : 0.26;
    duty = 0.76;
  } else if (species === 'crocodile') {
    freq = gait === 'idle' ? 0.25 : 1.15;
    amp = gait === 'idle' ? 0.01 : 0.34;
    duty = 0.74;
  } else if (gait === 'gallop') {
    offsets = [0.0, 0.15, 0.5, 0.64];
    duty = 0.32;
    freq = 2.7;
    amp = 0.68;
  } else if (gait === 'idle' || gait === 'graze') {
    freq = 0.35;
    amp = 0.01;
    duty = 1.0;
  }

  const speedScale = speedMps ? Math.max(0.4, Math.min(1.6, speedMps / Math.max(1, spec.maxSpeedMps * 0.35))) : 1.0;
  const phaseBase = timeSec * freq * speedScale;

  const limbAngles: [number, number, number, number] = [0, 0, 0, 0];
  const limbPlanted: [boolean, boolean, boolean, boolean] = [true, true, true, true];
  for (let i = 0; i < 4; i++) {
    const p = (((phaseBase + offsets[i]) % 1) + 1) % 1;
    limbAngles[i] = Math.sin(p * Math.PI * 2) * amp;
    limbPlanted[i] = p < duty;
  }

  const airborne = !limbPlanted[0] && !limbPlanted[1] && !limbPlanted[2] && !limbPlanted[3];
  const isGallop = gait === 'gallop' || gait === 'canter';
  const spineFlexPitch = isGallop
    ? Math.sin(phaseBase * Math.PI * 2) * spec.spineFlexibility * 0.24
    : 0;
  const spineWaveYaw =
    species === 'crocodile'
      ? Math.sin(phaseBase * Math.PI * 2) * 0.32 * spec.spineFlexibility
      : species === 'camel'
        ? Math.sin(phaseBase * Math.PI * 2) * 0.08
        : Math.sin(phaseBase * Math.PI * 2) * 0.06 * spec.spineFlexibility;

  const bodyBounceY =
    gait === 'idle' || gait === 'graze'
      ? Math.sin(timeSec * 1.4) * 0.012
      : species === 'elephant'
        ? Math.abs(Math.sin(phaseBase * Math.PI * 2)) * 0.032
        : (airborne ? 0.14 : Math.abs(Math.sin(phaseBase * Math.PI * 2)) * (isGallop ? 0.11 : 0.048));

  const bodySwayRoll =
    species === 'camel'
      ? Math.sin(phaseBase * Math.PI * 2) * 0.085
      : species === 'elephant'
        ? Math.sin(phaseBase * Math.PI * 2) * 0.045
        : Math.sin(phaseBase * Math.PI * 2) * 0.02;

  return {
    limbAngles,
    limbPlanted,
    spineFlexPitch,
    spineWaveYaw,
    neckStabilizePitch: -spineFlexPitch * 0.55 + Math.sin(phaseBase * Math.PI * 2) * 0.08 * spec.neckFlexibility,
    bodyBounceY,
    bodySwayRoll,
    airborne,
    wingFlapAngle: 0,
    tailYaw:
      species === 'crocodile'
        ? Math.sin(phaseBase * Math.PI * 2 - 1.1) * 0.45
        : Math.sin(timeSec * 2.2) * 0.16 * spec.tailFlexibility,
    tailPitch: isGallop ? 0.22 : Math.sin(timeSec * 1.8) * 0.06 * spec.tailFlexibility,
  };
}

/**
 * Aligns an animal's chassis pitch & roll smoothly to uneven terrain slope
 * using front/back and left/right terrain height probes.
 */
export function solveAnimalTerrainContact(
  pos: [number, number, number],
  yaw: number,
  terrainHeightFn: (x: number, z: number) => number,
  species: AnimalSpeciesId
): { groundY: number; pitch: number; roll: number } {
  const spec = SPECIES_BIOMECHANICS[species];
  const halfL = spec.bodyLengthM * 0.45;
  const halfW = spec.bodyWidthM * 0.42;
  const sinY = Math.sin(yaw);
  const cosY = Math.cos(yaw);

  const fY = terrainHeightFn(pos[0] + sinY * halfL, pos[2] + cosY * halfL);
  const bY = terrainHeightFn(pos[0] - sinY * halfL, pos[2] - cosY * halfL);
  const lY = terrainHeightFn(pos[0] - cosY * halfW, pos[2] + sinY * halfW);
  const rY = terrainHeightFn(pos[0] + cosY * halfW, pos[2] - sinY * halfW);

  const groundY = (fY + bY + lY + rY) * 0.25;
  const pitch = Math.max(-0.48, Math.min(0.48, -Math.atan2(fY - bY, halfL * 2)));
  const roll = Math.max(-0.38, Math.min(0.38, Math.atan2(lY - rY, halfW * 2)));
  return { groundY, pitch, roll };
}

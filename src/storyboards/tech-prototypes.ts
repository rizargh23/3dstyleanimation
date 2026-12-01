import { createSpecCardCutaway, createTechScene } from '../schema/builders';
import type { EpisodeStoryboard3D } from '../schema/storyboard';

/**
 * PROTOTYPE A — Aviation & Stealth Showcase (`prototype-aviation-tech`, 16s, 9:16 1080x1920, 30fps)
 * Validates:
 * 1. `high-altitude-sky` + `FlightPathController` formation flying (F-22 Raptor + B-2 Spirit)
 *    with `wingman-cam`, pulsing `afterburner`, and `contrails`.
 * 2. `blueprint-ortho-transition` -> `studio-blueprint`: `stealth-deflect` radar pulses off
 *    B-2 Spirit's W-sawtooth flying-wing + dual rotary `bombBay` + `splitDragRudders` + `Callout3D`.
 * 3. Active `canards` on Chengdu J-20 & blended wing-body LEVCON on Sukhoi Su-57 + `Callout3D`.
 * 4. Technical `spec-card` 2D Cutaway (2s).
 * 5. Precision `ScaleComparisonRig` (Airbus A380 79.8m vs Boeing 777 64.8m vs B-2 52.4m vs F-22 13.6m).
 */
export const PROTOTYPE_AVIATION_TECH_916: EpisodeStoryboard3D = {
  episodeId: 'prototype-aviation-tech',
  title: 'Prototype A — Aviation & Stealth Tech Showcase',
  seriesTitle: '3D STYLE ANIMATION',
  tagline: 'Hard-Surface & Technology History Engine v3.2',
  watermarkLabel: 'TECH HISTORY',
  reconstructionNote: 'Cel-Shaded Technical Diorama',
  pillar: 'technology-history',
  format: 'standalone',
  theme: 'studio-blueprint',
  shadowQuality: 'standard',
  fps: 30,
  width: 1080,
  height: 1920,
  closingVariant: 'standalone',
  closingHeadline: 'AVIATION & STEALTH TECH',
  closingSubline: '7 Parametric Aircraft • Radar Deflection • Precision Scale Comparison',
  characters: {},
  scenes: [
    // Scene 1 (0–4s): High-Altitude Formation Flight (B-2 Spirit + F-22 Raptor)
    createTechScene({
      sceneId: 'AV-01-FORMATION',
      durationSeconds: 4.0,
      narration: 'B-2 Spirit dan F-22 Raptor melintas di atas awan dengan formasi wingman-cam.',
      theme: 'high-altitude-sky',
      isHook0to3s: true,
      subtitleBadge: 'HIGH-ALTITUDE • WINGMAN-CAM',
      subtitleChunks: [
        { text: 'FORMASI STEALTH DI', highlightWord: 'STEALTH', startSec: 0, endSec: 2.0 },
        { text: 'KETINGGIAN 50.000 KAKI', highlightWord: '50.000', startSec: 2.0, endSec: 4.0 },
      ],
      transitionToNext: 'cross-dissolve',
      camera: {
        shotType: 'wingman-cam',
        followEntityId: 'b2-lead',
        chaseOffset: [6.4, 3.8, -5.8],
        startPosition: [6, 4, 6],
        endPosition: [6, 4, 6],
        startLookAt: [0, 0, 0],
        endLookAt: [0, 0, 0],
        fov: 46,
        autoAspectCompensate: true,
        aeroShake: 0.025,
      },
      stage: {
        terrain: {
          kind: 'high-altitude-sky',
          techOptions: { moodVariant: 'day', motionSpeed: 9.0 },
        },
      },
      techEntities: [
        {
          entityId: 'b2-lead',
          preset: 'b2',
          scale: 0.85,
          flightPath: {
            waypoints: [
              [-2.0, 1.8, 8.5],
              [0.3, 2.0, 0.5],
              [2.4, 2.2, -7.5],
            ],
            bankMultiplier: 0.65,
          },
          articulations: { splitDragRudders: [0.15, 0.45] },
        },
        {
          entityId: 'f22-wingman',
          preset: 'f22',
          scale: 0.85,
          flightPath: {
            waypoints: [
              [-2.0, 1.8, 8.5],
              [0.3, 2.0, 0.5],
              [2.4, 2.2, -7.5],
            ],
            formationOffset: [-2.15, -0.35, -2.2],
            bankMultiplier: 0.75,
          },
        },
      ],
      techVfx: [
        { id: 'vfx-f22-ab', kind: 'afterburner', targetEntityId: 'f22-wingman', position: [0, 0, 2.25] },
        { id: 'vfx-f22-ct', kind: 'contrails', targetEntityId: 'f22-wingman', position: [0, 0, 1.1] },
        { id: 'vfx-b2-ct', kind: 'contrails', targetEntityId: 'b2-lead', position: [0, 0, 1.0] },
      ],
    }),

    // Scene 2 (4–8.5s): Blueprint Ortho Transition — B-2 Stealth Radar Deflection, Bomb Bay & Split Drag Rudders
    createTechScene({
      sceneId: 'AV-02-B2-STEALTH',
      durationSeconds: 4.5,
      narration: 'Desain sayap terbang sawtooth B-2 memantulkan gelombang radar menjauh tanpa ekor vertikal.',
      theme: 'studio-blueprint',
      subtitleBadge: 'B-2 SPIRIT • STEALTH DEFLECTION',
      subtitleChunks: [
        { text: 'SAWTOOTH MEMANTULKAN RADAR', highlightWord: 'RADAR', startSec: 0, endSec: 2.3 },
        { text: 'SPLIT RUDDER & BOMB BAY', highlightWord: 'SPLIT', startSec: 2.3, endSec: 4.5 },
      ],
      transitionToNext: 'whip-pan',
      camera: {
        shotType: 'blueprint-ortho-transition',
        orthoProfile: 'top-down',
        startPosition: [5.6, 4.8, 6.2],
        endPosition: [0, 18, 0.2],
        startLookAt: [0, 0.5, 0],
        endLookAt: [0, 0.5, 0],
        fov: 44,
        distanceMultiplier: 1.32,
        autoAspectCompensate: true,
        easing: 'ease-in-out',
      },
      stage: {
        terrain: { kind: 'studio-blueprint' },
      },
      techEntities: [
        {
          entityId: 'b2-stealth-hero',
          preset: 'b2',
          position: [0, 0.9, 0],
          rotation: [0.06, 0.18, 0],
          scale: 1.0,
          thermalOverlay: false,
          articulations: {
            splitDragRudders: [0.1, 1.0],
            bombBay: [0.0, 0.95],
          },
        },
      ],
      techVfx: [
        {
          id: 'vfx-radar-b2',
          kind: 'stealth-deflect',
          targetEntityId: 'b2-stealth-hero',
          stealthMode: 'stealth',
          scale: 1.1,
        },
      ],
      callouts3D: [
        {
          id: 'c-b2-rudder',
          anchorEntityId: 'b2-stealth-hero',
          target: [2.65, 0.05, 0.9],
          label: 'Split Drag Rudders',
          sublabel: 'Kontrol yaw tanpa ekor vertikal',
          side: 'right',
          slotIndex: 0,
          startSec: 0.3,
        },
        {
          id: 'c-b2-sawtooth',
          anchorEntityId: 'b2-stealth-hero',
          target: [-1.1, 0.05, 1.05],
          label: 'Sawtooth W-Edge',
          sublabel: 'Sudut 33° pemantul gelombang radar',
          side: 'left',
          slotIndex: 1,
          accentColor: '#38E0A8',
          startSec: 0.7,
        },
        {
          id: 'c-b2-exhaust',
          anchorEntityId: 'b2-stealth-hero',
          target: [0.78, 0.22, 0.45],
          label: 'Over-Wing Exhaust',
          sublabel: 'Peredam jejak panas/IR dari bawah',
          side: 'right',
          slotIndex: 2,
          accentColor: '#F5A642',
          startSec: 1.2,
        },
      ],
    }),

    // Scene 3 (8.5–11.5s): Chengdu J-20 Canards & F-22 Internal Bay Comparison
    createTechScene({
      sceneId: 'AV-03-J20-CANARDS',
      durationSeconds: 3.0,
      narration: 'Chengdu J-20 mengandalkan canard aktif di depan sayap delta untuk kelincahan tinggi.',
      theme: 'studio-blueprint',
      subtitleBadge: 'CHENGDU J-20 • CLOSE-COUPLED CANARDS',
      subtitleChunks: [
        { text: 'CANARD AKTIF CHENGDU J-20', highlightWord: 'CANARD', startSec: 0, endSec: 3.0 },
      ],
      transitionToNext: 'cutaway-reveal',
      camera: {
        shotType: 'macro-orbit',
        macroTurns: 0.16,
        startPosition: [4.8, 3.5, 5.4],
        endPosition: [4.2, 3.6, 5.6],
        startLookAt: [0, 0.9, 0.15],
        endLookAt: [0, 0.9, 0.15],
        fov: 42,
        autoAspectCompensate: true,
      },
      stage: {
        terrain: { kind: 'studio-blueprint' },
      },
      techEntities: [
        {
          entityId: 'j20-hero',
          preset: 'j20',
          position: [0, 1.05, 0],
          rotation: [0.1, 0.45, -0.08],
          scale: 1.08,
          articulations: {
            canards: [-0.22, 0.36],
            weaponsBay: [0.2, 1.0],
          },
        },
      ],
      techVfx: [
        {
          id: 'vfx-j20-ab',
          kind: 'afterburner',
          targetEntityId: 'j20-hero',
          position: [0, 0, 2.58],
          scale: 0.85,
        },
      ],
      callouts3D: [
        {
          id: 'c-j20-canards',
          anchorEntityId: 'j20-hero',
          target: [0.75, 0.08, -0.88],
          label: 'All-Moving Canards',
          sublabel: 'Kendali pitch & vortex lift agresif',
          side: 'right',
          slotIndex: 0,
          startSec: 0.25,
        },
        {
          id: 'c-j20-strakes',
          anchorEntityId: 'j20-hero',
          target: [-0.36, -0.25, 1.85],
          label: 'Ventral Strakes',
          sublabel: 'Stabilitas arah kecepatan supersonik',
          side: 'left',
          slotIndex: 1,
          accentColor: '#F5A642',
          startSec: 0.6,
        },
      ],
    }),

    // Scene 4 (11.5–13.5s): 2D Spec Card Cutaway (2s)
    createSpecCardCutaway({
      sceneId: 'AV-04-SPECCARD',
      durationSeconds: 2.0,
      narration: 'Perbandingan bentang sayap dan kecepatan dari pesawat tempur siluman hingga superjumbo.',
      eraLabel: 'AEROSPACE DATA SHEET • COMPARISON',
      title: 'Stealth vs Widebody Scale',
      subtitle: 'Bentang Sayap (Wingspan) & Kecepatan Maksimum',
      theme: 'studio-blueprint',
      subtitleBadge: 'SPEC COMPARISON CARD',
      subtitleChunks: [
        { text: 'PERBANDINGAN SKALA & KECEPATAN', highlightWord: 'SKALA', startSec: 0, endSec: 2.0 },
      ],
      specCards: [
        {
          name: 'Airbus A380',
          tag: '2007 • DOUBLE-DECK',
          metrics: [
            { label: 'Wingspan', value: '79.75 m', barRatio: 1.0 },
            { label: 'Max Speed', value: 'Mach 0.89', barRatio: 0.4 },
          ],
        },
        {
          name: 'Northrop B-2 Spirit',
          tag: '1997 • FLYING WING',
          highlight: true,
          metrics: [
            { label: 'Wingspan', value: '52.40 m', barRatio: 0.66 },
            { label: 'RCS Concept', value: 'All-Aspect Stealth', barRatio: 0.96 },
          ],
        },
        {
          name: 'F-22 Raptor',
          tag: '2005 • 5TH GEN',
          metrics: [
            { label: 'Wingspan', value: '13.56 m', barRatio: 0.18 },
            { label: 'Max Speed', value: 'Mach 2.25', barRatio: 1.0 },
          ],
        },
      ],
      footnote: 'Sumber spesifikasi publik: USAF Fact Sheet, Boeing & Airbus Commercial Technical Data.',
      transitionToNext: 'cross-dissolve',
    }),

    // Scene 5 (13.5–16s): Precision Multi-Aircraft Scale Comparison Stage
    createTechScene({
      sceneId: 'AV-05-SCALE-COMPARE',
      durationSeconds: 2.5,
      narration: 'Bentang sayap B-2 mencapai 52,4 meter—hampir menyaingi raksasa Boeing 777 dan Airbus A380.',
      theme: 'studio-blueprint',
      subtitleBadge: 'SCALE COMPARISON • METRIC GRID',
      subtitleChunks: [
        { text: 'A380 • B777 • B-2 • F-22', highlightWord: 'B-2', startSec: 0, endSec: 2.5 },
      ],
      transitionToNext: 'hard-cut',
      camera: {
        shotType: 'wide',
        startPosition: [0, 17.8, 4.4],
        endPosition: [0, 16.4, 3.4],
        startLookAt: [0, 0.2, 0.55],
        endLookAt: [0, 0.2, 0.55],
        fov: 42,
        autoAspectCompensate: true,
      },
      stage: {
        terrain: { kind: 'studio-blueprint' },
      },
      scaleComparison: {
        title: 'Wingspan Scale Comparison',
        showRulers: true,
        items: [
          { entityId: 'sc-a380', preset: 'a380', label: 'Airbus A380 (79.8m)', realMeters: 79.75 },
          { entityId: 'sc-b777', preset: 'b777', label: 'Boeing 777 (64.8m)', realMeters: 64.8 },
          { entityId: 'sc-b2', preset: 'b2', label: 'B-2 Spirit (52.4m)', realMeters: 52.4 },
          { entityId: 'sc-f22', preset: 'f22', label: 'F-22 Raptor (13.6m)', realMeters: 13.56 },
        ],
      },
    }),
  ],
};

/**
 * PROTOTYPE B — Gadget, Turbofan Cutaway & Naval Ocean Showcase (`prototype-gadget-mech`, 15s, 9:16 1080x1920, 30fps)
 * Validates:
 * 1. `studio-blueprint` + `macro-orbit`: Exploded Smartphone (`explodeFactor: 0 -> 1`) with dynamic
 *    emissive screen, PCB circuit pulse, and Safe-Zone `Callout3D`.
 * 2. Real-time Cross-Section Clipping Plane (`CutawayClipGroup`) slicing a Boeing 777 High-Bypass
 *    Turbofan Engine open to expose spinning fan, axial compressor, glowing combustor & airflow streamlines.
 * 3. `open-ocean`: Guided-Missile Destroyer cruising across procedural cel-shaded waves with bow wake
 *    and Safe-Zone `Callout3D`.
 */
export const PROTOTYPE_GADGET_MECH_916: EpisodeStoryboard3D = {
  episodeId: 'prototype-gadget-mech',
  title: 'Prototype B — Gadget Exploded, Turbofan Cutaway & Naval Tech',
  seriesTitle: '3D STYLE ANIMATION',
  tagline: 'Hard-Surface & Technology History Engine v3.2',
  watermarkLabel: 'TECH ANATOMY',
  reconstructionNote: 'Cutaway & Exploded Engine',
  pillar: 'technology-history',
  format: 'standalone',
  theme: 'studio-blueprint',
  shadowQuality: 'standard',
  fps: 30,
  width: 1080,
  height: 1920,
  closingVariant: 'standalone',
  closingHeadline: 'TECH ANATOMY & MARITIME',
  closingSubline: 'Exploded View • Real-Time Cross-Section • Stylized Cel-Shaded Ocean',
  characters: {},
  scenes: [
    // Scene 1 (0–5s): Exploded View Smartphone + Macro Orbit + 3D Callouts
    createTechScene({
      sceneId: 'GM-01-SMARTPHONE',
      durationSeconds: 5.0,
      narration: 'Di balik bodi tipis smartphone, tersusun layar OLED, chip SoC, PCB, baterai, dan optik presisi.',
      theme: 'studio-blueprint',
      isHook0to3s: true,
      subtitleBadge: 'EXPLODED VIEW • MACRO-ORBIT',
      subtitleChunks: [
        { text: 'BEDAH LAPISAN SMARTPHONE', highlightWord: 'LAPISAN', startSec: 0, endSec: 2.5 },
        { text: 'CHIP SOC & SIRKUIT PCB', highlightWord: 'SOC', startSec: 2.5, endSec: 5.0 },
      ],
      transitionToNext: 'whip-pan',
      camera: {
        shotType: 'macro-orbit',
        macroTurns: 0.12,
        startPosition: [-3.3, 2.45, 4.2],
        endPosition: [-3.3, 2.05, 4.2],
        startLookAt: [0, 1.8, 0],
        endLookAt: [0, 1.8, 0],
        fov: 42,
        autoAspectCompensate: true,
      },
      stage: {
        terrain: { kind: 'studio-blueprint' },
      },
      techEntities: [
        {
          entityId: 'phone-hero',
          preset: 'smartphone',
          position: [0, 1.9, 0],
          rotation: [0.06, 0.52, 0.03],
          scale: 0.88,
          circuitPulse: true,
          livery: { screenMode: 'modern-os', accent: '#48C8FF' },
          articulations: { explodeFactor: [0.08, 1.0] },
        },
      ],
      callouts3D: [
        {
          id: 'c-oled',
          anchorEntityId: 'phone-hero',
          target: [0, 0.6, 1.18],
          label: 'OLED Display Layer',
          sublabel: 'Layar aktif + sensor sentuh kapasitif',
          side: 'left',
          slotIndex: 0,
          startSec: 0.6,
        },
        {
          id: 'c-soc',
          anchorEntityId: 'phone-hero',
          target: [0.45, 0.3, -0.35],
          label: 'SoC Processor & PCB',
          sublabel: 'Miliaran transistor & sinyal sirkuit',
          side: 'right',
          slotIndex: 1,
          accentColor: '#38E0A8',
          startSec: 1.2,
        },
        {
          id: 'c-cam',
          anchorEntityId: 'phone-hero',
          target: [-0.32, 0.85, -1.25],
          label: 'Triple-Lens Module',
          sublabel: 'Susunan optik & stabilisasi OIS',
          side: 'left',
          slotIndex: 2,
          accentColor: '#F5A642',
          startSec: 1.8,
        },
      ],
    }),

    // Scene 2 (5–10s): Boeing 777 High-Bypass Turbofan Real-Time Cross-Section Cutaway + Airflow
    createTechScene({
      sceneId: 'GM-02-TURBOFAN',
      durationSeconds: 5.0,
      narration: 'Penampang mesin turbofan raksasa memperlihatkan kipas bypass, kompresor, dan ruang bakar.',
      theme: 'studio-blueprint',
      subtitleBadge: 'CROSS-SECTION CUTAWAY • AIRFLOW',
      subtitleChunks: [
        { text: 'PENAMPANG MESIN TURBOFAN', highlightWord: 'TURBOFAN', startSec: 0, endSec: 2.5 },
        { text: 'ALIRAN UDARA & RUANG BAKAR', highlightWord: 'BAKAR', startSec: 2.5, endSec: 5.0 },
      ],
      transitionToNext: 'dip-to-black',
      camera: {
        shotType: 'macro-orbit',
        macroTurns: 0.14,
        startPosition: [4.8, 2.55, 4.6],
        endPosition: [4.6, 2.25, 4.9],
        startLookAt: [0, 1.55, 0],
        endLookAt: [0, 1.55, 0],
        fov: 42,
        autoAspectCompensate: true,
      },
      stage: {
        terrain: { kind: 'studio-blueprint' },
      },
      techEntities: [
        {
          entityId: 'turbofan-hero',
          preset: 'turbofan-engine',
          position: [0, 1.65, 0],
          rotation: [0, -0.25, 0],
          scale: 0.95,
          articulations: {
            fanSpeed: 2.2,
            explodeFactor: [0.0, 0.35],
          },
          cutaway: {
            enabled: true,
            axis: 'x',
            invert: true,
            position: [1.35, 0.02],
          },
        },
      ],
      techVfx: [
        {
          id: 'vfx-turbo-air',
          kind: 'airflow',
          targetEntityId: 'turbofan-hero',
          scale: 1.0,
        },
      ],
      callouts3D: [
        {
          id: 'c-tf-fan',
          anchorEntityId: 'turbofan-hero',
          target: [0, 0.65, -1.55],
          label: 'High-Bypass Fan',
          sublabel: 'Menghasilkan ~85% daya dorong total',
          side: 'left',
          slotIndex: 0,
          startSec: 0.4,
        },
        {
          id: 'c-tf-combustor',
          anchorEntityId: 'turbofan-hero',
          target: [0, 0.45, 0.55],
          label: 'Combustion Chamber',
          sublabel: 'Pembakaran bertekanan tinggi',
          side: 'right',
          slotIndex: 1,
          accentColor: '#FF7D36',
          startSec: 1.2,
        },
      ],
    }),

    // Scene 3 (10–15s): Open Ocean Naval Destroyer with Cel-Shaded Waves & Bow Wake
    createTechScene({
      sceneId: 'GM-03-NAVAL-OCEAN',
      durationSeconds: 5.0,
      narration: 'Di laut lepas, kapal perusak modern memadukan lambung siluman, radar array, dan sel rudal VLS.',
      theme: 'open-ocean',
      subtitleBadge: 'OPEN OCEAN • MARITIME TECH',
      subtitleChunks: [
        { text: 'KAPAL PERUSAK MODERN', highlightWord: 'PERUSAK', startSec: 0, endSec: 2.5 },
        { text: 'RADAR ARRAY & SEL VLS', highlightWord: 'VLS', startSec: 2.5, endSec: 5.0 },
      ],
      transitionToNext: 'hard-cut',
      camera: {
        shotType: 'tracking',
        startPosition: [6.2, 3.8, 6.8],
        endPosition: [5.0, 3.2, 4.2],
        startLookAt: [0, 0.8, 0.6],
        endLookAt: [0, 0.8, -1.6],
        fov: 44,
        autoAspectCompensate: true,
        handheldIntensity: 0.02,
      },
      stage: {
        terrain: {
          kind: 'open-ocean',
          techOptions: { moodVariant: 'dusk', motionSpeed: 1.75 },
        },
      },
      techEntities: [
        {
          entityId: 'destroyer-hero',
          preset: 'destroyer',
          position: [0, 0, 1.4],
          endPosition: [0, 0, -2.2],
          rotation: [0, 0, 0],
          scale: 1.0,
          articulations: {
            fanSpeed: 1.35,
            turretYaw: [-0.35, 0.45],
            barrelPitch: [0.15, 0.32],
          },
        },
      ],
      callouts3D: [
        {
          id: 'c-nav-radar',
          anchorEntityId: 'destroyer-hero',
          target: [0, 2.2, -0.28],
          label: 'Rotating Search Radar',
          sublabel: 'Deteksi udara & permukaan 360°',
          side: 'right',
          slotIndex: 0,
          startSec: 0.5,
        },
        {
          id: 'c-nav-vls',
          anchorEntityId: 'destroyer-hero',
          target: [0, 0.58, -1.55],
          label: 'VLS Launch Cells',
          sublabel: 'Peluncur rudal vertikal terpadu',
          side: 'left',
          slotIndex: 1,
          accentColor: '#F5B44C',
          startSec: 1.1,
        },
      ],
    }),
  ],
};

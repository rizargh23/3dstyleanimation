import {
  createEndCardScene,
  createEpisodeStoryboard,
  createInsertPovCamera,
  createOtsCamera,
  createScene,
} from '../schema/builders';
import type { EpisodeStoryboard3D } from '../schema/storyboard';

/**
 * Canonical New-Episode Starter Template (v3.4 — Locked BTD Brand & Subtitle Option 1 Defaults).
 *
 * Automatically inherits all global engine v3.4 defaults without manual setup:
 * - Official Brand Visual System (`design/BeforeTheDawn-Brand-Identity.figcraft`): Fajr Sky Palette
 * - Default Subtitle Format: Option 1 Clean No-Box Stroke & Soft Shadow (`cinematic-stroke`) + `badgeAccentColor`
 * - Typography: Poppins (Display / Subtitles) + Inter (Body / Citations) via automatic `BrandFontsLoader`
 * - Compact Corner UI Tag: `"BTD"` (never `"BeforeTheDawn"`)
 * - Balanced Soft-Oval Head & Expressive Face Preset (`HEAD_FACE_PRESET` v3.3: `0.44 x 0.52 x 0.43`)
 * - v3.4 Storytelling Toolkit: `InteriorRoomKit`, `DiegeticDocumentProp`, `expressionCues`, `speakingWindows`,
 *   `sitWrite`/`readDocument`, `createOtsCamera()`, `createInsertPovCamera()`, & frozen blurred `EndCard`
 */
export const BTD_EPISODE_TEMPLATE_916: EpisodeStoryboard3D = createEpisodeStoryboard({
  episodeId: 'EP-TEMPLATE-916',
  title: 'Judul Episode Dokumenter Sejarah (v3.4)',
  reconstructionNote: 'Rekonstruksi Visual 3D',
  pillar: 'world-history',
  format: 'standalone',
  closingVariant: 'standalone',
  closingHeadline: 'JUDUL PENUTUP · TAHUN',
  closingSubline: 'Menurut kalian, apa titik paling menentukan dari kisah ini? Tulis di komentar.',
  characters: {
    'CHR-01': {
      characterId: 'CHR-01',
      name: 'Sejarawan / Penulis Naskah',
      badgeLabel: 'PENULIS ARSIP',
      periodAndAge: 'Era & Lokasi Historis',
      historicalRole: 'Peran historis berbasis sumber kredibel',
      headMode: 'facial',
      visualReferences: ['Cantumkan referensi visual historis / arsip kredibel'],
      facialSpec: {
        eyebrowColor: '#241B16',
        eyeColor: '#1E1714',
        mustache: 'none',
        beard: 'trimmed',
        beardColor: '#2B221B',
        glasses: 'round-wire',
        expression: 'focused',
        eyeSaccadeEnabled: true,
        blinkEnabled: true,
      },
      headgear: 'hair-parted-classic',
      headgearColor: '#2B221B',
      skinTone: 'medium-tan',
      skinColor: '#C29166',
      tunicColor: '#2E4369',
      sashColor: '#E8A86B',
      trouserColor: '#1B2740',
      bootColor: '#1A2338',
      consistencyNotes: 'Menggunakan preset proporsi kepala-wajah global BTD v3.3 (balanced soft-oval).',
    },
    'CHR-02': {
      characterId: 'CHR-02',
      name: 'Utusan / Pengamat Sejarah',
      badgeLabel: 'UTUSAN',
      periodAndAge: 'Era & Lokasi Historis',
      historicalRole: 'Pendamping dialog bersumber primer',
      headMode: 'facial',
      visualReferences: ['Cantumkan referensi visual historis / arsip kredibel'],
      facialSpec: {
        eyebrowColor: '#241B16',
        eyeColor: '#1E1714',
        mustache: 'none',
        beard: 'none',
        expression: 'serious',
        eyeSaccadeEnabled: true,
        blinkEnabled: true,
      },
      headgear: 'scholar-cap',
      headgearColor: '#5C3A28',
      skinTone: 'light-olive',
      skinColor: '#D6AE88',
      tunicColor: '#7A3E2D',
      sashColor: '#C99B4A',
      trouserColor: '#29221E',
      bootColor: '#241B16',
      consistencyNotes: 'Menggunakan preset proporsi kepala-wajah global BTD v3.3.',
    },
  },
  scenes: [
    createScene({
      sceneId: 'SC-01-HOOK',
      durationSeconds: 3.5,
      theme: 'warm-study-afternoon',
      narration: 'Satu surat pendek di meja studi ini mengubah arah diplomasi sejarah.',
      isHook0to3s: true,
      subtitleBadge: 'RUANG ARSIP · SORE',
      subtitleChunks: [
        {
          text: 'SATU SURAT PENDEK',
          startSec: 0,
          endSec: 1.6,
          badge: 'NARATOR',
        },
        {
          text: 'MENGUBAH ARAH SEJARAH',
          startSec: 1.6,
          endSec: 3.5,
          badge: 'PENULIS ARSIP',
          speakerCharacterId: 'CHR-01',
        },
      ],
      camera: {
        shotType: 'medium',
        shotScale: 'medium',
        startPosition: [-0.45, 1.88, 2.78],
        endPosition: [-0.25, 1.8, 2.42],
        startLookAt: [0.32, 1.18, -1.15],
        endLookAt: [0.32, 1.18, -1.15],
        fov: 43,
        handheldIntensity: 0.04,
        occlusionGuard: true,
      },
      stage: {
        terrain: { kind: 'none' },
        setDressing: {
          interiorRoom: {
            timeOfDay: 'afternoon',
            windowSide: 'left',
            withWindow: true,
            withWindowLightShaft: true,
            withDesk: true,
            deskPosition: [-0.15, 0, -0.8],
            withBookshelf: true,
          },
        },
        props: [
          {
            kind: 'diegetic-document',
            position: [-0.18, 0.825, -0.58],
            rotation: [-Math.PI / 2, 0, 0.08],
            scale: 0.78,
            variant: 'manuscript',
            title: 'CATATAN PRIMER',
            lines: ['Keputusan kunci dicatat', 'sebelum fajar menyingsing.'],
            footnote: 'Arsip Sejarah · BTD v3.4',
            revealStartSec: 0.25,
            revealEndSec: 2.3,
            showSeal: true,
          },
        ],
        particles: { mode: 'dust', count: 32, seed: 3401 },
      },
      placements: [
        {
          characterId: 'CHR-01',
          startPosition: [-0.15, 0.14, -1.52],
          rotationY: 0.12,
          action: 'sitWrite',
          expressionCues: [
            { atSec: 0.0, expression: 'focused' },
            { atSec: 1.5, expression: 'concerned', transitionSec: 0.35, browAsymmetry: 0.45 },
          ],
        },
        {
          characterId: 'CHR-02',
          startPosition: [1.12, 0, -1.48],
          rotationY: -0.34,
          action: 'readDocument',
          rightProp: 'scroll',
          lookAtTarget: [-0.15, 1.05, -0.58],
        },
      ],
      transitionToNext: 'hard-cut',
    }),
    createScene({
      sceneId: 'SC-02-OTS',
      durationSeconds: 3.0,
      theme: 'warm-study-afternoon',
      narration: 'Utusan itu menatap naskah sambil menanyakan konsekuensi keputusannya.',
      subtitleChunks: [
        {
          text: 'APAKAH KEPUTUSAN INI',
          highlightWord: 'KEPUTUSAN',
          startSec: 0,
          endSec: 1.5,
          badge: 'UTUSAN',
          badgeAccentColor: '#9BB0CE',
          speakerCharacterId: 'CHR-02',
        },
        {
          text: 'SUDAH DIPERHITUNGKAN?',
          highlightWord: 'DIPERHITUNGKAN',
          startSec: 1.5,
          endSec: 3.0,
          badge: 'UTUSAN',
          badgeAccentColor: '#9BB0CE',
          speakerCharacterId: 'CHR-02',
        },
      ],
      camera: createOtsCamera([1.32, 0, -0.92], [0, 0.14, -1.52], {
        side: 'right',
        pushIn: 0.28,
      }),
      stage: {
        terrain: { kind: 'none' },
        setDressing: {
          interiorRoom: {
            timeOfDay: 'afternoon',
            windowSide: 'left',
            withWindow: true,
            withWindowLightShaft: true,
            withDesk: true,
            deskPosition: [0, 0, -0.8],
            withBookshelf: true,
          },
        },
      },
      placements: [
        {
          characterId: 'CHR-01',
          startPosition: [0, 0.14, -1.52],
          rotationY: 0.72,
          action: 'sitIdle',
          lookAtTarget: [1.32, 1.52, -0.92],
        },
        {
          characterId: 'CHR-02',
          startPosition: [1.32, 0, -0.92],
          rotationY: -1.15,
          action: 'twoWayTalk',
          expressionCues: [
            { atSec: 0.0, expression: 'serious', browAsymmetry: 0.65 },
            { atSec: 1.6, expression: 'determined', transitionSec: 0.3 },
          ],
        },
      ],
      transitionToNext: 'hard-cut',
    }),
    createScene({
      sceneId: 'SC-03-INSERT-DOC',
      durationSeconds: 2.5,
      theme: 'warm-study-afternoon',
      narration: 'Tinta di atas kertas menjadi bukti utama yang bertahan lintas abad.',
      subtitleChunks: [
        {
          text: 'BUKTI SUMBER PRIMER',
          highlightWord: 'PRIMER',
          startSec: 0,
          endSec: 2.5,
          badge: 'SUMBER ARSIP',
          badgeAccentColor: '#E8A86B',
        },
      ],
      camera: createInsertPovCamera([-0.08, 0.825, -0.68], {
        angle: 'top-down',
        distance: 1.25,
        pushIn: 0.16,
      }),
      stage: {
        terrain: { kind: 'none' },
        setDressing: {
          interiorRoom: {
            timeOfDay: 'afternoon',
            withDesk: true,
            deskPosition: [0, 0, -0.8],
            withWindow: false,
            withBookshelf: false,
          },
        },
        props: [
          {
            kind: 'diegetic-document',
            position: [-0.08, 0.825, -0.68],
            rotation: [-Math.PI / 2, 0, 0.04],
            scale: 0.92,
            variant: 'treaty',
            title: 'PERJANJIAN SEJARAH',
            lines: ['Berdasarkan catatan primer,', 'keputusan ini mengakhiri krisis.'],
            footnote: 'Before the Dawn · Sumber Primer',
            revealStartSec: 0.1,
            revealEndSec: 2.1,
            showSeal: true,
          },
        ],
      },
      placements: [],
      transitionToNext: 'end-card',
    }),
    createEndCardScene({
      sceneId: 'SC-04-ENDCARD',
      durationSeconds: 5.5,
      narration: 'Penutup minimalis BTD di atas frame terakhir yang diblur halus.',
      holdLastSceneBackdrop: true,
    }),
  ],
});

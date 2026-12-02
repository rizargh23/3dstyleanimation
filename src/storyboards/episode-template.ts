import {
  createCutawayScene,
  createEndCardScene,
  createEpisodeStoryboard,
  createScene,
} from '../schema/builders';
import type { EpisodeStoryboard3D } from '../schema/storyboard';

/**
 * Canonical New-Episode Starter Template (v3.3 — Locked BTD Brand Defaults).
 *
 * Automatically inherits all global engine defaults without manual override:
 * - Official Brand Visual System (`design/BeforeTheDawn-Brand-Identity.figcraft`): Fajr Sky Palette
 * - Default Theme: `fajr-dawn` (overridable per episode/scene across all 11 calibrated themes)
 * - Typography: Poppins (Display / Subtitles) + Inter (Body / Citations) via automatic `BrandFontsLoader`
 * - Compact Corner UI Tag: `"BTD"` (never `"BeforeTheDawn"`)
 * - Balanced Soft-Oval Head & Expressive Face Preset (`HEAD_FACE_PRESET` v3.3: `0.44 x 0.52 x 0.43`)
 * - Vertical 9:16 Safe Zone (`1080x1920`, `30 fps`, subtitle Y=1240..1420px, corner bug X=48, Y=240)
 */
export const BTD_EPISODE_TEMPLATE_916: EpisodeStoryboard3D = createEpisodeStoryboard({
  episodeId: 'EP-TEMPLATE-916',
  title: 'Judul Episode Dokumenter Sejarah',
  reconstructionNote: 'Rekonstruksi Visual 3D',
  pillar: 'world-history',
  format: 'standalone',
  closingVariant: 'standalone',
  closingHeadline: 'JUDUL PENUTUP · TAHUN',
  closingSubline: 'Menurut kalian, apa titik paling menentukan dari kisah ini? Tulis di komentar.',
  characters: {
    'CHR-01': {
      characterId: 'CHR-01',
      name: 'Tokoh Sejarah Utama',
      badgeLabel: 'TOKOH UTAMA',
      periodAndAge: 'Era & Lokasi Historis',
      historicalRole: 'Peran historis berbasis sumber kredibel',
      headMode: 'facial',
      visualReferences: ['Cantumkan referensi visual historis / arsip kredibel'],
      facialSpec: {
        eyebrowColor: '#241B16',
        eyeColor: '#1E1714',
        mustache: 'none',
        beard: 'none',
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
  },
  scenes: [
    createScene({
      sceneId: 'SC-01-HOOK',
      durationSeconds: 3.0,
      narration: 'Hook pembuka 0-3 detik langsung masuk ke aksi sejarah.',
      isHook0to3s: true,
      subtitleBadge: 'LOKASI · TAHUN',
      subtitleChunks: [
        { text: 'KISAH DI BALIK', highlightWord: 'KISAH', startSec: 0, endSec: 1.5 },
        { text: 'PERISTIWA SEJARAH', highlightWord: 'SEJARAH', startSec: 1.5, endSec: 3.0 },
      ],
      camera: {
        shotType: 'medium',
        shotScale: 'medium',
        startPosition: [0, 1.68, 4.1],
        endPosition: [0.35, 1.66, 3.65],
        startLookAt: [0, 1.32, 0],
        endLookAt: [0, 1.32, 0],
      },
      stage: {
        terrain: { kind: 'clean-studio' },
        particles: { mode: 'dust', count: 44, seed: 3301 },
      },
      placements: [
        {
          characterId: 'CHR-01',
          startPosition: [0, 0, 0],
          rotationY: 0.14,
          action: 'twoWayTalk',
          speakingOverride: true,
        },
      ],
      transitionToNext: 'cutaway-reveal',
    }),
    createCutawayScene({
      sceneId: 'SC-02-CUTAWAY',
      durationSeconds: 2.5,
      narration: 'Sisipan cutaway 2D singkat (1-3 detik) untuk kronologi atau peta.',
      subtitleBadge: 'ARSIP · KRONOLOGI',
      subtitleChunks: [
        { text: 'JEJAK FAKTA PRIMER', highlightWord: 'PRIMER', startSec: 0, endSec: 2.5 },
      ],
      cutaway2D: {
        type: 'timeline',
        revealStyle: 'panel-slide',
        eraLabel: 'KRONOLOGI SEJARAH',
        title: 'Titik Balik Peristiwa',
        subtitle: 'Ringkasan 2-3 poin fakta primer (anti-PowerPoint)',
        timelineEvents: [
          { year: 'TAHAP 01', title: 'Latar Peristiwa', detail: 'Konteks awal berdasarkan sumber primer.' },
          { year: 'TAHAP 02', title: 'Titik Penentu', detail: 'Keputusan kunci yang mengubah sejarah.', highlight: true },
        ],
        footnote: 'Sumber Primer: Cantumkan referensi resmi di sini.',
      },
      transitionToNext: 'end-card',
    }),
    createEndCardScene({
      sceneId: 'SC-03-ENDCARD',
      durationSeconds: 6.0,
      narration: 'Penutup minimalis BTD (5-8 detik).',
      camera: {
        startPosition: [0, 2.0, 5.2],
        endPosition: [0.4, 2.05, 5.5],
        startLookAt: [0, 1.25, 0],
        endLookAt: [0, 1.25, 0],
      },
      stage: {
        terrain: { kind: 'clean-studio' },
      },
    }),
  ],
});

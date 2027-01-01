import type React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { useOptionalProjectConfig } from '../Engine3D/Core/config/ProjectContext';
import {
  BTD_COLORS,
  BTD_SUBTITLE_DEFAULTS,
} from '../engine/core/brandTokens';
import type { SubtitleChunkSpec } from '../schema/storyboard';
import type { SubtitleStyleId, ThemePaletteSpec } from '../schema/theme';
import { useBrandFonts } from './layout/BrandFonts';
import { useSafeArea } from './layout/SafeArea';

export type SubtitleChunk = SubtitleChunkSpec;

/**
 * Pure deterministic helper computing the active word index (0..wordCount-1) inside a subtitle chunk.
 */
export function computeActiveWordIndex(
  wordCount: number,
  startSec: number,
  endSec: number,
  sceneTimeSec: number
): number {
  if (wordCount <= 1) return 0;
  const span = Math.max(0.05, endSec - startSec);
  const progress = Math.max(0, Math.min(0.9999, (sceneTimeSec - startSec) / span));
  return Math.min(wordCount - 1, Math.floor(progress * wordCount));
}

function isMatchingHighlightWord(word: string, highlightWord?: string): boolean {
  if (!highlightWord) return false;
  return (
    word.toLowerCase().replace(/[^a-z0-9]/g, '') ===
    highlightWord.toLowerCase().replace(/[^a-z0-9]/g, '')
  );
}

/**
 * Aspect-Ratio Agnostic Editorial Dynamic Subtitles (v3.4 — Option 1 Uniform Single-Color Clean No-Box Stroke Default).
 * - Default (`cinematic-stroke`): Zero heavy pill box; ALL subtitle text rendered in ONE uniform color (`#F4F6FA`)
 *   with crisp `#0E1525` dark stroke + soft deep shadow (no per-word color switching), deterministic active-word cadence,
 *   and compact BTD speaker badge.
 * - Optional selectable styles: `'cinematic-stroke' | 'subdued-karaoke' | 'editorial-serif' | 'inline-marker' | 'clean-pill'`.
 * - Locked to 9:16 Safe Zone (`Y = 1240..1420px`) + automatic clean fade-out 0.28s before EndCard.
 */
export const Subtitles: React.FC<{
  chunks: SubtitleChunk[];
  defaultBadge?: string;
  sceneTimeSec: number;
  theme?: ThemePaletteSpec;
  /** Subtitle visual style preset (defaults to 'cinematic-stroke' — Option 1) */
  style?: SubtitleStyleId;
  /** Remaining frames until an upcoming EndCard (triggers smooth fade-out in final 0.28s) */
  fadeOutRemainingFrames?: number;
}> = ({
  chunks,
  defaultBadge,
  sceneTimeSec,
  theme,
  style = BTD_SUBTITLE_DEFAULTS.defaultStyle,
  fadeOutRemainingFrames,
}) => {
  useBrandFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const safe = useSafeArea();
  const projectConfig = useOptionalProjectConfig();
  const overlayTokens = projectConfig?.overlayTokens;

  const active = chunks.find((c) => sceneTimeSec >= c.startSec && sceneTimeSec < c.endSec);
  if (!active) return null;

  const chunkStartFrame = Math.floor(active.startSec * fps);
  const pop = spring({
    frame: Math.max(0, frame - chunkStartFrame),
    fps,
    config: { damping: 18, stiffness: 240 },
  });

  // Smooth fade-out before EndCard so subtitles never clash with closing card
  let endFade = 1;
  if (fadeOutRemainingFrames !== undefined) {
    const fadeWindow = Math.max(3, Math.round(0.28 * fps));
    endFade = interpolate(fadeOutRemainingFrames, [0, fadeWindow], [0, 1], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
  }
  if (endFade <= 0.01) return null;

  const badge = active.badge ?? defaultBadge;
  const words = active.text.trim().split(/\s+/).filter(Boolean);
  const activeWordIdx = computeActiveWordIndex(
    words.length,
    active.startSec,
    active.endSec,
    sceneTimeSec
  );

  const s = safe.scale;
  const highlightColor =
    theme?.subtitleHighlightColor ??
    theme?.accentColor ??
    overlayTokens?.accentColor ??
    BTD_SUBTITLE_DEFAULTS.highlightColor;
  const badgeAccent = active.badgeAccentColor ?? highlightColor;
  const textColor =
    theme?.subtitleTextColor ?? overlayTokens?.textColor ?? BTD_SUBTITLE_DEFAULTS.textColor;
  const backdropColor =
    theme?.subtitleBackdropColor ??
    overlayTokens?.backdropColor ??
    BTD_SUBTITLE_DEFAULTS.backdropColor;
  const strokeColor = overlayTokens?.strokeColor ?? BTD_SUBTITLE_DEFAULTS.strokeColor;
  const badgeFontFamily = overlayTokens?.displayFont ?? BTD_SUBTITLE_DEFAULTS.badgeFontFamily;
  const badgeTextColor = overlayTokens?.badgeTextColor ?? BTD_COLORS.deepFajrIndigo;

  const scrimOpacity =
    style === 'subdued-karaoke' || style === 'editorial-serif' ? 0.78 : 0.56;

  const renderBadge = () => {
    if (!badge) return null;

    if (style === 'cinematic-stroke') {
      return (
        <div
          style={{
            marginBottom: Math.round(10 * s),
            padding: `${Math.round(5 * s)}px ${Math.round(15 * s)}px`,
            backgroundColor: badgeAccent,
            borderRadius: Math.round(BTD_SUBTITLE_DEFAULTS.badgeRadiusPx * s),
            fontFamily: badgeFontFamily,
            fontSize: Math.round(20 * s),
            fontWeight: 800,
            letterSpacing: '0.14em',
            textTransform: 'uppercase',
            color: badgeTextColor,
            boxShadow: '0 6px 18px rgba(8, 12, 22, 0.52)',
          }}
        >
          {badge}
        </div>
      );
    }

    if (style === 'editorial-serif') {
      return (
        <div
          style={{
            marginBottom: Math.round(12 * s),
            display: 'inline-flex',
            alignItems: 'center',
            gap: Math.round(12 * s),
            fontFamily: BTD_SUBTITLE_DEFAULTS.badgeFontFamily,
            fontSize: Math.round(19 * s),
            fontWeight: 700,
            letterSpacing: '0.2em',
            textTransform: 'uppercase',
            color: BTD_COLORS.softIceText,
            textShadow: '0 2px 10px rgba(8, 12, 22, 0.85)',
          }}
        >
          <span
            style={{
              width: Math.round(26 * s),
              height: Math.max(2, Math.round(2.5 * s)),
              backgroundColor: badgeAccent,
              borderRadius: 999,
            }}
          />
          <span>{badge}</span>
          <span
            style={{
              width: Math.round(26 * s),
              height: Math.max(2, Math.round(2.5 * s)),
              backgroundColor: badgeAccent,
              borderRadius: 999,
            }}
          />
        </div>
      );
    }

    if (style === 'subdued-karaoke') {
      return (
        <div
          style={{
            marginBottom: Math.round(10 * s),
            display: 'inline-flex',
            alignItems: 'center',
            gap: Math.round(8 * s),
            fontFamily: BTD_SUBTITLE_DEFAULTS.badgeFontFamily,
            fontSize: Math.round(20 * s),
            fontWeight: 700,
            letterSpacing: '0.16em',
            textTransform: 'uppercase',
            color: badgeAccent,
            textShadow: '0 2px 10px rgba(8, 12, 22, 0.88)',
          }}
        >
          <span
            style={{
              width: Math.round(8 * s),
              height: Math.round(8 * s),
              borderRadius: 999,
              backgroundColor: badgeAccent,
            }}
          />
          <span>{badge}</span>
        </div>
      );
    }

    // clean-pill / inline-marker badge
    return (
      <div
        style={{
          marginBottom: Math.round(12 * s),
          padding: `${Math.round(6 * s)}px ${Math.round(16 * s)}px`,
          backgroundColor: 'rgba(27, 39, 64, 0.9)',
          border: `1.5px solid ${badgeAccent}`,
          borderRadius: Math.round(10 * s),
          display: 'inline-flex',
          alignItems: 'center',
          gap: Math.round(9 * s),
          fontFamily: BTD_SUBTITLE_DEFAULTS.badgeFontFamily,
          fontSize: safe.badgeFontSize,
          fontWeight: 700,
          letterSpacing: '0.13em',
          textTransform: 'uppercase',
          color: BTD_COLORS.cloudWhite,
          boxShadow: '0 8px 20px rgba(7, 11, 20, 0.48)',
        }}
      >
        <span
          style={{
            width: Math.round(8 * s),
            height: Math.round(8 * s),
            borderRadius: 999,
            backgroundColor: badgeAccent,
            flexShrink: 0,
          }}
        />
        <span>{badge}</span>
      </div>
    );
  };

  const renderCaptionBody = () => {
    // OPTION 1 (v3.4 DEFAULT): Uniform Single-Color Clean No-Box Stroke & Soft Shadow
    if (style === 'cinematic-stroke') {
      const strokePx = Math.max(2, Math.round(BTD_SUBTITLE_DEFAULTS.strokeWidthPx * s * 10) / 10);
      return (
        <div
          style={{
            maxWidth: '100%',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            alignItems: 'baseline',
            columnGap: Math.round(18 * s),
            rowGap: Math.round(6 * s),
            textAlign: 'center',
            fontFamily: BTD_SUBTITLE_DEFAULTS.fontFamily,
            fontSize: Math.round(safe.subtitleFontSize * 1.06),
            fontWeight: 800,
            lineHeight: 1.16,
            letterSpacing: '0.02em',
            textTransform: 'uppercase',
            color: textColor,
            WebkitTextStroke: `${strokePx}px ${strokeColor}`,
            paintOrder: 'stroke fill',
            textShadow: `0 ${Math.round(4 * s)}px 0 ${strokeColor}, 0 ${Math.round(10 * s)}px ${Math.round(26 * s)}px rgba(10, 14, 24, 0.86), 0 0 ${Math.round(32 * s)}px rgba(10, 14, 24, 0.48)`,
          }}
        >
          {words.map((w, idx) => {
            const isCurrent = idx === activeWordIdx;
            return (
              <span
                key={`${w}-${idx}`}
                style={{
                  display: 'inline-block',
                  color: textColor,
                  transform: isCurrent
                    ? `scale(${BTD_SUBTITLE_DEFAULTS.activeWordScale})`
                    : 'scale(1)',
                }}
              >
                {w}
              </span>
            );
          })}
        </div>
      );
    }

    // OPTION 2: Subdued Karaoke Opacity (Modern Mini-Doc)
    if (style === 'subdued-karaoke') {
      return (
        <div
          style={{
            maxWidth: '100%',
            textAlign: 'center',
            fontFamily: BTD_SUBTITLE_DEFAULTS.fontFamily,
            fontSize: safe.subtitleFontSize,
            fontWeight: 600,
            lineHeight: 1.26,
            letterSpacing: '-0.01em',
            textShadow: `0 ${Math.round(3 * s)}px ${Math.round(16 * s)}px rgba(8, 12, 22, 0.92), 0 ${Math.round(6 * s)}px ${Math.round(30 * s)}px rgba(8, 12, 22, 0.72)`,
          }}
        >
          {words.map((w, idx) => {
            const isReached = idx <= activeWordIdx;
            const isKey = isMatchingHighlightWord(w, active.highlightWord);
            const opacity = idx === activeWordIdx ? 1 : isReached ? 0.92 : 0.46;
            return (
              <span
                key={`${w}-${idx}`}
                style={{
                  color: isKey && isReached ? highlightColor : textColor,
                  opacity,
                }}
              >
                {w}
                {idx < words.length - 1 ? ' ' : ''}
              </span>
            );
          })}
        </div>
      );
    }

    // OPTION 3: Editorial Documentary Serif-Sans Hybrid
    if (style === 'editorial-serif') {
      return (
        <div
          style={{
            maxWidth: '100%',
            textAlign: 'center',
            fontFamily: BTD_SUBTITLE_DEFAULTS.editorialFontFamily,
            fontSize: Math.round(safe.subtitleFontSize * 1.04),
            fontWeight: 700,
            lineHeight: 1.24,
            textShadow: `0 ${Math.round(4 * s)}px ${Math.round(18 * s)}px rgba(8, 12, 22, 0.92), 0 ${Math.round(8 * s)}px ${Math.round(34 * s)}px rgba(8, 12, 22, 0.72)`,
          }}
        >
          {words.map((w, idx) => {
            const isKey = isMatchingHighlightWord(w, active.highlightWord);
            return (
              <span
                key={`${w}-${idx}`}
                style={{
                  color: isKey ? highlightColor : textColor,
                  fontStyle: isKey ? 'italic' : 'normal',
                }}
              >
                {w}
                {idx < words.length - 1 ? ' ' : ''}
              </span>
            );
          })}
        </div>
      );
    }

    // OPTION 4: Inline Keyword Marker (Vox / Explainer)
    if (style === 'inline-marker') {
      return (
        <div
          style={{
            maxWidth: '100%',
            textAlign: 'center',
            fontFamily: BTD_SUBTITLE_DEFAULTS.fontFamily,
            fontSize: safe.subtitleFontSize,
            fontWeight: 700,
            lineHeight: 1.32,
          }}
        >
          {words.map((w, idx) => {
            const isKey = isMatchingHighlightWord(w, active.highlightWord);
            const isReached = idx <= activeWordIdx;
            if (isKey) {
              return (
                <span
                  key={`${w}-${idx}`}
                  style={{
                    display: 'inline-block',
                    margin: `0 ${Math.round(6 * s)}px`,
                    padding: `${Math.round(3 * s)}px ${Math.round(14 * s)}px`,
                    borderRadius: Math.round(10 * s),
                    backgroundColor: isReached ? highlightColor : 'rgba(232, 168, 107, 0.28)',
                    color: isReached ? BTD_COLORS.deepFajrIndigo : textColor,
                    boxShadow: '0 6px 18px rgba(8, 12, 22, 0.48)',
                  }}
                >
                  {w}
                </span>
              );
            }
            return (
              <span
                key={`${w}-${idx}`}
                style={{
                  color: textColor,
                  textShadow: `0 ${Math.round(3 * s)}px ${Math.round(16 * s)}px rgba(8, 12, 22, 0.92)`,
                }}
              >
                {w}
                {idx < words.length - 1 ? ' ' : ''}
              </span>
            );
          })}
        </div>
      );
    }

    // LEGACY / OPTIONAL: Clean Dark Pill (v3.3)
    return (
      <div
        style={{
          display: 'inline-block',
          maxWidth: '100%',
          padding: `${Math.round(16 * s)}px ${Math.round(28 * s)}px`,
          backgroundColor: backdropColor,
          border: `1.5px solid ${BTD_SUBTITLE_DEFAULTS.borderColor}`,
          borderRadius: Math.round(BTD_SUBTITLE_DEFAULTS.borderRadiusPx * s),
          boxShadow: '0 12px 30px rgba(7, 11, 20, 0.56)',
          textAlign: 'center',
          fontFamily: BTD_SUBTITLE_DEFAULTS.fontFamily,
          fontSize: safe.subtitleFontSize,
          fontWeight: 700,
          lineHeight: 1.2,
          letterSpacing: '0.015em',
          textTransform: 'uppercase',
          color: textColor,
        }}
      >
        {words.map((w, idx) => {
          const isHighlight = isMatchingHighlightWord(w, active.highlightWord);
          return (
            <span
              key={`${w}-${idx}`}
              style={{
                color: isHighlight ? highlightColor : textColor,
                textShadow: isHighlight
                  ? '0 2px 10px rgba(232, 168, 107, 0.24)'
                  : '0 2px 8px rgba(14, 21, 37, 0.45)',
              }}
            >
              {w}
              {idx < words.length - 1 ? ' ' : ''}
            </span>
          );
        })}
      </div>
    );
  };

  return (
    <>
      {/* Subtle lower editorial legibility scrim (keeps high contrast across bright desert & dark scenes) */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: safe.orientation === 'portrait' ? '34%' : '26%',
          background:
            'linear-gradient(to top, rgba(14, 21, 37, 0.62) 0%, rgba(14, 21, 37, 0.16) 58%, rgba(14, 21, 37, 0) 100%)',
          opacity: scrimOpacity * endFade,
          pointerEvents: 'none',
        }}
      />

      <div
        style={{
          position: 'absolute',
          left: safe.subtitleLeft,
          right: safe.subtitleRight,
          bottom: safe.subtitleBottom,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          pointerEvents: 'none',
          transform: `translateY(${(1 - pop) * 7 * s}px) scale(${0.97 + pop * 0.03})`,
          opacity: Math.min(1, 0.55 + pop * 0.45) * endFade,
        }}
      >
        {renderBadge()}
        {renderCaptionBody()}
      </div>
    </>
  );
};

export { BTD_COLORS };

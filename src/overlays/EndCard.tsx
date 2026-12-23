import type React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import {
  BTD_BRAND_TAG,
  BTD_COLORS,
  BTD_FONTS,
} from '../engine/core/brandTokens';
import type { ThemePaletteSpec } from '../schema/theme';
import { useBrandFonts } from './layout/BrandFonts';
import { useSafeArea } from './layout/SafeArea';

/**
 * Aspect-Ratio Agnostic Minimalist Documentary End Card (v3.3 — Official BTD Brand Spec).
 * Implements `BeforeTheDawn-Brand-Identity.figcraft` Pages 2 & 6 (Option D Split-Horizon + Fajr Sky):
 * - Deep Fajr Indigo `#131B2E` atmospheric backdrop + subtle Fajr Apricot horizon glow
 * - Fajr Apricot `#E8A86B` high-contrast AAA part pill (`#131B2E` ink)
 * - Poppins Bold `#F4F6FA` episode headline + Twilight Slate `#1B2740` CTA card (`Inter`)
 * - Split-Horizon Master Wordmark (`BEFORE` / horizon bar / `THE DAWN`) + `BTD` badge
 */
export const EndCard: React.FC<{
  seriesTitle: string;
  headline: string;
  subline: string;
  partLabel?: string;
  tagline?: string;
  theme?: ThemePaletteSpec;
}> = ({ seriesTitle, headline, subline, partLabel, tagline, theme }) => {
  useBrandFonts();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const safe = useSafeArea();

  const fadeFrames = Math.max(1, Math.round(0.46 * fps));
  const riseDelayFrames = Math.round(0.2 * fps);

  const fade = interpolate(frame, [0, fadeFrames], [0, 1], { extrapolateRight: 'clamp' });
  const rise = spring({
    frame: Math.max(0, frame - riseDelayFrames),
    fps,
    config: { damping: 18, stiffness: 100 },
  });

  const s = safe.scale;
  const accent = theme?.accentColor ?? BTD_COLORS.fajrApricot;
  const isBeforeTheDawn = /^before\s+the\s+dawn$/i.test(seriesTitle.trim());

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse at 50% 62%, rgba(232, 168, 107, ${(0.18 * fade).toFixed(3)}) 0%, rgba(19, 27, 46, ${(0.76 * fade).toFixed(3)}) 58%, rgba(14, 21, 37, ${(0.88 * fade).toFixed(3)}) 100%)`,
        backdropFilter: `blur(${10 * fade}px)`,
        alignItems: 'center',
        justifyContent: 'center',
        padding: `0 ${safe.endCardPaddingX}px`,
        textAlign: 'center',
      }}
    >
      <div
        style={{
          opacity: rise,
          transform: `translateY(${(1 - rise) * 24 * s}px)`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          width: '100%',
          maxWidth: safe.endCardMaxWidth,
        }}
      >
        {partLabel ? (
          <div
            style={{
              padding: `${Math.round(9 * s)}px ${Math.round(26 * s)}px`,
              backgroundColor: accent,
              borderRadius: 999,
              fontFamily: BTD_FONTS.display,
              fontSize: Math.round(21 * s),
              fontWeight: 700,
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
              color: BTD_COLORS.deepFajrIndigo,
              marginBottom: Math.round(28 * s),
              boxShadow: '0 8px 24px rgba(14, 21, 37, 0.45)',
            }}
          >
            {partLabel}
          </div>
        ) : null}

        <div
          style={{
            fontFamily: BTD_FONTS.display,
            fontSize: safe.endCardHeadlineSize,
            fontWeight: 700,
            letterSpacing: '0.02em',
            color: BTD_COLORS.cloudWhite,
            lineHeight: 1.18,
            textShadow: '0 6px 26px rgba(10, 14, 24, 0.72)',
          }}
        >
          {headline}
        </div>

        {/* CTA / Summary Card (Twilight Slate #1B2740 + 1.5px Fajr Apricot border, radius 16px) */}
        <div
          style={{
            marginTop: Math.round(30 * s),
            padding: `${Math.round(24 * s)}px ${Math.round(30 * s)}px`,
            width: '100%',
            backgroundColor: 'rgba(27, 39, 64, 0.88)',
            border: `1.5px solid ${accent}`,
            borderRadius: Math.round(16 * s),
            boxShadow: '0 14px 36px rgba(8, 12, 22, 0.45)',
          }}
        >
          <div
            style={{
              fontFamily: BTD_FONTS.body,
              fontSize: safe.endCardSublineSize,
              fontWeight: 400,
              color: BTD_COLORS.softIceText,
              lineHeight: 1.48,
            }}
          >
            {subline}
          </div>
        </div>

        {/* Master Brand Lockup — Option D Split-Horizon Wordmark + BTD Tag */}
        <div
          style={{
            marginTop: Math.round((safe.orientation === 'landscape' ? 42 : 62) * s),
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          {isBeforeTheDawn ? (
            <>
              <div
                style={{
                  fontFamily: BTD_FONTS.display,
                  fontSize: Math.round(24 * s),
                  fontWeight: 400,
                  letterSpacing: '0.46em',
                  textTransform: 'uppercase',
                  color: BTD_COLORS.beforeEyebrow,
                  paddingLeft: '0.46em',
                }}
              >
                BEFORE
              </div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: Math.round(14 * s),
                  margin: `${Math.round(10 * s)}px 0`,
                }}
              >
                <div
                  style={{
                    width: Math.round(96 * s),
                    height: Math.max(2, Math.round(3 * s)),
                    backgroundColor: accent,
                    borderRadius: 999,
                  }}
                />
                <div
                  style={{
                    padding: `${Math.round(3 * s)}px ${Math.round(11 * s)}px`,
                    borderRadius: 999,
                    backgroundColor: 'rgba(232, 168, 107, 0.16)',
                    border: `1.5px solid ${accent}`,
                    fontFamily: BTD_FONTS.display,
                    fontSize: Math.round(14 * s),
                    fontWeight: 700,
                    letterSpacing: '0.18em',
                    color: accent,
                  }}
                >
                  {BTD_BRAND_TAG}
                </div>
                <div
                  style={{
                    width: Math.round(96 * s),
                    height: Math.max(2, Math.round(3 * s)),
                    backgroundColor: accent,
                    borderRadius: 999,
                  }}
                />
              </div>
              <div
                style={{
                  fontFamily: BTD_FONTS.display,
                  fontSize: Math.round(52 * s),
                  fontWeight: 700,
                  letterSpacing: '0.14em',
                  textTransform: 'uppercase',
                  color: BTD_COLORS.cloudWhite,
                  lineHeight: 1.08,
                  paddingLeft: '0.14em',
                }}
              >
                THE DAWN
              </div>
            </>
          ) : (
            <>
              <div
                style={{
                  width: Math.round(140 * s),
                  height: Math.max(2, Math.round(3 * s)),
                  backgroundColor: accent,
                  borderRadius: 999,
                  marginBottom: Math.round(16 * s),
                }}
              />
              <div
                style={{
                  fontFamily: BTD_FONTS.display,
                  fontSize: Math.round(34 * s),
                  fontWeight: 700,
                  letterSpacing: '0.18em',
                  textTransform: 'uppercase',
                  color: BTD_COLORS.cloudWhite,
                }}
              >
                {seriesTitle}
              </div>
            </>
          )}

          {tagline ? (
            <div
              style={{
                marginTop: Math.round(10 * s),
                fontFamily: BTD_FONTS.display,
                fontSize: Math.round(21 * s),
                fontWeight: 400,
                letterSpacing: '0.05em',
                color: BTD_COLORS.mistySkySlate,
              }}
            >
              {tagline}
            </div>
          ) : null}
        </div>
      </div>
    </AbsoluteFill>
  );
};

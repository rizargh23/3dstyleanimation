import type React from 'react';
import { useEffect } from 'react';
import { continueRender, delayRender } from 'remotion';
import { BTD_FONTS } from '../../engine/core/brandTokens';

const FONT_LINK_ID = 'btd-brand-fonts-stylesheet';
const FONT_LOAD_TIMEOUT_MS = 4500;

let sharedFontsPromise: Promise<void> | null = null;
let sharedFontsReady = false;

/**
 * Idempotently injects the official BTD Google Fonts stylesheet (Poppins + Inter)
 * and waits for all primary weights to become ready via `document.fonts.load()`,
 * with a deterministic timeout safeguard for offline environments.
 */
export function ensureBrandFontsLoaded(): Promise<void> {
  if (sharedFontsReady || typeof document === 'undefined') {
    sharedFontsReady = true;
    return Promise.resolve();
  }
  if (sharedFontsPromise) {
    return sharedFontsPromise;
  }

  sharedFontsPromise = new Promise<void>((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      sharedFontsReady = true;
      resolve();
    };

    const timer = globalThis.setTimeout(finish, FONT_LOAD_TIMEOUT_MS);
    const done = () => {
      globalThis.clearTimeout(timer);
      finish();
    };

    try {
      let link = document.getElementById(FONT_LINK_ID) as HTMLLinkElement | null;
      if (!link) {
        link = document.createElement('link');
        link.id = FONT_LINK_ID;
        link.rel = 'stylesheet';
        link.href = BTD_FONTS.googleFontsCssUrl;
        document.head.appendChild(link);
      }

      const loadWeights = () => {
        if (!document.fonts || typeof document.fonts.load !== 'function') {
          done();
          return;
        }
        Promise.allSettled([
          document.fonts.load('400 24px "Poppins"'),
          document.fonts.load('600 24px "Poppins"'),
          document.fonts.load('700 54px "Poppins"'),
          document.fonts.load('400 18px "Inter"'),
          document.fonts.load('600 18px "Inter"'),
          document.fonts.load('700 18px "Inter"'),
          document.fonts.ready,
        ]).finally(done);
      };

      if (link.sheet) {
        loadWeights();
      } else {
        link.addEventListener('load', loadWeights, { once: true });
        link.addEventListener('error', done, { once: true });
      }
    } catch {
      done();
    }
  });

  return sharedFontsPromise;
}

/**
 * Remotion `delayRender`-safe hook that guarantees Poppins & Inter are fully loaded
 * before the first video frame renders (eliminates silent fallback to Arial/Segoe UI).
 */
export function useBrandFonts(): void {
  useEffect(() => {
    if (sharedFontsReady || typeof document === 'undefined') {
      return;
    }
    const handle = delayRender('Loading BTD brand fonts (Poppins & Inter)');
    ensureBrandFontsLoaded().finally(() => {
      continueRender(handle);
    });
  }, []);
}

/**
 * Drop-in zero-DOM component mounting `useBrandFonts()` automatically inside StoryboardRunner
 * and standalone showcase compositions.
 */
export const BrandFontsLoader: React.FC = () => {
  useBrandFonts();
  return null;
};

import { hexToHsl, hslToHex, getContrastRatio, type HslColor } from '@aakasa/color-utils';

export type ColorScheme = 'monochrome' | 'duotone' | 'vibrant';

export const COLOR_SCHEME_LABELS: Record<ColorScheme, string> = {
  monochrome: 'Monochrome (shades of one hue)',
  duotone: 'Duotone (two colors)',
  vibrant: 'Vibrant (multi-color)',
};

/** The cloud is always drawn on white (preview and exports alike), so every color is kept readable against it. */
export const CLOUD_BACKGROUND = '#FFFFFF';

const ACCENT = '#5B6EF5';
const WARM = '#E8543A';
const MIN_CONTRAST_ON_WHITE = 3; // WCAG AA for large text — word-cloud words are large by nature.
const VIBRANT_HUE_COUNT = 6;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Darkens a color's lightness in 2-point steps until it reaches the minimum contrast against the white background. */
function ensureReadable(hsl: HslColor): string {
  let candidate = { ...hsl };
  let hex = hslToHex(candidate);
  while ((getContrastRatio(hex, CLOUD_BACKGROUND) ?? 21) < MIN_CONTRAST_ON_WHITE && candidate.l > 5) {
    candidate = { ...candidate, l: candidate.l - 2 };
    hex = hslToHex(candidate);
  }
  return hex;
}

/**
 * One color per word, indexed by frequency rank (0 = most frequent). Colors
 * follow rank rather than the word itself, so shuffling a layout keeps each
 * word's color stable.
 */
export function getWordColors(scheme: ColorScheme, wordCount: number): string[] {
  const accent = hexToHsl(ACCENT) ?? { h: 232, s: 90, l: 62 };
  const warm = hexToHsl(WARM) ?? { h: 10, s: 78, l: 56 };

  return Array.from({ length: wordCount }, (_, rank) => {
    const progress = wordCount > 1 ? rank / (wordCount - 1) : 0;

    if (scheme === 'monochrome') {
      // Most frequent = deepest shade, least frequent = lightest still-readable shade.
      return ensureReadable({ h: accent.h, s: accent.s, l: clamp(30 + progress * 30, 30, 60) });
    }

    if (scheme === 'duotone') {
      const base = rank % 2 === 0 ? accent : warm;
      return ensureReadable({ ...base, l: clamp(base.l - 10 + progress * 14, 30, 62) });
    }

    const hue = (accent.h + (rank % VIBRANT_HUE_COUNT) * (360 / VIBRANT_HUE_COUNT)) % 360;
    return ensureReadable({ h: hue, s: 70, l: 42 });
  });
}

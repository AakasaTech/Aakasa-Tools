import { getContrastRatio, hexToHsl, hslToHex } from '@aakasa/color-utils';
import { generateHarmony } from '../../color-palette/utils/harmonyGenerator';

/** A vivid base color; the harmony logic rotates its hue to produce the wheel's family of colors. */
const BASE_COLOR = hslToHex({ h: 232, s: 74, l: 58 });

/** The 4 evenly spaced hues from the Color Palette Generator's tetradic harmony. */
const ANCHORS = generateHarmony(BASE_COLOR, 'tetradic');

/**
 * N distinct, pleasant colors for N wheel segments, built on the Color
 * Palette Generator's harmony logic.
 *
 * The tetradic harmony gives four hues 90° apart. Segment i takes anchor
 * i mod 4, so neighbours always differ by a full 90° of hue. Each time the
 * anchors are used up, the next "lap" shifts every hue by a fraction of the
 * 90° gap (so laps interleave rather than repeat) and alternates lightness
 * (so even equal-hue colors stay distinguishable). The last segment is also
 * nudged off the first segment's color so the wrap-around neighbours differ.
 */
export function getWheelColors(count: number): string[] {
  if (count <= 0) return [];
  const laps = Math.ceil(count / ANCHORS.length);
  const colors: string[] = [];

  for (let index = 0; index < count; index += 1) {
    const anchor = hexToHsl(ANCHORS[index % ANCHORS.length]!);
    if (!anchor) {
      colors.push(BASE_COLOR);
      continue;
    }
    const lap = Math.floor(index / ANCHORS.length);
    const hue = (anchor.h + (lap * 90) / laps) % 360;
    const lightness = lap % 2 === 0 ? 56 : 46;
    colors.push(hslToHex({ h: hue, s: 72, l: lightness }));
  }

  // The last segment is the first one's neighbour on the circle, but the lap
  // shifts can leave their hues close together. If so, move the last one to
  // the hue directly opposite the first.
  if (count > 1) {
    const first = hexToHsl(colors[0]!);
    const last = hexToHsl(colors[count - 1]!);
    if (first && last && hueDistance(first.h, last.h) < MIN_WRAP_HUE_GAP) {
      colors[count - 1] = hslToHex({ h: (first.h + 180) % 360, s: 72, l: 52 });
    }
  }
  return colors;
}

const MIN_WRAP_HUE_GAP = 60;

function hueDistance(a: number, b: number): number {
  const difference = Math.abs(a - b) % 360;
  return Math.min(difference, 360 - difference);
}

/** White or near-black label text, whichever has the stronger contrast against the segment color. */
export function getLabelColor(backgroundHex: string): string {
  const light = '#FFFFFF';
  const dark = '#111827';
  const lightRatio = getContrastRatio(backgroundHex, light) ?? 1;
  const darkRatio = getContrastRatio(backgroundHex, dark) ?? 1;
  return lightRatio >= darkRatio ? light : dark;
}

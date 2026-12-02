/**
 * Character maps for "fancy text" styles built from Unicode's look-alike
 * code points. None of this is font styling: every styled character is its
 * own distinct code point.
 *
 * Most styles come from the Mathematical Alphanumeric Symbols block
 * (U+1D400–U+1D7FF), which lays each style out as consecutive runs of 26
 * capitals, 26 lowercase letters and (for some styles) 10 digits.
 *
 * That block has reserved "holes": positions that were left unassigned
 * because the character already existed in the older Letterlike Symbols
 * block (U+2100–U+214F). Unicode's documented convention is to use that
 * existing character at the hole. For example, SCRIPT CAPITAL B is U+212C,
 * not the unassigned U+1D49D. Those are encoded in the `holes` below.
 *
 * Where a style has no character at all for something (digits in most
 * styles, a few letters in small caps and superscript), the key is simply
 * absent from the map and callers leave the plain character in place.
 */

export type MapStyleId =
  | 'bold'
  | 'italic'
  | 'bold-italic'
  | 'script'
  | 'bold-script'
  | 'fraktur'
  | 'bold-fraktur'
  | 'double-struck'
  | 'monospace'
  | 'sans-bold'
  | 'circled'
  | 'bubble'
  | 'squared'
  | 'small-caps'
  | 'superscript'
  | 'vaporwave';

export type CharacterMap = ReadonlyMap<string, string>;

const UPPERCASE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOWERCASE = 'abcdefghijklmnopqrstuvwxyz';
const DIGITS = '0123456789';

interface AlphanumericRun {
  /** Code point of the styled "A" — the 26 capitals follow consecutively. */
  upper?: number;
  /** Code point of the styled "a" — the 26 lowercase letters follow consecutively. */
  lower?: number;
  /** Code point of the styled "0" — the 10 digits follow consecutively. */
  digits?: number;
  /** Plain letter → code point of the pre-existing Letterlike Symbols character occupying a hole in the run. */
  holes?: Readonly<Record<string, number>>;
}

function buildRunMap({ upper, lower, digits, holes = {} }: AlphanumericRun): Map<string, string> {
  const map = new Map<string, string>();
  const addRun = (plain: string, start: number | undefined) => {
    if (start === undefined) return;
    Array.from(plain).forEach((char, offset) => {
      const holeCodePoint = holes[char];
      map.set(char, String.fromCodePoint(holeCodePoint ?? start + offset));
    });
  };
  addRun(UPPERCASE, upper);
  addRun(LOWERCASE, lower);
  addRun(DIGITS, digits);
  return map;
}

/** Builds a map from explicit plain → styled pairs given as `[plainChars, styledChars]` strings of equal length. */
function buildPairMap(...pairs: Array<readonly [string, string]>): Map<string, string> {
  const map = new Map<string, string>();
  for (const [plain, styled] of pairs) {
    const plainChars = Array.from(plain);
    const styledChars = Array.from(styled);
    if (plainChars.length !== styledChars.length) {
      throw new Error(`Style map pair length mismatch: "${plain}" vs "${styled}"`);
    }
    plainChars.forEach((char, index) => map.set(char, styledChars[index]!));
  }
  return map;
}

/** Code points for the Letterlike Symbols that fill holes in the Mathematical Alphanumeric Symbols block. */
const SCRIPT_HOLES = {
  B: 0x212c, // SCRIPT CAPITAL B
  E: 0x2130, // SCRIPT CAPITAL E
  F: 0x2131, // SCRIPT CAPITAL F
  H: 0x210b, // SCRIPT CAPITAL H
  I: 0x2110, // SCRIPT CAPITAL I
  L: 0x2112, // SCRIPT CAPITAL L
  M: 0x2133, // SCRIPT CAPITAL M
  R: 0x211b, // SCRIPT CAPITAL R
  e: 0x212f, // SCRIPT SMALL E
  g: 0x210a, // SCRIPT SMALL G
  o: 0x2134, // SCRIPT SMALL O
} as const;

const FRAKTUR_HOLES = {
  C: 0x212d, // BLACK-LETTER CAPITAL C
  H: 0x210c, // BLACK-LETTER CAPITAL H
  I: 0x2111, // BLACK-LETTER CAPITAL I
  R: 0x211c, // BLACK-LETTER CAPITAL R
  Z: 0x2128, // BLACK-LETTER CAPITAL Z
} as const;

const DOUBLE_STRUCK_HOLES = {
  C: 0x2102, // DOUBLE-STRUCK CAPITAL C
  H: 0x210d, // DOUBLE-STRUCK CAPITAL H
  N: 0x2115, // DOUBLE-STRUCK CAPITAL N
  P: 0x2119, // DOUBLE-STRUCK CAPITAL P
  Q: 0x211a, // DOUBLE-STRUCK CAPITAL Q
  R: 0x211d, // DOUBLE-STRUCK CAPITAL R
  Z: 0x2124, // DOUBLE-STRUCK CAPITAL Z
} as const;

const ITALIC_HOLES = {
  h: 0x210e, // PLANCK CONSTANT — the only hole in the italic run
} as const;

/** The reserved-hole substitutions per style, exported so tests can prove each one is applied. */
export const LETTERLIKE_HOLES = {
  italic: ITALIC_HOLES,
  script: SCRIPT_HOLES,
  fraktur: FRAKTUR_HOLES,
  'double-struck': DOUBLE_STRUCK_HOLES,
} as const;

/**
 * Small caps (lowercase only; capitals are already "big small caps" and stay
 * as they are). Uses the IPA Extensions, Phonetic Extensions and Latin
 * Extended-D blocks. Unicode has no small capital X, so "x" has no entry.
 */
const SMALL_CAPS_PAIRS = buildPairMap(
  [UPPERCASE, UPPERCASE],
  [
    'abcdefghijklmnopqrstuvwyz',
    [
      0x1d00, // a  LATIN LETTER SMALL CAPITAL A
      0x0299, // b  LATIN LETTER SMALL CAPITAL B
      0x1d04, // c  LATIN LETTER SMALL CAPITAL C
      0x1d05, // d  LATIN LETTER SMALL CAPITAL D
      0x1d07, // e  LATIN LETTER SMALL CAPITAL E
      0xa730, // f  LATIN LETTER SMALL CAPITAL F
      0x0262, // g  LATIN LETTER SMALL CAPITAL G
      0x029c, // h  LATIN LETTER SMALL CAPITAL H
      0x026a, // i  LATIN LETTER SMALL CAPITAL I
      0x1d0a, // j  LATIN LETTER SMALL CAPITAL J
      0x1d0b, // k  LATIN LETTER SMALL CAPITAL K
      0x029f, // l  LATIN LETTER SMALL CAPITAL L
      0x1d0d, // m  LATIN LETTER SMALL CAPITAL M
      0x0274, // n  LATIN LETTER SMALL CAPITAL N
      0x1d0f, // o  LATIN LETTER SMALL CAPITAL O
      0x1d18, // p  LATIN LETTER SMALL CAPITAL P
      0xa7af, // q  LATIN LETTER SMALL CAPITAL Q (Unicode 11)
      0x0280, // r  LATIN LETTER SMALL CAPITAL R
      0xa731, // s  LATIN LETTER SMALL CAPITAL S
      0x1d1b, // t  LATIN LETTER SMALL CAPITAL T
      0x1d1c, // u  LATIN LETTER SMALL CAPITAL U
      0x1d20, // v  LATIN LETTER SMALL CAPITAL V
      0x1d21, // w  LATIN LETTER SMALL CAPITAL W
      0x028f, // y  LATIN LETTER SMALL CAPITAL Y
      0x1d22, // z  LATIN LETTER SMALL CAPITAL Z
    ]
      .map((codePoint) => String.fromCodePoint(codePoint))
      .join(''),
  ]
);

/**
 * Superscript via the Superscripts and Subscripts block and the Spacing
 * Modifier Letters / Phonetic Extensions blocks. Unicode has no modifier
 * letter for lowercase "q" (in common font coverage) or for capitals C, F,
 * Q, S, X, Y and Z, so those have no entry and stay plain.
 */
const SUPERSCRIPT_PAIRS = buildPairMap(
  [
    'abcdefghijklmnoprstuvwxyz',
    [
      0x1d43, 0x1d47, 0x1d9c, 0x1d48, 0x1d49, 0x1da0, 0x1d4d, 0x02b0, 0x2071, 0x02b2, 0x1d4f, 0x02e1, 0x1d50, 0x207f, 0x1d52, 0x1d56, 0x02b3,
      0x02e2, 0x1d57, 0x1d58, 0x1d5b, 0x02b7, 0x02e3, 0x02b8, 0x1dbb,
    ]
      .map((codePoint) => String.fromCodePoint(codePoint))
      .join(''),
  ],
  [
    'ABDEGHIJKLMNOPRTUVW',
    [
      0x1d2c, 0x1d2e, 0x1d30, 0x1d31, 0x1d33, 0x1d34, 0x1d35, 0x1d36, 0x1d37, 0x1d38, 0x1d39, 0x1d3a, 0x1d3c, 0x1d3e, 0x1d3f, 0x1d40, 0x1d41, 0x2c7d,
      0x1d42,
    ]
      .map((codePoint) => String.fromCodePoint(codePoint))
      .join(''),
  ],
  [
    '0123456789+-=()',
    [0x2070, 0x00b9, 0x00b2, 0x00b3, 0x2074, 0x2075, 0x2076, 0x2077, 0x2078, 0x2079, 0x207a, 0x207b, 0x207c, 0x207d, 0x207e]
      .map((codePoint) => String.fromCodePoint(codePoint))
      .join(''),
  ]
);

/** Circled digits 1–9 are U+2460–U+2468 and zero is separate at U+24EA. */
function circledDigits(oneStart: number, zero: number): Map<string, string> {
  const map = new Map<string, string>();
  map.set('0', String.fromCodePoint(zero));
  Array.from('123456789').forEach((digit, offset) => map.set(digit, String.fromCodePoint(oneStart + offset)));
  return map;
}

/** Filled (negative) circled letters exist only as capitals, so lowercase input maps to the same capital glyphs. */
function foldedCapitals(start: number): Map<string, string> {
  const map = new Map<string, string>();
  Array.from(UPPERCASE).forEach((char, offset) => {
    const styled = String.fromCodePoint(start + offset);
    map.set(char, styled);
    map.set(char.toLowerCase(), styled);
  });
  return map;
}

function mergeMaps(...maps: Array<ReadonlyMap<string, string>>): Map<string, string> {
  const merged = new Map<string, string>();
  for (const map of maps) {
    map.forEach((value, key) => merged.set(key, value));
  }
  return merged;
}

/** Fullwidth forms: every printable ASCII character U+0021–U+007E maps to U+FF01–U+FF5E, and space to the ideographic space. */
function buildFullwidthMap(): Map<string, string> {
  const map = new Map<string, string>();
  for (let codePoint = 0x21; codePoint <= 0x7e; codePoint += 1) {
    map.set(String.fromCodePoint(codePoint), String.fromCodePoint(codePoint + 0xfee0));
  }
  map.set(' ', '　');
  return map;
}

export const STYLE_MAPS: Readonly<Record<MapStyleId, CharacterMap>> = {
  // Mathematical Alphanumeric Symbols — bold has the only complete set including digits (U+1D7CE).
  bold: buildRunMap({ upper: 0x1d400, lower: 0x1d41a, digits: 0x1d7ce }),
  // Italic has no digits; the lowercase h hole is PLANCK CONSTANT U+210E.
  italic: buildRunMap({ upper: 0x1d434, lower: 0x1d44e, holes: ITALIC_HOLES }),
  'bold-italic': buildRunMap({ upper: 0x1d468, lower: 0x1d482 }),
  script: buildRunMap({ upper: 0x1d49c, lower: 0x1d4b6, holes: SCRIPT_HOLES }),
  'bold-script': buildRunMap({ upper: 0x1d4d0, lower: 0x1d4ea }),
  fraktur: buildRunMap({ upper: 0x1d504, lower: 0x1d51e, holes: FRAKTUR_HOLES }),
  'bold-fraktur': buildRunMap({ upper: 0x1d56c, lower: 0x1d586 }),
  'double-struck': buildRunMap({ upper: 0x1d538, lower: 0x1d552, digits: 0x1d7d8, holes: DOUBLE_STRUCK_HOLES }),
  monospace: buildRunMap({ upper: 0x1d670, lower: 0x1d68a, digits: 0x1d7f6 }),
  'sans-bold': buildRunMap({ upper: 0x1d5d4, lower: 0x1d5ee, digits: 0x1d7ec }),

  // Enclosed Alphanumerics: Ⓐ U+24B6, ⓐ U+24D0, ① U+2460, ⓪ U+24EA.
  circled: mergeMaps(buildRunMap({ upper: 0x24b6, lower: 0x24d0 }), circledDigits(0x2460, 0x24ea)),
  // Enclosed Alphanumeric Supplement: 🅐 U+1F150 (capitals only), plus ❶ U+2776 and ⓿ U+24FF.
  bubble: mergeMaps(foldedCapitals(0x1f150), circledDigits(0x2776, 0x24ff)),
  // Enclosed Alphanumeric Supplement: 🄰 U+1F130 (capitals only). No squared digits exist.
  squared: foldedCapitals(0x1f130),

  'small-caps': SMALL_CAPS_PAIRS,
  superscript: SUPERSCRIPT_PAIRS,
  vaporwave: buildFullwidthMap(),
};

/** Combining marks used by the two line-decoration styles. */
export const COMBINING_STRIKETHROUGH = '̶'; // COMBINING LONG STROKE OVERLAY
export const COMBINING_UNDERLINE = '̲'; // COMBINING LOW LINE

import { splitGraphemes } from './graphemes';

/**
 * Upside-down text is a different technique from the Mathematical
 * Alphanumeric styles: each character is swapped for whichever existing
 * Unicode character looks most like it rotated 180°. Those look-alikes come
 * from many unrelated blocks (IPA, Latin Extended, Letterlike Symbols,
 * Mathematical Operators, even Hangul and Bopomofo for some digits), so this
 * is a hand-curated table rather than a code-point run.
 *
 * A few entries are approximations rather than true rotations; they are
 * marked below.
 */
const UPSIDE_DOWN_PAIRS: ReadonlyArray<readonly [string, string]> = [
  // Lowercase
  ['a', 'ɐ'], // ɐ turned a
  ['b', 'q'],
  ['c', 'ɔ'], // ɔ open o
  ['d', 'p'],
  ['e', 'ǝ'], // ǝ turned e
  ['f', 'ɟ'], // ɟ dotless j with stroke (closest to a turned f)
  ['g', 'ƃ'], // ƃ b with topbar (closest to a turned g)
  ['h', 'ɥ'], // ɥ turned h
  ['i', 'ᴉ'], // ᴉ turned i
  ['j', 'ɾ'], // ɾ r with fishhook (closest to a turned j)
  ['k', 'ʞ'], // ʞ turned k
  ['l', 'l'],
  ['m', 'ɯ'], // ɯ turned m
  ['n', 'u'],
  ['o', 'o'],
  ['p', 'd'],
  ['q', 'b'],
  ['r', 'ɹ'], // ɹ turned r
  ['s', 's'],
  ['t', 'ʇ'], // ʇ turned t
  ['u', 'n'],
  ['v', 'ʌ'], // ʌ turned v
  ['w', 'ʍ'], // ʍ turned w
  ['x', 'x'],
  ['y', 'ʎ'], // ʎ turned y
  ['z', 'z'],

  // Uppercase
  ['A', '∀'], // ∀ for all
  ['B', 'ᗺ'], // ᗺ Canadian syllabics (approximation)
  ['C', 'Ɔ'], // Ɔ open O
  ['D', 'ᗡ'], // ᗡ Canadian syllabics
  ['E', 'Ǝ'], // Ǝ reversed E
  ['F', 'Ⅎ'], // Ⅎ turned F
  ['G', '⅁'], // ⅁ turned sans-serif G
  ['H', 'H'],
  ['I', 'I'],
  ['J', 'ſ'], // ſ long s
  ['K', 'Ʞ'], // Ʞ turned K (Unicode 7)
  ['L', '⅂'], // ⅂ turned sans-serif L
  ['M', 'W'],
  ['N', 'N'],
  ['O', 'O'],
  ['P', 'Ԁ'], // Ԁ Cyrillic Komi De
  ['Q', 'Ό'], // Ό Greek capital omicron with tonos (approximation: no turned Q exists)
  ['R', 'ᴚ'], // ᴚ reversed small-capital R
  ['S', 'S'],
  ['T', '⊥'], // ⊥ up tack
  ['U', '∩'], // ∩ intersection
  ['V', 'Λ'], // Λ Greek capital lambda
  ['W', 'M'],
  ['X', 'X'],
  ['Y', '⅄'], // ⅄ turned sans-serif Y
  ['Z', 'Z'],

  // Digits
  ['0', '0'],
  ['1', 'Ɩ'], // Ɩ Latin capital iota
  ['2', 'ᄅ'], // ᄅ Hangul rieul
  ['3', 'Ɛ'], // Ɛ open E
  ['4', 'ㄣ'], // ㄣ Bopomofo EN
  ['5', 'ϛ'], // ϛ Greek stigma
  ['6', '9'],
  ['7', 'ㄥ'], // ㄥ Bopomofo ENG
  ['8', '8'],
  ['9', '6'],

  // Punctuation and brackets. Brackets swap, because a rotated "(" looks like ")".
  ['.', '˙'], // ˙ dot above
  [',', "'"],
  ["'", ','],
  ['"', '„'], // „ low double quote
  ['!', '¡'], // ¡
  ['?', '¿'], // ¿
  ['(', ')'],
  [')', '('],
  ['[', ']'],
  [']', '['],
  ['{', '}'],
  ['}', '{'],
  ['<', '>'],
  ['>', '<'],
  ['&', '⅋'], // ⅋ turned ampersand
  ['_', '‾'], // ‾ overline
  [';', '؛'], // ؛ Arabic semicolon
];

export const UPSIDE_DOWN_MAP: ReadonlyMap<string, string> = new Map(UPSIDE_DOWN_PAIRS);

/**
 * Turns text upside down the way a physical page turns: every character is
 * replaced by its 180°-rotated look-alike AND the order is reversed, because
 * rotating a line of text by half a turn also swaps its left and right ends.
 * Doing only one of the two produces text that doesn't read correctly when
 * flipped. Characters with no known rotated form are kept as-is (still
 * reversed into position). Reversal works on grapheme clusters, so emoji and
 * accented letters stay intact.
 */
export function flipUpsideDown(text: string): string {
  return splitGraphemes(text)
    .map((grapheme) => UPSIDE_DOWN_MAP.get(grapheme) ?? grapheme)
    .reverse()
    .join('');
}

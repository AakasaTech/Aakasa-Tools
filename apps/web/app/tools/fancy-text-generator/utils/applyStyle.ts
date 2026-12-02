import { splitGraphemes } from './graphemes';
import { COMBINING_STRIKETHROUGH, COMBINING_UNDERLINE, STYLE_MAPS, type MapStyleId } from './unicodeStyleMaps';
import { UPSIDE_DOWN_MAP, flipUpsideDown } from './upsideDownMap';

export type FancyStyleId = MapStyleId | 'strikethrough' | 'underline' | 'upside-down';

export interface FancyStyle {
  id: FancyStyleId;
  label: string;
}

/** Gallery order. */
export const FANCY_STYLES: readonly FancyStyle[] = [
  { id: 'bold', label: 'Bold' },
  { id: 'italic', label: 'Italic' },
  { id: 'bold-italic', label: 'Bold Italic' },
  { id: 'script', label: 'Script / Cursive' },
  { id: 'bold-script', label: 'Bold Script' },
  { id: 'fraktur', label: 'Fraktur / Gothic' },
  { id: 'bold-fraktur', label: 'Bold Fraktur' },
  { id: 'double-struck', label: 'Double-struck' },
  { id: 'monospace', label: 'Monospace' },
  { id: 'sans-bold', label: 'Sans-serif Bold' },
  { id: 'circled', label: 'Circled' },
  { id: 'bubble', label: 'Bubble Text' },
  { id: 'squared', label: 'Squared' },
  { id: 'small-caps', label: 'Small Caps' },
  { id: 'superscript', label: 'Superscript' },
  { id: 'strikethrough', label: 'Strikethrough' },
  { id: 'underline', label: 'Underline' },
  { id: 'upside-down', label: 'Upside-down' },
  { id: 'vaporwave', label: 'Vaporwave' },
];

function isMapStyle(id: string): id is MapStyleId {
  return Object.prototype.hasOwnProperty.call(STYLE_MAPS, id);
}

function isWhitespace(grapheme: string): boolean {
  return grapheme.trim() === '';
}

/** Appends a combining mark after every visible character, skipping whitespace so spaces don't gain stray marks. */
function addCombiningMark(text: string, mark: string): string {
  return splitGraphemes(text)
    .map((grapheme) => (isWhitespace(grapheme) ? grapheme : grapheme + mark))
    .join('');
}

/**
 * Renders `text` in the named style. Any character a style has no
 * counterpart for (digits and punctuation in most styles, a few letters in
 * small caps and superscript) is kept as the original character rather than
 * dropped. An unknown style name returns the text unchanged.
 */
export function applyTextStyle(text: string, styleName: string): string {
  if (isMapStyle(styleName)) {
    const map = STYLE_MAPS[styleName];
    return Array.from(text, (char) => map.get(char) ?? char).join('');
  }
  switch (styleName) {
    case 'strikethrough':
      return addCombiningMark(text, COMBINING_STRIKETHROUGH);
    case 'underline':
      return addCombiningMark(text, COMBINING_UNDERLINE);
    case 'upside-down':
      return flipUpsideDown(text);
    default:
      return text;
  }
}

/**
 * The distinct letters and digits in `text` that the style has no styled
 * form for, so the UI can say they were kept plain. Punctuation and symbols
 * are not reported: most styles don't cover them and nobody expects them to.
 */
export function getUnstyledCharacters(text: string, styleName: string): string[] {
  const map = isMapStyle(styleName) ? STYLE_MAPS[styleName] : styleName === 'upside-down' ? UPSIDE_DOWN_MAP : null;
  if (!map) return [];
  const missing = new Set<string>();
  for (const char of text) {
    if (/^[A-Za-z0-9]$/.test(char) && !map.has(char)) {
      missing.add(char);
    }
  }
  return Array.from(missing);
}

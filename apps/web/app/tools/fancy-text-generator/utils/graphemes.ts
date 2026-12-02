let segmenter: Intl.Segmenter | null | undefined;

function getSegmenter(): Intl.Segmenter | null {
  if (segmenter === undefined) {
    segmenter = typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function' ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
  }
  return segmenter;
}

/**
 * Splits text into user-perceived characters (grapheme clusters), so an
 * emoji, a letter with a combining accent, or a surrogate pair is never torn
 * apart by reversal or by appending a combining mark. Falls back to
 * code-point splitting where `Intl.Segmenter` is unavailable.
 */
export function splitGraphemes(text: string): string[] {
  const active = getSegmenter();
  if (!active) {
    return Array.from(text);
  }
  return Array.from(active.segment(text), (part) => part.segment);
}

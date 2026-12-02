import { getWordFrequencies } from '../../word-counter/utils/textStats';

export interface WordFrequency {
  text: string;
  count: number;
}

export interface ExtractOptions {
  maxWords: number;
  excludeStopWords: boolean;
  caseSensitive: boolean;
}

/**
 * Word frequencies for the cloud — a thin adapter over Word Counter's
 * shared `getWordFrequencies` core (the same tokenizer and stop-word list
 * behind its keyword-density view), so the two tools can't drift apart on
 * what counts as a word. Only the output shape differs.
 */
export function extractWordFrequencies(text: string, options: ExtractOptions): WordFrequency[] {
  return getWordFrequencies(text, {
    topN: options.maxWords,
    excludeStopWords: options.excludeStopWords,
    caseSensitive: options.caseSensitive,
  }).map(({ word, count }) => ({ text: word, count }));
}

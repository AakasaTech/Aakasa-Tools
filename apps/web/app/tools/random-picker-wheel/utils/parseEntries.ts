/**
 * The entry list lives as plain text, one entry per line. A trailing
 * "x3" (or "×3") after the name sets that entry's weight, e.g. "Alice x3"
 * has three times the chance of an unmarked entry. Pure functions only.
 */

export const MAX_ENTRIES = 1000;
export const MAX_WEIGHT = 1000;

export interface ParsedEntry {
  name: string;
  weight: number;
  /** Index of the line in the source text, so a single entry can be edited or removed in place. */
  sourceLine: number;
}

export interface ParseResult {
  entries: ParsedEntry[];
  /** Human-readable notes about lines that were skipped. */
  warnings: string[];
  /** True when more than MAX_ENTRIES usable lines were present. */
  truncated: boolean;
}

const WEIGHT_SUFFIX = /^(.*\S)\s+[x×]\s*(\d+)$/i;

export function parseEntries(text: string): ParseResult {
  const entries: ParsedEntry[] = [];
  const warnings: string[] = [];
  let truncated = false;

  text.split(/\r?\n/).forEach((rawLine, sourceLine) => {
    const line = rawLine.trim();
    if (!line) return;

    let name = line;
    let weight = 1;
    const match = WEIGHT_SUFFIX.exec(line);
    if (match) {
      name = match[1]!.trim();
      weight = Number(match[2]);
      if (weight < 1 || weight > MAX_WEIGHT) {
        warnings.push(`"${line}" was skipped: a weight must be between 1 and ${MAX_WEIGHT}.`);
        return;
      }
    }

    if (entries.length >= MAX_ENTRIES) {
      truncated = true;
      return;
    }
    entries.push({ name, weight, sourceLine });
  });

  return { entries, warnings, truncated };
}

export function formatEntryLine(name: string, weight: number): string {
  return weight > 1 ? `${name} x${weight}` : name;
}

function splitLines(text: string): string[] {
  return text.split(/\r?\n/);
}

/** Appends one entry as a new line, without leaving a blank line behind. */
export function appendEntry(text: string, line: string): string {
  const trimmedEnd = text.replace(/\s+$/, '');
  return trimmedEnd ? `${trimmedEnd}\n${line}` : line;
}

/** Removes exactly one line (by its index in the source text). */
export function removeLine(text: string, lineIndex: number): string {
  return splitLines(text)
    .filter((_, index) => index !== lineIndex)
    .join('\n');
}

/** Rewrites one line to carry a new weight, keeping its name. */
export function setLineWeight(text: string, lineIndex: number, weight: number): string {
  return splitLines(text)
    .map((line, index) => {
      if (index !== lineIndex) return line;
      const trimmed = line.trim();
      const match = WEIGHT_SUFFIX.exec(trimmed);
      const name = match ? match[1]!.trim() : trimmed;
      return formatEntryLine(name, weight);
    })
    .join('\n');
}

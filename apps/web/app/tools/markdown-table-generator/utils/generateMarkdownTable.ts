/**
 * Pure GitHub-Flavored-Markdown table generation. No DOM, no network.
 *
 * Aligned mode pads every column to the width of its widest cell so the raw
 * Markdown lines up when viewed as plain text in a monospace font. Width is
 * measured in terminal/monospace COLUMNS (see `displayWidth`), not UTF-16
 * units, so wide characters (CJK, emoji) don't push the pipes out of line.
 *
 * Separator row syntax (GFM): `---` none, `:---` left, `:---:` center,
 * `---:` right. In aligned mode the separator is padded to the column width,
 * with a 3-column minimum so `:---:` always fits.
 *
 * Text is also placed according to the column's alignment inside its padded
 * cell (right-aligned columns pad on the left, centered columns pad both
 * sides), as Prettier does; the total cell width is the same either way.
 */

export type ColumnAlignment = 'none' | 'left' | 'center' | 'right';

const MIN_COLUMN_WIDTH = 3;

/** Code point ranges that occupy two monospace columns (East Asian Wide/Fullwidth, emoji). */
const WIDE_RANGES: readonly (readonly [number, number])[] = [
  [0x1100, 0x115f],
  [0x2e80, 0x303e],
  [0x3041, 0x33ff],
  [0x3400, 0x4dbf],
  [0x4e00, 0x9fff],
  [0xa000, 0xa4cf],
  [0xac00, 0xd7a3],
  [0xf900, 0xfaff],
  [0xfe30, 0xfe6f],
  [0xff00, 0xff60],
  [0xffe0, 0xffe6],
  [0x1f300, 0x1f64f],
  [0x1f680, 0x1f6ff],
  [0x1f900, 0x1f9ff],
  [0x20000, 0x3fffd],
];

/** Combining marks, joiners and variation selectors: zero columns. */
const ZERO_WIDTH_RANGES: readonly (readonly [number, number])[] = [
  [0x0300, 0x036f],
  [0x200b, 0x200f],
  [0x20d0, 0x20ff],
  [0xfe00, 0xfe0f],
  [0xfe20, 0xfe2f],
  [0xe0100, 0xe01ef],
];

function inRanges(codePoint: number, ranges: readonly (readonly [number, number])[]): boolean {
  return ranges.some(([start, end]) => codePoint >= start && codePoint <= end);
}

/** Approximate width of `text` in monospace columns. */
export function displayWidth(text: string): number {
  let width = 0;
  for (const char of text) {
    const codePoint = char.codePointAt(0) ?? 0;
    if (inRanges(codePoint, ZERO_WIDTH_RANGES)) {
      continue;
    }
    width += inRanges(codePoint, WIDE_RANGES) ? 2 : 1;
  }
  return width;
}

/**
 * Makes cell text safe inside a table row: surrounding whitespace is trimmed
 * (Markdown ignores it), line breaks become <br> (a row is one line), and a
 * literal pipe becomes `\|` unless it is already escaped.
 */
export function escapeCell(text: string): string {
  return text
    .trim()
    .replace(/\r\n|\n|\r/g, '<br>')
    .replace(/(?<!\\)\|/g, '\\|');
}

function pad(text: string, width: number, alignment: ColumnAlignment): string {
  const gap = Math.max(0, width - displayWidth(text));
  if (alignment === 'right') {
    return ' '.repeat(gap) + text;
  }
  if (alignment === 'center') {
    const left = Math.floor(gap / 2);
    return ' '.repeat(left) + text + ' '.repeat(gap - left);
  }
  return text + ' '.repeat(gap);
}

function separatorCell(width: number, alignment: ColumnAlignment): string {
  switch (alignment) {
    case 'left':
      return `:${'-'.repeat(width - 1)}`;
    case 'right':
      return `${'-'.repeat(width - 1)}:`;
    case 'center':
      return `:${'-'.repeat(width - 2)}:`;
    default:
      return '-'.repeat(width);
  }
}

/**
 * @param data        rows of cell text (rows may be ragged; short rows are padded with empty cells)
 * @param headerRow   true: the first row is the header. false: Markdown still requires a header
 *                    line, so an empty one is written and every row becomes a body row.
 * @param alignments  one entry per column; missing entries mean 'none'
 * @param compact     true: single spaces only, no column padding
 */
export function buildMarkdownTable(
  data: string[][],
  headerRow: boolean,
  alignments: ColumnAlignment[],
  compact: boolean,
): string {
  const columnCount = data.reduce((max, row) => Math.max(max, row.length), 0);
  if (data.length === 0 || columnCount === 0) {
    return '';
  }

  const rows = data.map((row) => Array.from({ length: columnCount }, (_, column) => escapeCell(row[column] ?? '')));
  const header = headerRow ? (rows[0] ?? []) : Array.from({ length: columnCount }, () => '');
  const body = headerRow ? rows.slice(1) : rows;
  const alignmentFor = (column: number): ColumnAlignment => alignments[column] ?? 'none';

  const widths = Array.from({ length: columnCount }, (_, column) => {
    if (compact) {
      return MIN_COLUMN_WIDTH;
    }
    let width = MIN_COLUMN_WIDTH;
    for (const row of [header, ...body]) {
      width = Math.max(width, displayWidth(row[column] ?? ''));
    }
    return width;
  });

  const formatRow = (cells: string[]): string =>
    `| ${cells
      .map((cell, column) => (compact ? cell : pad(cell, widths[column] ?? MIN_COLUMN_WIDTH, alignmentFor(column))))
      .join(' | ')} |`;

  const separator = `| ${widths.map((width, column) => separatorCell(width, alignmentFor(column))).join(' | ')} |`;

  return [formatRow(header), separator, ...body.map(formatRow)].join('\n');
}

export const SAMPLE_TABLE: string[][] = [
  ['Feature', 'Free', 'Pro', 'Notes'],
  ['Projects', '3', 'Unlimited', 'Per workspace'],
  ['Storage', '1 GB', '100 GB', 'Add-ons available'],
  ['Support', 'Community', 'Priority email', 'Pro replies within 24 h'],
  ['API access', 'No', 'Yes', 'Rate limit: 1,000 req | min'],
];

export const SAMPLE_ALIGNMENTS: ColumnAlignment[] = ['left', 'center', 'center', 'right'];

/**
 * Parses pasted spreadsheet / CSV text into a rectangular 2D array using
 * PapaParse — the same dependency the CSV tools use. (Hand-rolled splitting
 * breaks on quoted delimiters and on the quoted line breaks Excel and Google
 * Sheets emit for multi-line cells, so this deliberately doesn't do that.)
 *
 * Why not `@aakasa/csv-utils`' `csvToJson`: it aborts on any PapaParse
 * warning, which includes the one raised for a plain single-column paste.
 *
 * Delimiter choice:
 *  - Any tab in the text → tab. Copying cells from Excel / Google Sheets /
 *    Numbers always produces tab-separated text, and commas inside cells
 *    ("Smith, John") must not split them.
 *  - Otherwise PapaParse guesses among comma, semicolon and pipe.
 *  - If it can't detect one, the text is treated as ONE column (one row per
 *    line). PapaParse's own fallback would split on commas, which would
 *    shred prose like "Hello, world".
 */

import Papa from 'papaparse';

export type PasteDelimiter = 'auto' | 'tab' | ',' | ';' | '|';

export interface ParseTabularOptions {
  /** Force a delimiter instead of detecting one. Default 'auto'. */
  delimiter?: PasteDelimiter;
}

/** ASCII unit separator: never appears in pasted text, so "no delimiter" yields one column. */
const NO_DELIMITER = '\u001f';

function lineSplit(text: string, delimiter: string): string[][] {
  return text
    .split(/\r\n|\n|\r/)
    .filter((line) => line !== '')
    .map((line) => line.split(delimiter));
}

function normalise(rows: string[][]): string[][] {
  const columnCount = rows.reduce((max, row) => Math.max(max, row.length), 0);
  return rows.map((row) =>
    Array.from({ length: columnCount }, (_, column) =>
      // A cell is a single line in a Markdown table: line breaks become <br>.
      (row[column] ?? '').replace(/\r\n|\n|\r/g, '<br>').trim(),
    ),
  );
}

/**
 * Text → rows × columns of cell text (rectangular; short rows padded with '').
 * Returns [] for blank input.
 */
export function parseTabularPaste(text: string, options: ParseTabularOptions = {}): string[][] {
  // Spreadsheet copies end with a newline, and files may start with a BOM.
  const cleaned = text.replace(/^﻿/, '').replace(/(\r\n|\n|\r)+$/, '');
  if (cleaned.trim() === '') {
    return [];
  }

  const requested = options.delimiter ?? 'auto';
  const forced = requested === 'tab' ? '\t' : requested === 'auto' ? null : requested;

  const run = (delimiter: string | undefined): Papa.ParseResult<string[]> =>
    Papa.parse<string[]>(cleaned, {
      delimiter,
      delimitersToGuess: [',', ';', '|'],
      skipEmptyLines: true,
    });

  let delimiter: string | undefined = forced ?? (cleaned.includes('\t') ? '\t' : undefined);
  let parsed = run(delimiter);

  if (delimiter === undefined && parsed.errors.some((error) => error.code === 'UndetectableDelimiter')) {
    delimiter = NO_DELIMITER;
    parsed = run(delimiter);
  }

  // A stray unbalanced quote can make PapaParse swallow the rest of the input
  // into one field. Fall back to plain line/delimiter splitting rather than
  // return a mangled grid.
  if (parsed.errors.some((error) => error.type === 'Quotes')) {
    return normalise(lineSplit(cleaned, delimiter ?? parsed.meta.delimiter));
  }

  return normalise(parsed.data);
}

/**
 * Whether text pasted INTO A CELL should be spread across the grid instead of
 * being inserted as that cell's text: it contains a tab (spreadsheet data) or
 * a line break (multiple rows, e.g. a CSV file's content or a copied column).
 * A single line of comma-separated values is deliberately NOT treated as a
 * table here — it is far more likely to be ordinary text; use the "Import
 * pasted data" box for that.
 */
export function looksTabular(text: string): boolean {
  const trimmed = text.replace(/(\r\n|\n|\r)+$/, '');
  return trimmed.includes('\t') || /\r\n|\n|\r/.test(trimmed);
}

export interface ClampResult {
  rows: string[][];
  truncated: boolean;
}

/** Caps grid size so a huge paste can't freeze the editor with tens of thousands of inputs. */
export function clampGrid(rows: string[][], maxRows: number, maxColumns: number): ClampResult {
  const columnCount = rows.reduce((max, row) => Math.max(max, row.length), 0);
  const truncated = rows.length > maxRows || columnCount > maxColumns;
  return {
    rows: rows.slice(0, maxRows).map((row) => row.slice(0, maxColumns)),
    truncated,
  };
}

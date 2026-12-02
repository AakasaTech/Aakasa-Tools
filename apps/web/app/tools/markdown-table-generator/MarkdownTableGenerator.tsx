'use client';

import {
  memo,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
} from 'react';
import { Button, Checkbox, CopyButton } from '@aakasa/ui';
import { convertMarkdownToHtml, type MarkdownConvertResult } from '../markdown-to-html/utils/markdownConvert';
import {
  buildMarkdownTable,
  SAMPLE_ALIGNMENTS,
  SAMPLE_TABLE,
  type ColumnAlignment,
} from './utils/generateMarkdownTable';
import { clampGrid, looksTabular, parseTabularPaste, type PasteDelimiter } from './utils/parsePastedData';

const MAX_ROWS = 300;
const MAX_COLUMNS = 20;
const INITIAL_ROWS = 3;
const INITIAL_COLUMNS = 3;

const EMPTY_PREVIEW: MarkdownConvertResult = { rawHtml: '', sanitizedHtml: '' };

// No text-align on td/th here: the `align` attribute marked emits for aligned
// columns must stay in charge. Header cells default to centred in browsers,
// so un-aligned headers are explicitly left-aligned to match GitHub.
const PREVIEW_CLASSES = [
  '[&_p]:my-2 [&_p]:leading-relaxed',
  '[&_a]:text-accent [&_a]:underline',
  '[&_strong]:font-semibold [&_em]:italic',
  '[&_code]:rounded [&_code]:bg-ink/10 [&_code]:px-1 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.85em] dark:[&_code]:bg-paper/10',
  '[&_table]:my-3 [&_table]:border-collapse [&_table]:text-sm',
  '[&_th]:border [&_th]:border-ink/15 [&_th]:bg-ink/5 [&_th]:px-2 [&_th]:py-1 [&_th]:font-semibold dark:[&_th]:border-paper/15 dark:[&_th]:bg-paper/10',
  '[&_th:not([align])]:text-left',
  '[&_td]:border [&_td]:border-ink/15 [&_td]:px-2 [&_td]:py-1 dark:[&_td]:border-paper/15',
].join(' ');

const CELL_INPUT_CLASSES =
  'w-full min-w-[8rem] bg-transparent px-2 py-1.5 font-mono text-sm text-ink outline-none focus:bg-accent/10 dark:text-paper';

const ALIGNMENT_OPTIONS: { value: ColumnAlignment; label: string }[] = [
  { value: 'none', label: 'Default' },
  { value: 'left', label: 'Left' },
  { value: 'center', label: 'Center' },
  { value: 'right', label: 'Right' },
];

const DELIMITER_OPTIONS: { value: PasteDelimiter; label: string }[] = [
  { value: 'auto', label: 'Auto-detect' },
  { value: 'tab', label: 'Tab' },
  { value: ',', label: 'Comma' },
  { value: ';', label: 'Semicolon' },
  { value: '|', label: 'Pipe' },
];

function blankGrid(rows: number, columns: number): string[][] {
  return Array.from({ length: rows }, () => Array.from({ length: columns }, () => ''));
}

function resizeAlignments(alignments: ColumnAlignment[], count: number): ColumnAlignment[] {
  return Array.from({ length: count }, (_, column) => alignments[column] ?? 'none');
}

function columnCount(data: string[][]): number {
  return data[0]?.length ?? 0;
}

interface GridRowProps {
  row: string[];
  rowIndex: number;
  isHeader: boolean;
  alignments: ColumnAlignment[];
  canRemove: boolean;
  onCellChange: (row: number, column: number, value: string) => void;
  onCellKeyDown: (event: KeyboardEvent<HTMLInputElement>, row: number, column: number) => void;
  onCellPaste: (event: ClipboardEvent<HTMLInputElement>, row: number, column: number) => void;
  onRemove: (row: number) => void;
}

// Memoised: editing one cell only re-renders its own row, which keeps typing
// responsive even in a table with thousands of cells.
const GridRow = memo(function GridRow({
  row,
  rowIndex,
  isHeader,
  alignments,
  canRemove,
  onCellChange,
  onCellKeyDown,
  onCellPaste,
  onRemove,
}: GridRowProps) {
  return (
    <tr className="border-t border-ink/10 dark:border-paper/10">
      <th scope="row" className="px-1 text-center font-normal">
        <Button variant="ghost" size="sm" onClick={() => onRemove(rowIndex)} disabled={!canRemove} aria-label={`Remove row ${rowIndex + 1}`}>
          ✕
        </Button>
      </th>
      {row.map((cell, columnIndex) => {
        const alignment = alignments[columnIndex] ?? 'none';
        return (
          <td key={columnIndex} className="border-l border-ink/10 p-0 dark:border-paper/10">
            <input
              type="text"
              value={cell}
              data-cell={`${rowIndex}-${columnIndex}`}
              onChange={(event) => onCellChange(rowIndex, columnIndex, event.target.value)}
              onKeyDown={(event) => onCellKeyDown(event, rowIndex, columnIndex)}
              onPaste={(event) => onCellPaste(event, rowIndex, columnIndex)}
              aria-label={`Row ${rowIndex + 1}, column ${columnIndex + 1}`}
              placeholder={isHeader ? 'Header' : ''}
              autoComplete="off"
              spellCheck={false}
              className={`${CELL_INPUT_CLASSES} ${isHeader ? 'font-bold' : ''}`}
              style={{ textAlign: alignment === 'none' ? undefined : alignment }}
            />
          </td>
        );
      })}
    </tr>
  );
});

export function MarkdownTableGenerator() {
  const [data, setData] = useState<string[][]>(() => blankGrid(INITIAL_ROWS, INITIAL_COLUMNS));
  const [alignments, setAlignments] = useState<ColumnAlignment[]>(() => Array.from({ length: INITIAL_COLUMNS }, () => 'none'));
  const [headerRow, setHeaderRow] = useState(true);
  const [compact, setCompact] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [preview, setPreview] = useState<MarkdownConvertResult>(EMPTY_PREVIEW);

  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [importDelimiter, setImportDelimiter] = useState<PasteDelimiter>('auto');

  const gridRef = useRef<HTMLTableElement>(null);
  const pendingFocus = useRef<{ row: number; column: number } | null>(null);

  const columns = columnCount(data);
  const isEmpty = data.every((row) => row.every((cell) => cell.trim() === ''));
  const markdown = useMemo(
    () => (isEmpty ? '' : buildMarkdownTable(data, headerRow, alignments, compact)),
    [data, headerRow, alignments, compact, isEmpty],
  );

  const importPreview = useMemo(() => {
    if (importText.trim() === '') {
      return null;
    }
    return clampGrid(parseTabularPaste(importText, { delimiter: importDelimiter }), MAX_ROWS, MAX_COLUMNS);
  }, [importText, importDelimiter]);

  // The preview (parse + sanitise) is the expensive part for big tables, so it
  // follows the Markdown at lower priority and never blocks typing.
  const deferredMarkdown = useDeferredValue(markdown);

  // DOMPurify.sanitize silently no-ops without a `window` (i.e. during SSR), so
  // conversion must run in an effect — see markdown-to-html's converter.
  useEffect(() => {
    setPreview(deferredMarkdown === '' ? EMPTY_PREVIEW : convertMarkdownToHtml(deferredMarkdown, { gfm: true, breaks: false }));
  }, [deferredMarkdown]);

  // Grid handlers are stable (they read the latest grid through a ref) so
  // memoised rows only re-render when their own data changes.
  const dataRef = useRef(data);
  dataRef.current = data;

  const focusCell = useCallback((row: number, column: number) => {
    const input = gridRef.current?.querySelector<HTMLInputElement>(`[data-cell="${row}-${column}"]`);
    input?.focus();
    input?.select();
  }, []);

  const setCell = useCallback((row: number, column: number, value: string) => {
    setData((current) => current.map((cells, r) => (r === row ? cells.map((cell, c) => (c === column ? value : cell)) : cells)));
  }, []);

  const addRow = useCallback(() => {
    setData((current) => (current.length >= MAX_ROWS ? current : [...current, Array.from({ length: columnCount(current) }, () => '')]));
  }, []);

  // Focus a cell that only exists after a state update (e.g. Enter on the last row).
  useEffect(() => {
    const target = pendingFocus.current;
    if (target) {
      pendingFocus.current = null;
      focusCell(target.row, target.column);
    }
  }, [data, focusCell]);

  function addColumn() {
    if (columns >= MAX_COLUMNS) {
      return;
    }
    setData((current) => current.map((row) => [...row, '']));
    setAlignments((current) => resizeAlignments(current, columns + 1));
  }

  const removeRow = useCallback((row: number) => {
    setData((current) => (current.length <= 1 ? current : current.filter((_, r) => r !== row)));
  }, []);

  function removeColumn(column: number) {
    if (columns <= 1) {
      return;
    }
    setData((current) => current.map((row) => row.filter((_, c) => c !== column)));
    setAlignments((current) => current.filter((_, c) => c !== column));
  }

  function replaceGrid(rows: string[][]) {
    const width = rows[0]?.length ?? 0;
    setData(rows);
    setAlignments((current) => resizeAlignments(current, width));
  }

  /** Spreadsheet-style paste: fills from the active cell, growing the grid; a blank grid is replaced outright. */
  const applyPaste = useCallback((row: number, column: number, text: string) => {
    const data = dataRef.current;
    const columns = columnCount(data);
    const isEmpty = data.every((cells) => cells.every((cell) => cell.trim() === ''));
    const parsed = parseTabularPaste(text);
    if (parsed.length === 0) {
      return;
    }
    const clamped = clampGrid(parsed, MAX_ROWS, MAX_COLUMNS);
    const pastedRows = clamped.rows.length;
    const pastedColumns = clamped.rows[0]?.length ?? 0;
    const truncatedNote = clamped.truncated ? ` Limited to ${MAX_ROWS} rows × ${MAX_COLUMNS} columns.` : '';

    if (isEmpty) {
      const width = clamped.rows[0]?.length ?? 0;
      setData(clamped.rows);
      setAlignments((current) => resizeAlignments(current, width));
      setNotice(`Pasted ${pastedRows} row${pastedRows === 1 ? '' : 's'} × ${pastedColumns} column${pastedColumns === 1 ? '' : 's'}.${truncatedNote}`);
      return;
    }

    const rowsNeeded = Math.min(MAX_ROWS, Math.max(data.length, row + pastedRows));
    const columnsNeeded = Math.min(MAX_COLUMNS, Math.max(columns, column + pastedColumns));
    const next = Array.from({ length: rowsNeeded }, (_, r) =>
      Array.from({ length: columnsNeeded }, (_, c) => {
        const source = clamped.rows[r - row]?.[c - column];
        return source !== undefined && r >= row && c >= column ? source : (data[r]?.[c] ?? '');
      }),
    );
    setData(next);
    setAlignments((current) => resizeAlignments(current, columnsNeeded));
    const cut = row + pastedRows > rowsNeeded || column + pastedColumns > columnsNeeded;
    setNotice(
      `Pasted ${pastedRows} row${pastedRows === 1 ? '' : 's'} × ${pastedColumns} column${pastedColumns === 1 ? '' : 's'} starting at row ${row + 1}, column ${column + 1}.${truncatedNote}${cut ? ' Some cells fell outside the size limit and were left out.' : ''}`,
    );
  }, []);

  const handleCellKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>, row: number, column: number) => {
      const rowCount = dataRef.current.length;
      if (event.key === 'Enter') {
        event.preventDefault();
        if (row === rowCount - 1) {
          if (rowCount >= MAX_ROWS) {
            return;
          }
          pendingFocus.current = { row: row + 1, column };
          addRow();
        } else {
          focusCell(row + 1, column);
        }
      } else if (event.key === 'ArrowDown' && row < rowCount - 1) {
        event.preventDefault();
        focusCell(row + 1, column);
      } else if (event.key === 'ArrowUp' && row > 0) {
        event.preventDefault();
        focusCell(row - 1, column);
      }
    },
    [addRow, focusCell],
  );

  const handleCellPaste = useCallback(
    (event: ClipboardEvent<HTMLInputElement>, row: number, column: number) => {
      const text = event.clipboardData.getData('text/plain');
      if (looksTabular(text)) {
        event.preventDefault();
        applyPaste(row, column, text);
      }
    },
    [applyPaste],
  );

  function loadSample() {
    setData(SAMPLE_TABLE.map((row) => [...row]));
    setAlignments([...SAMPLE_ALIGNMENTS]);
    setHeaderRow(true);
    setNotice(null);
  }

  function clearGrid() {
    setData(blankGrid(INITIAL_ROWS, INITIAL_COLUMNS));
    setAlignments(Array.from({ length: INITIAL_COLUMNS }, () => 'none'));
    setNotice(null);
  }

  function importData() {
    if (!importPreview || importPreview.rows.length === 0) {
      return;
    }
    replaceGrid(importPreview.rows);
    setNotice(
      `Imported ${importPreview.rows.length} row${importPreview.rows.length === 1 ? '' : 's'} × ${importPreview.rows[0]?.length ?? 0} columns, replacing the grid.${importPreview.truncated ? ` Limited to ${MAX_ROWS} rows × ${MAX_COLUMNS} columns.` : ''}`,
    );
    setImportText('');
    setImportOpen(false);
  }

  const outputRows = Math.min(20, Math.max(6, markdown.split('\n').length + 1));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Checkbox label="First row is a header" checked={headerRow} onChange={(event) => setHeaderRow(event.target.checked)} />
        <Checkbox label="Compact output (no padding)" checked={compact} onChange={(event) => setCompact(event.target.checked)} />
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={loadSample}>
            Insert sample table
          </Button>
          <Button variant="secondary" size="sm" aria-expanded={importOpen} onClick={() => setImportOpen((open) => !open)}>
            {importOpen ? 'Close import' : 'Import pasted data'}
          </Button>
          <Button variant="ghost" size="sm" onClick={clearGrid} disabled={isEmpty && data.length === INITIAL_ROWS && columns === INITIAL_COLUMNS}>
            Clear
          </Button>
        </div>
      </div>

      {importOpen && (
        <div className="flex flex-col gap-2 rounded-lg border border-ink/10 p-3 dark:border-paper/10">
          <label htmlFor="table-import" className="text-sm text-ink/70 dark:text-paper/70">
            Paste CSV or tab-separated data (for example cells copied from Excel or Google Sheets)
          </label>
          <textarea
            id="table-import"
            value={importText}
            onChange={(event) => setImportText(event.target.value)}
            rows={6}
            spellCheck={false}
            wrap="off"
            placeholder={'Name\tRole\nAda\tEngineer\nGrace\tAdmiral'}
            className="w-full resize-y whitespace-pre rounded-md border border-ink/10 bg-paper p-3 font-mono text-sm text-ink outline-none focus:border-accent dark:border-paper/10 dark:bg-ink dark:text-paper"
          />
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="table-import-delimiter" className="text-sm text-ink/70 dark:text-paper/70">
              Delimiter
            </label>
            <select
              id="table-import-delimiter"
              value={importDelimiter}
              onChange={(event) => setImportDelimiter(event.target.value as PasteDelimiter)}
              className="rounded-md border border-ink/10 bg-paper px-2 py-1 text-sm text-ink dark:border-paper/10 dark:bg-ink dark:text-paper"
            >
              {DELIMITER_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <Button variant="primary" size="sm" onClick={importData} disabled={!importPreview || importPreview.rows.length === 0}>
              Replace grid with this data
            </Button>
            {importPreview && importPreview.rows.length > 0 && (
              <span className="text-xs text-ink/60 dark:text-paper/60" data-testid="import-summary">
                {importPreview.rows.length} row{importPreview.rows.length === 1 ? '' : 's'} × {importPreview.rows[0]?.length ?? 0} column
                {(importPreview.rows[0]?.length ?? 0) === 1 ? '' : 's'}
                {importPreview.truncated ? ` (limited to ${MAX_ROWS} × ${MAX_COLUMNS})` : ''}
              </span>
            )}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        <div className="overflow-x-auto rounded-lg border border-ink/10 dark:border-paper/10">
          <table ref={gridRef} className="border-collapse" aria-label="Table editor">
            <thead>
              <tr>
                <th className="w-10 border-b border-ink/10 dark:border-paper/10" />
                {Array.from({ length: columns }, (_, column) => (
                  <th key={column} className="border-b border-l border-ink/10 p-1 align-top font-normal dark:border-paper/10">
                    <div className="flex items-center gap-1">
                      <select
                        value={alignments[column] ?? 'none'}
                        onChange={(event) =>
                          setAlignments((current) =>
                            resizeAlignments(current, columns).map((value, c) => (c === column ? (event.target.value as ColumnAlignment) : value)),
                          )
                        }
                        aria-label={`Column ${column + 1} alignment`}
                        className="min-w-0 flex-1 rounded border border-ink/10 bg-paper px-1 py-1 text-xs text-ink dark:border-paper/10 dark:bg-ink dark:text-paper"
                      >
                        {ALIGNMENT_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeColumn(column)}
                        disabled={columns <= 1}
                        aria-label={`Remove column ${column + 1}`}
                      >
                        ✕
                      </Button>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((row, rowIndex) => (
                <GridRow
                  key={rowIndex}
                  row={row}
                  rowIndex={rowIndex}
                  isHeader={rowIndex === 0 && headerRow}
                  alignments={alignments}
                  canRemove={data.length > 1}
                  onCellChange={setCell}
                  onCellKeyDown={handleCellKeyDown}
                  onCellPaste={handleCellPaste}
                  onRemove={removeRow}
                />
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={addRow} disabled={data.length >= MAX_ROWS}>
            + Add row
          </Button>
          <Button variant="secondary" size="sm" onClick={addColumn} disabled={columns >= MAX_COLUMNS}>
            + Add column
          </Button>
          <span className="text-xs text-ink/50 dark:text-paper/50">
            Tip: paste tab-separated or multi-line data into any cell to fill the grid. Enter moves down; ↑ ↓ move between rows.
          </span>
        </div>
        {notice && (
          <p role="status" className="text-xs text-ink/70 dark:text-paper/70" data-testid="paste-notice">
            {notice}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-medium text-ink dark:text-paper">Markdown</h2>
            <CopyButton value={markdown} label="Copy" ariaLabel="Copy Markdown table" size="sm" disabled={markdown === ''} />
          </div>
          <textarea
            value={markdown}
            readOnly
            rows={outputRows}
            spellCheck={false}
            wrap="off"
            aria-label="Generated Markdown table"
            placeholder="Fill in some cells to generate the table."
            className="w-full resize-y whitespace-pre rounded-md border border-ink/10 bg-paper p-3 font-mono text-sm text-ink outline-none dark:border-paper/10 dark:bg-ink dark:text-paper"
          />
        </div>

        <div className="flex min-w-0 flex-col gap-1.5">
          <h2 className="text-sm font-medium text-ink dark:text-paper">Preview</h2>
          <div
            className={`min-h-[8rem] w-full overflow-auto rounded-md border border-ink/10 bg-paper p-4 text-sm text-ink dark:border-paper/10 dark:bg-ink dark:text-paper ${PREVIEW_CLASSES}`}
            data-testid="table-preview"
            dangerouslySetInnerHTML={{
              __html: preview.sanitizedHtml || '<p style="opacity:.4">The rendered table appears here.</p>',
            }}
          />
        </div>
      </div>
    </div>
  );
}

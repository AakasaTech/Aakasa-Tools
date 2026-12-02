'use client';

import { useRef, useState } from 'react';
import { Button, Checkbox, CopyButton } from '@aakasa/ui';
import { buildEnvContent, isValidEnvKey, type EnvEntry, type ExampleStyle } from './utils/generateEnvFile';
import { downloadTextFile } from './utils/downloadTextFile';
import { GitignoreReminder, INPUT_CLASS, OutputBlock } from './shared';

type Row = EnvEntry & { id: number };

const INITIAL_ROWS: Row[] = [
  { id: 1, kind: 'section', title: 'App' },
  { id: 2, kind: 'variable', key: 'APP_NAME', value: 'My App', comment: '', keepInExample: false },
  { id: 3, kind: 'variable', key: 'PORT', value: '3000', comment: 'HTTP port', keepInExample: true },
  { id: 4, kind: 'section', title: 'Database' },
  { id: 5, kind: 'variable', key: 'DATABASE_URL', value: 'postgres://user:password@localhost:5432/mydb', comment: '', keepInExample: false },
];

function toEntries(rows: Row[]): EnvEntry[] {
  return rows.map((row): EnvEntry => {
    if (row.kind === 'section') {
      return { kind: 'section', title: row.title };
    }
    return { kind: 'variable', key: row.key, value: row.value, comment: row.comment, keepInExample: row.keepInExample };
  });
}

export function GenerateTab() {
  const nextId = useRef(100);
  const [rows, setRows] = useState<Row[]>(INITIAL_ROWS);
  const [includeExample, setIncludeExample] = useState(true);
  const [exampleStyle, setExampleStyle] = useState<ExampleStyle>('empty');

  const entries = toEntries(rows);
  const envContent = buildEnvContent(entries, false);
  const exampleContent = buildEnvContent(entries, true, { exampleStyle });

  // Count how many times each key is used so duplicates can be flagged on the row.
  const keyCounts = new Map<string, number>();
  for (const row of rows) {
    if (row.kind === 'variable' && row.key.trim() !== '') {
      keyCounts.set(row.key.trim(), (keyCounts.get(row.key.trim()) ?? 0) + 1);
    }
  }

  function newId(): number {
    nextId.current += 1;
    return nextId.current;
  }

  function updateRow(id: number, patch: Partial<Row>) {
    setRows((current) => current.map((row) => (row.id === id ? ({ ...row, ...patch } as Row) : row)));
  }

  function removeRow(id: number) {
    setRows((current) => current.filter((row) => row.id !== id));
  }

  function moveRow(id: number, direction: -1 | 1) {
    setRows((current) => {
      const index = current.findIndex((row) => row.id === id);
      const target = index + direction;
      const item = current[index];
      const swap = current[target];
      if (!item || !swap) {
        return current;
      }
      const copy = [...current];
      copy[index] = swap;
      copy[target] = item;
      return copy;
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        {rows.length === 0 && (
          <p className="text-sm text-ink/40 dark:text-paper/40">No rows yet — add a variable or a section heading below.</p>
        )}
        {rows.map((row, position) => {
          const controls = (
            <div className="flex shrink-0 items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => moveRow(row.id, -1)}
                disabled={position === 0}
                aria-label="Move row up"
              >
                ↑
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => moveRow(row.id, 1)}
                disabled={position === rows.length - 1}
                aria-label="Move row down"
              >
                ↓
              </Button>
              <Button variant="ghost" size="sm" onClick={() => removeRow(row.id)} aria-label="Remove row">
                ✕
              </Button>
            </div>
          );

          if (row.kind === 'section') {
            return (
              <div
                key={row.id}
                className="flex items-center gap-2 rounded-lg border border-dashed border-ink/20 p-3 dark:border-paper/20"
              >
                <span className="font-mono text-sm text-ink/50 dark:text-paper/50"># </span>
                <input
                  type="text"
                  value={row.title}
                  onChange={(event) => updateRow(row.id, { title: event.target.value })}
                  aria-label="Section heading"
                  placeholder="Section name, e.g. API Keys"
                  autoComplete="off"
                  spellCheck={false}
                  className={`${INPUT_CLASS} min-w-0 flex-1`}
                />
                {controls}
              </div>
            );
          }

          const trimmedKey = row.key.trim();
          const keyProblem =
            trimmedKey !== '' && !isValidEnvKey(trimmedKey)
              ? 'Use letters, digits and underscores only, not starting with a digit.'
              : trimmedKey !== '' && (keyCounts.get(trimmedKey) ?? 0) > 1
                ? 'This key is used more than once — the last one wins when the file is loaded.'
                : null;

          return (
            <div key={row.id} className="flex flex-col gap-2 rounded-lg border border-ink/10 p-3 dark:border-paper/10">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 sm:grid-cols-[minmax(0,2fr)_auto_minmax(0,3fr)_auto]">
                <input
                  type="text"
                  value={row.key}
                  onChange={(event) => updateRow(row.id, { key: event.target.value })}
                  aria-label="Variable name"
                  aria-invalid={keyProblem !== null}
                  placeholder="API_KEY"
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  className={`${INPUT_CLASS} order-1 min-w-0 sm:order-none`}
                />
                <span className="hidden font-mono text-sm text-ink/50 dark:text-paper/50 sm:block">=</span>
                <input
                  type="text"
                  value={row.value}
                  onChange={(event) => updateRow(row.id, { value: event.target.value })}
                  aria-label="Value"
                  placeholder="value"
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  className={`${INPUT_CLASS} order-3 col-span-2 min-w-0 sm:order-none sm:col-span-1`}
                />
                <div className="order-2 sm:order-none">{controls}</div>
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <input
                  type="text"
                  value={row.comment ?? ''}
                  onChange={(event) => updateRow(row.id, { comment: event.target.value })}
                  aria-label="Inline comment (optional)"
                  placeholder="Inline comment (optional)"
                  autoComplete="off"
                  spellCheck={false}
                  className={`${INPUT_CLASS} min-w-0 flex-1 text-xs`}
                />
                <Checkbox
                  label="Keep value in .env.example"
                  checked={row.keepInExample ?? false}
                  onChange={(event) => updateRow(row.id, { keepInExample: event.target.checked })}
                />
              </div>
              {keyProblem && (
                <p role="alert" className="text-xs text-danger">
                  {keyProblem}
                </p>
              )}
            </div>
          );
        })}

        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              setRows((current) => [
                ...current,
                { id: newId(), kind: 'variable', key: '', value: '', comment: '', keepInExample: false },
              ])
            }
          >
            + Add variable
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setRows((current) => [...current, { id: newId(), kind: 'section', title: '' }])}
          >
            + Add section heading
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setRows([])} disabled={rows.length === 0}>
            Clear all
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-lg border border-ink/10 p-4 dark:border-paper/10">
        <Checkbox
          label="Also generate a .env.example (same keys, no secret values)"
          checked={includeExample}
          onChange={(event) => setIncludeExample(event.target.checked)}
        />
        {includeExample && (
          <div className="flex flex-wrap items-center gap-2 text-sm text-ink/70 dark:text-paper/70">
            <span>Values in .env.example:</span>
            <Button
              variant={exampleStyle === 'empty' ? 'primary' : 'secondary'}
              size="sm"
              aria-pressed={exampleStyle === 'empty'}
              onClick={() => setExampleStyle('empty')}
            >
              Empty (API_KEY=)
            </Button>
            <Button
              variant={exampleStyle === 'placeholder' ? 'primary' : 'secondary'}
              size="sm"
              aria-pressed={exampleStyle === 'placeholder'}
              onClick={() => setExampleStyle('placeholder')}
            >
              Placeholder (API_KEY=your_api_key_here)
            </Button>
          </div>
        )}
        <p className="text-xs text-ink/50 dark:text-paper/50">
          Values are blanked in .env.example unless you tick &quot;Keep value in .env.example&quot; on a row — only do that
          for non-secret defaults like a port number.
        </p>
      </div>

      <OutputBlock
        title=".env"
        content={envContent}
        emptyText="Add a variable with a name to see the generated file."
        actions={
          <>
            <CopyButton value={envContent} label="Copy .env" ariaLabel="Copy .env content" size="sm" />
            <Button
              variant="secondary"
              size="sm"
              disabled={envContent === ''}
              onClick={() => downloadTextFile('.env', envContent)}
            >
              Download .env
            </Button>
          </>
        }
      />

      {includeExample && (
        <OutputBlock
          title=".env.example"
          content={exampleContent}
          emptyText="Add a variable with a name to see the example file."
          actions={
            <>
              <CopyButton value={exampleContent} label="Copy .env.example" ariaLabel="Copy .env.example content" size="sm" />
              <Button
                variant="secondary"
                size="sm"
                disabled={exampleContent === ''}
                onClick={() => downloadTextFile('.env.example', exampleContent)}
              >
                Download .env.example
              </Button>
            </>
          }
        />
      )}

      <p className="text-xs text-ink/50 dark:text-paper/50">
        Quoting is automatic: plain values (like <span className="font-mono">3000</span>) stay bare, while values with
        spaces, <span className="font-mono">#</span>, <span className="font-mono">$</span>, quotes or other special characters
        are wrapped in quotes so loaders and shells read them correctly.
      </p>

      <GitignoreReminder />
    </div>
  );
}

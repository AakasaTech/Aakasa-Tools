'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, CopyButton } from '@aakasa/ui';
// Variables JSON handling is the JSON Formatter's own logic, not a second validator.
import { formatJson, minifyJson, parseJson, type JsonParseError } from '../json-formatter/utils/jsonFormat';
import {
  formatQuery,
  getErrorContext,
  findUnclosedBrackets,
  getErrorHint,
  minifyQuery,
  SAMPLE_QUERY,
  SAMPLE_VARIABLES,
  type FormatError,
} from './utils/formatGraphQL';

type Mode = 'format' | 'minify';

const DEBOUNCE_MS = 300;

const TEXTAREA_CLASSES =
  'w-full resize-y rounded-md border border-ink/10 bg-paper p-3 font-mono text-sm text-ink outline-none focus:border-accent dark:border-paper/10 dark:bg-ink dark:text-paper';

function useDebounced<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

interface VariablesResult {
  output: string;
  error: JsonParseError | null;
  /** Soft note, e.g. when the JSON is valid but not an object. */
  note: string | null;
}

function processVariables(text: string, mode: Mode): VariablesResult | null {
  if (text.trim() === '') {
    return null;
  }
  const parsed = parseJson(text);
  if (!parsed.success) {
    return { output: '', error: parsed.error, note: null };
  }
  const isObject = typeof parsed.value === 'object' && parsed.value !== null && !Array.isArray(parsed.value);
  return {
    output: mode === 'format' ? formatJson(parsed.value, 2) : minifyJson(parsed.value),
    error: null,
    note: isObject ? null : 'Valid JSON, but GraphQL variables are normally a JSON object like { "id": 1 }.',
  };
}

/** Fallback only: graphql-js normally supplies the character offset itself. */
function offsetFor(text: string, line: number, column: number): number {
  let offset = 0;
  let current = 1;
  for (const match of text.matchAll(/\r\n|\n|\r/g)) {
    if (current >= line) {
      break;
    }
    offset = (match.index ?? 0) + match[0].length;
    current += 1;
  }
  return offset + column - 1;
}

export function GraphQLFormatter() {
  const [query, setQuery] = useState('');
  const [variables, setVariables] = useState('');
  const [mode, setMode] = useState<Mode>('format');
  const queryRef = useRef<HTMLTextAreaElement>(null);

  const debouncedQuery = useDebounced(query, DEBOUNCE_MS);
  const debouncedVariables = useDebounced(variables, DEBOUNCE_MS);
  const isPending = query !== debouncedQuery || variables !== debouncedVariables;

  // `formatQuery` is always run: it is the validator and the source of the
  // line/column error. Minified output is only computed when asked for.
  const formatted = useMemo(() => formatQuery(debouncedQuery), [debouncedQuery]);
  const minified = useMemo(
    () => (mode === 'minify' && !formatted.error ? minifyQuery(debouncedQuery) : null),
    [mode, formatted.error, debouncedQuery],
  );
  const variablesResult = useMemo(() => processVariables(debouncedVariables, mode), [debouncedVariables, mode]);

  const error: FormatError | undefined = formatted.error;
  const output = error ? '' : mode === 'minify' ? (minified?.result ?? '') : formatted.result;
  const droppedComments = formatted.droppedComments ?? 0;
  const hasQuery = debouncedQuery.trim() !== '';
  const context = error && error.line !== undefined && error.column !== undefined ? getErrorContext(debouncedQuery, error.line, error.column) : null;
  const hint = error ? getErrorHint(error.message) : null;
  const unclosed = useMemo(
    () => (error?.message.includes('<EOF>') ? findUnclosedBrackets(debouncedQuery) : []),
    [error, debouncedQuery],
  );

  function jumpToError() {
    const textarea = queryRef.current;
    if (!textarea || !error || error.line === undefined || error.column === undefined) {
      return;
    }
    const offset = error.offset ?? offsetFor(query, error.line, error.column);
    textarea.focus();
    textarea.setSelectionRange(offset, Math.min(offset + 1, query.length));
  }

  function handleDownload() {
    const blob = new Blob([output], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'query.graphql';
    link.click();
    URL.revokeObjectURL(url);
  }

  function loadSample() {
    setQuery(SAMPLE_QUERY);
    setVariables(SAMPLE_VARIABLES);
  }

  const savedPercent =
    mode === 'minify' && output !== '' && debouncedQuery.length > 0
      ? Math.round((1 - output.length / debouncedQuery.length) * 100)
      : null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant={mode === 'format' ? 'primary' : 'secondary'} size="sm" aria-pressed={mode === 'format'} onClick={() => setMode('format')}>
          Format
        </Button>
        <Button variant={mode === 'minify' ? 'primary' : 'secondary'} size="sm" aria-pressed={mode === 'minify'} onClick={() => setMode('minify')}>
          Minify
        </Button>
        <span className="mx-1 hidden h-5 w-px bg-ink/10 sm:block dark:bg-paper/10" aria-hidden="true" />
        <Button variant="ghost" size="sm" onClick={loadSample}>
          Insert sample query
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setQuery('');
            setVariables('');
          }}
          disabled={query === '' && variables === ''}
        >
          Clear
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* ---- Inputs ---- */}
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="graphql-query" className="text-sm font-medium text-ink dark:text-paper">
              GraphQL query, mutation, subscription or fragment
            </label>
            <textarea
              id="graphql-query"
              ref={queryRef}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              rows={16}
              spellCheck={false}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              wrap="off"
              aria-invalid={error !== undefined}
              aria-describedby="graphql-status"
              placeholder={'query GetUser($id: ID!) {\n  user(id: $id) {\n    name\n  }\n}'}
              className={`${TEXTAREA_CLASSES} whitespace-pre`}
            />

            <div id="graphql-status" aria-live="polite" className="flex flex-col gap-2 text-sm">
              {!hasQuery && !isPending && <p className="text-ink/50 dark:text-paper/50">Paste or type a GraphQL document to check and format it.</p>}
              {isPending && query.trim() !== '' && <p className="text-ink/50 dark:text-paper/50">Checking…</p>}
              {!isPending && hasQuery && !error && (
                <p className="text-success" data-testid="graphql-valid">
                  ✓ Valid GraphQL syntax
                </p>
              )}
              {!isPending && error && (
                <div role="alert" className="rounded-md border-y border-r border-l-4 border-l-danger border-ink/10 p-3 dark:border-paper/10" data-testid="graphql-error">
                  <p className="font-medium text-ink dark:text-paper">{error.message}</p>
                  {error.line !== undefined && error.column !== undefined && (
                    <p className="mt-0.5 text-xs text-ink/70 dark:text-paper/70" data-testid="graphql-error-location">
                      Line {error.line}, column {error.column}
                    </p>
                  )}
                  {context && (
                    <pre className="mt-2 overflow-x-auto rounded bg-ink/5 p-2 font-mono text-xs leading-relaxed text-ink dark:bg-paper/10 dark:text-paper" data-testid="graphql-error-context">
                      {context.lines.map((line) => `${String(line.number).padStart(String(error.line).length, ' ')} | ${line.text}\n`).join('')}
                      {`${' '.repeat(String(error.line).length)} | ${(context.lines[context.lines.length - 1]?.text ?? '').slice(0, context.column - 1).replace(/[^\t]/g, ' ')}^`}
                    </pre>
                  )}
                  {unclosed.length > 0 && (
                    <div className="mt-2 text-xs text-ink dark:text-paper" data-testid="graphql-unclosed">
                      <p className="font-medium">Still open at the end of the query (innermost first):</p>
                      <ul className="mt-0.5 list-disc pl-5 font-mono">
                        {unclosed.slice(0, 5).map((bracket) => (
                          <li key={`${bracket.line}:${bracket.column}`}>
                            {bracket.char} opened at line {bracket.line}, column {bracket.column}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {hint && <p className="mt-2 text-xs text-ink/70 dark:text-paper/70">{hint}</p>}
                  {error.line !== undefined && query === debouncedQuery && (
                    <div className="mt-2">
                      <Button variant="secondary" size="sm" onClick={jumpToError}>
                        Jump to error
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>

            <p className="text-xs text-ink/50 dark:text-paper/50">
              This checks <strong>syntax only</strong>. It has no schema, so it cannot tell whether a field, argument or type
              exists in any particular API.
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="graphql-variables" className="text-sm font-medium text-ink dark:text-paper">
              Variables (JSON, optional)
            </label>
            <textarea
              id="graphql-variables"
              value={variables}
              onChange={(event) => setVariables(event.target.value)}
              rows={6}
              spellCheck={false}
              autoComplete="off"
              wrap="off"
              aria-invalid={variablesResult?.error != null}
              placeholder={'{\n  "id": "42"\n}'}
              className={`${TEXTAREA_CLASSES} whitespace-pre`}
            />
            {!isPending && variablesResult?.error && (
              <p role="alert" className="text-sm text-danger" data-testid="variables-error">
                Line {variablesResult.error.line}, column {variablesResult.error.column}: {variablesResult.error.message}
              </p>
            )}
            {!isPending && variablesResult && !variablesResult.error && (
              <p className="text-sm text-success" data-testid="variables-valid">
                ✓ Valid JSON
              </p>
            )}
            {!isPending && variablesResult?.note && <p className="text-xs text-ink/60 dark:text-paper/60">{variablesResult.note}</p>}
          </div>
        </div>

        {/* ---- Outputs ---- */}
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-medium text-ink dark:text-paper">{mode === 'format' ? 'Formatted query' : 'Minified query'}</h2>
              <div className="flex items-center gap-2">
                <CopyButton value={output} label="Copy" ariaLabel="Copy query output" size="sm" disabled={output === ''} />
                <Button variant="secondary" size="sm" onClick={handleDownload} disabled={output === ''}>
                  Download .graphql
                </Button>
              </div>
            </div>
            <textarea
              value={output}
              readOnly
              rows={16}
              spellCheck={false}
              wrap="off"
              aria-label="Query output"
              placeholder={error ? 'Fix the syntax error to see the output.' : 'Output appears here.'}
              className={`${TEXTAREA_CLASSES} whitespace-pre`}
            />
            {savedPercent !== null && (
              <p className="text-xs text-ink/50 dark:text-paper/50">
                {debouncedQuery.length.toLocaleString()} → {output.length.toLocaleString()} characters ({savedPercent >= 0 ? `${savedPercent}% smaller` : `${-savedPercent}% larger`}).
              </p>
            )}
            {!isPending && droppedComments > 0 && (
              <p role="note" className="rounded-md border-y border-r border-l-4 border-l-accent border-ink/10 p-2 text-xs text-ink/80 dark:border-paper/10 dark:text-paper/80" data-testid="comments-note">
                {droppedComments} <span className="font-mono">#</span> comment{droppedComments === 1 ? '' : 's'} {droppedComments === 1 ? 'is' : 'are'} not in the output.
                Comments aren&apos;t part of the parsed query, so GraphQL.js&apos;s formatter drops them — copy them over by hand
                if you need them.
              </p>
            )}
          </div>

          {variablesResult && !variablesResult.error && (
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-medium text-ink dark:text-paper">
                  {mode === 'format' ? 'Formatted variables' : 'Minified variables'}
                </h2>
                <CopyButton value={variablesResult.output} label="Copy" ariaLabel="Copy variables output" size="sm" />
              </div>
              <textarea
                value={variablesResult.output}
                readOnly
                rows={6}
                spellCheck={false}
                wrap="off"
                aria-label="Variables output"
                className={`${TEXTAREA_CLASSES} whitespace-pre`}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

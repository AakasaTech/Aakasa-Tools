'use client';

import { useState } from 'react';
import { Button, CopyButton } from '@aakasa/ui';
import { downloadTextFile } from './utils/downloadTextFile';
import type { ExampleStyle } from './utils/generateEnvFile';
import { buildExampleFromEnvContent, validateEnvContent } from './utils/validateEnvFile';
import { GitignoreReminder, INPUT_CLASS, OutputBlock } from './shared';

const SAMPLE = [
  '# Sample file with a few deliberate problems',
  'APP_NAME=My App',
  'PORT=3000',
  'API_KEY=your_key_here',
  'PORT=8080',
  'DB_PASSWORD="unclosed',
  'SECRET_TOKEN=',
  'BAD LINE',
  '',
].join('\n');

export function ValidateTab() {
  const [content, setContent] = useState('');
  const [exampleStyle, setExampleStyle] = useState<ExampleStyle>('empty');

  const hasContent = content.trim() !== '';
  const result = hasContent ? validateEnvContent(content) : null;
  const errorCount = result ? result.issues.filter((issue) => issue.severity === 'error').length : 0;
  const warningCount = result ? result.issues.length - errorCount : 0;

  const example = hasContent ? buildExampleFromEnvContent(content, exampleStyle) : null;

  const report =
    result === null
      ? ''
      : [
          `${result.variableCount} variable${result.variableCount === 1 ? '' : 's'} · ${errorCount} error${errorCount === 1 ? '' : 's'} · ${warningCount} warning${warningCount === 1 ? '' : 's'}`,
          ...result.issues.map((issue) => `Line ${issue.line} [${issue.severity}] ${issue.message}`),
        ].join('\n');

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="env-validate-input" className="text-sm text-ink/70 dark:text-paper/70">
            Paste your .env file
          </label>
          <div className="flex gap-1.5">
            <Button variant="ghost" size="sm" onClick={() => setContent(SAMPLE)}>
              Insert sample
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setContent('')} disabled={content === ''}>
              Clear
            </Button>
          </div>
        </div>
        <textarea
          id="env-validate-input"
          value={content}
          onChange={(event) => setContent(event.target.value)}
          rows={12}
          spellCheck={false}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          wrap="off"
          placeholder={'# Paste .env content here\nAPI_URL=https://example.com\nPORT=3000'}
          className={`${INPUT_CLASS} w-full resize-y whitespace-pre`}
        />
      </div>

      <div
        role="note"
        className="rounded-lg border-y border-r border-l-4 border-l-accent border-ink/10 p-3 text-sm text-ink dark:border-paper/10 dark:text-paper"
      >
        <p className="font-medium">The placeholder check is a very basic incompleteness check — not a security tool.</p>
        <p className="mt-1 text-ink/80 dark:text-paper/80">
          It only flags values that look unfinished: empty values, or text like <span className="font-mono">changeme</span>,{' '}
          <span className="font-mono">your_key_here</span>, <span className="font-mono">&lt;token&gt;</span> or{' '}
          <span className="font-mono">TODO</span>. It cannot tell whether a value is a real credential, and it does not scan
          for leaked or exposed secrets. A file with no warnings here has not been checked for security in any way.
        </p>
      </div>

      {result === null ? (
        <p className="text-sm text-ink/40 dark:text-paper/40">Paste a .env file above to check it.</p>
      ) : (
        <div className="flex flex-col gap-3" aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-medium text-ink dark:text-paper" data-testid="env-summary">
              {result.variableCount} variable{result.variableCount === 1 ? '' : 's'} · {errorCount} error
              {errorCount === 1 ? '' : 's'} · {warningCount} warning{warningCount === 1 ? '' : 's'}
            </h2>
            <CopyButton value={report} label="Copy issues" ariaLabel="Copy list of issues" size="sm" />
          </div>

          {result.issues.length === 0 ? (
            <p className="rounded-lg border border-ink/10 p-4 text-sm text-ink dark:border-paper/10 dark:text-paper">
              No syntax problems, duplicate keys, or unfinished-looking values found. This is a formatting check only — it
              does not mean the file is free of secrets or safe to share.
            </p>
          ) : (
            <ul className="flex flex-col gap-2" data-testid="env-issues">
              {result.issues.map((issue, position) => (
                <li
                  key={`${issue.line}-${position}`}
                  className={`flex gap-3 rounded-lg border-y border-r border-l-4 border-ink/10 p-3 text-sm dark:border-paper/10 ${
                    issue.severity === 'error' ? 'border-l-danger' : 'border-l-accent'
                  }`}
                >
                  <span className="shrink-0 font-mono text-xs text-ink/60 dark:text-paper/60">Line {issue.line}</span>
                  <span className="text-ink dark:text-paper">
                    <strong className={issue.severity === 'error' ? 'text-danger' : 'text-accent'}>
                      {issue.severity === 'error' ? 'Error' : 'Warning'}:
                    </strong>{' '}
                    {issue.message}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {example && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2 text-sm text-ink/70 dark:text-paper/70">
            <span>.env.example values:</span>
            <Button
              variant={exampleStyle === 'empty' ? 'primary' : 'secondary'}
              size="sm"
              aria-pressed={exampleStyle === 'empty'}
              onClick={() => setExampleStyle('empty')}
            >
              Empty
            </Button>
            <Button
              variant={exampleStyle === 'placeholder' ? 'primary' : 'secondary'}
              size="sm"
              aria-pressed={exampleStyle === 'placeholder'}
              onClick={() => setExampleStyle('placeholder')}
            >
              Placeholder
            </Button>
          </div>
          <OutputBlock
            title=".env.example (made from your file)"
            content={example.content}
            emptyText="Nothing to show yet."
            actions={
              <>
                <CopyButton value={example.content} label="Copy .env.example" ariaLabel="Copy .env.example content" size="sm" />
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={example.content === ''}
                  onClick={() => downloadTextFile('.env.example', example.content)}
                >
                  Download .env.example
                </Button>
                <Button variant="secondary" size="sm" onClick={() => downloadTextFile('.env', content)}>
                  Download .env
                </Button>
              </>
            }
          />
          <p className="text-xs text-ink/50 dark:text-paper/50">
            Every value is removed; key names, comments and blank lines are kept. Comments are copied as written, so glance
            over them before sharing.
            {example.omittedLines.length > 0 &&
              ` Line${example.omittedLines.length === 1 ? '' : 's'} ${example.omittedLines.join(', ')} could not be parsed and ${
                example.omittedLines.length === 1 ? 'was' : 'were'
              } left out.`}
          </p>
        </div>
      )}

      <GitignoreReminder />
    </div>
  );
}

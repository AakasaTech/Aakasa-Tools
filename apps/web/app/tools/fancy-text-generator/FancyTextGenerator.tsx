'use client';

import { useMemo, useState } from 'react';
import { Button, CopyButton } from '@aakasa/ui';
import { FANCY_STYLES, applyTextStyle, getUnstyledCharacters, type FancyStyleId } from './utils/applyStyle';

const SAMPLE_TEXT = 'Hello World';
/** Shown (dimmed) in the gallery while the input is empty, so styles can still be browsed. */
const PLACEHOLDER_PREVIEW = 'Your text here';

export function FancyTextGenerator() {
  const [input, setInput] = useState(SAMPLE_TEXT);
  const [selectedId, setSelectedId] = useState<FancyStyleId>('bold');

  const hasInput = input.length > 0;
  const previewSource = hasInput ? input : PLACEHOLDER_PREVIEW;

  const results = useMemo(
    () => FANCY_STYLES.map((style) => ({ style, output: applyTextStyle(previewSource, style.id) })),
    [previewSource]
  );

  const selected = results.find((result) => result.style.id === selectedId) ?? results[0]!;
  const unstyled = hasInput ? getUnstyledCharacters(input, selected.style.id) : [];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="fancy-text-input" className="text-xs text-ink/50 dark:text-paper/50">
          Your text
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <input
            id="fancy-text-input"
            type="text"
            value={input}
            onChange={(event) => setInput(event.target.value.replace(/[\r\n]+/g, ' '))}
            spellCheck={false}
            autoComplete="off"
            placeholder="Type a name, bio, or caption…"
            className="h-10 min-w-0 flex-1 rounded-md border border-ink/10 bg-paper px-3 text-base text-ink outline-none focus:border-accent dark:border-paper/10 dark:bg-ink dark:text-paper"
          />
          <Button variant="ghost" size="md" onClick={() => setInput(SAMPLE_TEXT)}>
            Sample
          </Button>
          <Button variant="ghost" size="md" onClick={() => setInput('')} disabled={!hasInput}>
            Clear
          </Button>
        </div>
      </div>

      <section aria-label="Selected style" className="flex flex-col gap-3 rounded-md border border-accent bg-accent/5 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-ink/60 dark:text-paper/60">{selected.style.label}</span>
          <CopyButton value={hasInput ? selected.output : ''} disabled={!hasInput} size="md" ariaLabel={`Copy ${selected.style.label} text`} />
        </div>
        <p
          role="img"
          aria-label={`${selected.style.label} style: ${previewSource}`}
          className={`min-h-[3rem] select-all whitespace-pre-wrap break-words text-2xl leading-relaxed text-ink dark:text-paper ${hasInput ? '' : 'opacity-40'}`}
        >
          {selected.output}
        </p>
        {unstyled.length > 0 && (
          <p className="text-xs text-ink/60 dark:text-paper/60">
            This style has no styled form for{' '}
            <span className="font-mono">{unstyled.join(' ')}</span>, so {unstyled.length === 1 ? 'that character is' : 'those characters are'} kept as plain text.
          </p>
        )}
        <p className="text-xs text-ink/60 dark:text-paper/60">
          Styled text is made of look-alike Unicode characters, not real fonts — screen readers may read it poorly, so use it for decoration only.
        </p>
      </section>

      <section aria-label="Style gallery" className="flex flex-col gap-2">
        <h2 className="text-sm font-medium text-ink dark:text-paper">All styles</h2>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {results.map(({ style, output }) => {
            const isSelected = style.id === selected.style.id;
            return (
              <li
                key={style.id}
                className={`flex flex-col rounded-md border transition-colors ${
                  isSelected ? 'border-accent bg-accent/5' : 'border-ink/10 hover:border-ink/30 dark:border-paper/10 dark:hover:border-paper/30'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedId(style.id)}
                  aria-pressed={isSelected}
                  aria-label={`Select ${style.label} style`}
                  className="flex min-h-[5.5rem] flex-1 flex-col gap-1 rounded-t-md p-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <span className="text-xs text-ink/50 dark:text-paper/50">{style.label}</span>
                  <span
                    aria-hidden="true"
                    className={`whitespace-pre-wrap break-words text-lg leading-relaxed text-ink dark:text-paper ${hasInput ? '' : 'opacity-40'}`}
                  >
                    {output}
                  </span>
                </button>
                <div className="flex justify-end px-3 pb-3">
                  <CopyButton value={hasInput ? output : ''} disabled={!hasInput} ariaLabel={`Copy ${style.label} text`} />
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

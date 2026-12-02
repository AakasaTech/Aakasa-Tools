'use client';

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Button, Checkbox, CopyButton } from '@aakasa/ui';
import { MAX_ENTRIES, MAX_WEIGHT, appendEntry, formatEntryLine, parseEntries, removeLine, setLineWeight } from './utils/parseEntries';
import { secureRandomFraction, selectWeightedRandom } from './utils/selectWinner';
import { TAU, calculateSpinAnimation, drawWheelSegments, getTargetAngle, rotationAtProgress } from './utils/wheelRender';
import { getWheelColors } from './utils/wheelColors';

type EntryView = 'paste' | 'list';

interface RevealedWinner {
  name: string;
  /** Winning entry's share of all tickets, as a percentage. */
  chancePercent: number;
}

interface HistoryItem {
  pick: number;
  name: string;
}

const SAMPLE_TEXT = 'Alice\nBob\nCharlie\nDiana\nEvan\nFiona';
/** The list view stays snappy by rendering rows only up to this many entries. */
const MAX_LIST_ROWS = 100;

function formatChance(percent: number): string {
  return percent >= 10 ? percent.toFixed(0) : percent >= 1 ? percent.toFixed(1) : percent.toFixed(2);
}

export function RandomPickerWheel() {
  const [text, setText] = useState(SAMPLE_TEXT);
  const [view, setView] = useState<EntryView>('paste');
  const [removeWinner, setRemoveWinner] = useState(false);
  const [isSpinning, setIsSpinning] = useState(false);
  const [winner, setWinner] = useState<RevealedWinner | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [newName, setNewName] = useState('');
  const [newWeight, setNewWeight] = useState(1);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rotationRef = useRef(0);
  const frameRef = useRef<number | null>(null);

  const parsed = useMemo(() => parseEntries(text), [text]);
  const entries = parsed.entries;
  const colors = useMemo(() => getWheelColors(entries.length), [entries.length]);
  const totalWeight = useMemo(() => entries.reduce((sum, entry) => sum + entry.weight, 0), [entries]);

  // Draw the (static) wheel whenever the entry list changes. Spinning is a
  // rotation of this canvas, so it is not redrawn while spinning.
  useEffect(() => {
    if (canvasRef.current) {
      drawWheelSegments(canvasRef.current, entries, colors);
    }
  }, [entries, colors]);

  useEffect(
    () => () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    },
    []
  );

  /** A user edit to the list. Clears the last announcement, which no longer describes the wheel on screen. */
  function editText(next: string | ((current: string) => string)) {
    setText(next);
    setWinner(null);
  }

  function setCanvasRotation(radians: number) {
    if (canvasRef.current) {
      canvasRef.current.style.transform = `rotate(${radians}rad)`;
    }
  }

  function handleSpin() {
    if (isSpinning || entries.length === 0) return;

    // STEP 1 — the winner is decided here, once, by crypto.getRandomValues,
    // before any animation exists. Nothing below can change who wins.
    const { winnerIndex } = selectWeightedRandom(entries);
    const winningEntry = entries[winnerIndex]!;

    // STEP 2 — pick where inside the winning segment the pointer will rest
    // (also from crypto; kept off the segment edges). This only affects the
    // look of the stop, never the winner.
    const fraction = 0.15 + secureRandomFraction() * 0.7;
    const targetAngle = getTargetAngle(entries, winnerIndex, fraction);

    // STEP 3 — turn the already-known result into a deterministic rotation.
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const startRotation = rotationRef.current;
    const { finalRotation, duration } = calculateSpinAnimation(targetAngle, startRotation, { reducedMotion });

    setWinner(null);
    setIsSpinning(true);

    // STEP 4 — the animation just plays that rotation back; it contains no
    // randomness and reads nothing but the clock.
    const startedAt = performance.now();
    const revealedWinner: RevealedWinner = { name: winningEntry.name, chancePercent: (winningEntry.weight / totalWeight) * 100 };
    const sourceLine = winningEntry.sourceLine;

    const step = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / duration);
      const rotation = rotationAtProgress(startRotation, finalRotation, progress);
      setCanvasRotation(rotation);

      if (progress < 1) {
        frameRef.current = requestAnimationFrame(step);
        return;
      }

      frameRef.current = null;
      if (removeWinner) {
        // The wheel is about to be redrawn without this entry, so start it fresh.
        rotationRef.current = 0;
        setCanvasRotation(0);
        setText((current) => removeLine(current, sourceLine));
      } else {
        rotationRef.current = ((finalRotation % TAU) + TAU) % TAU;
        setCanvasRotation(rotationRef.current);
      }
      setWinner(revealedWinner);
      setHistory((current) => [...current, { pick: current.length + 1, name: revealedWinner.name }]);
      setIsSpinning(false);
    };
    frameRef.current = requestAnimationFrame(step);
  }

  function handleAddEntry(event: FormEvent) {
    event.preventDefault();
    const name = newName.trim();
    if (!name) return;
    editText((current) => appendEntry(current, formatEntryLine(name, newWeight)));
    setNewName('');
    setNewWeight(1);
  }

  function handleChangeWeight(sourceLine: number, value: string) {
    const weight = Math.round(Number(value));
    if (!Number.isFinite(weight)) return;
    editText((current) => setLineWeight(current, sourceLine, Math.min(MAX_WEIGHT, Math.max(1, weight))));
  }

  const historyText = history.map((item) => `${item.pick}. ${item.name}`).join('\n');
  const allDrawn = entries.length === 0 && history.length > 0;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div role="group" aria-label="Entry input mode" className="flex gap-1 rounded-md bg-ink/5 p-1 dark:bg-paper/10">
            <ViewButton active={view === 'paste'} onClick={() => setView('paste')}>
              Paste a list
            </ViewButton>
            <ViewButton active={view === 'list'} onClick={() => setView('list')}>
              Entry by entry
            </ViewButton>
          </div>
          <div className="flex gap-1">
            <Button variant="ghost" size="sm" onClick={() => editText(SAMPLE_TEXT)} disabled={isSpinning}>
              Sample
            </Button>
            <Button variant="ghost" size="sm" onClick={() => editText('')} disabled={isSpinning || !text}>
              Clear
            </Button>
          </div>
        </div>

        {view === 'paste' ? (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="picker-entries" className="text-xs text-ink/50 dark:text-paper/50">
              One entry per line · add &ldquo;x3&rdquo; after a name for 3× the chance
            </label>
            <textarea
              id="picker-entries"
              value={text}
              onChange={(event) => editText(event.target.value)}
              readOnly={isSpinning}
              spellCheck={false}
              placeholder={'Alice x3\nBob\nCharlie'}
              className="h-64 w-full resize-y rounded-md border border-ink/10 bg-paper p-3 font-mono text-sm text-ink outline-none focus:border-accent dark:border-paper/10 dark:bg-ink dark:text-paper"
            />
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <form onSubmit={handleAddEntry} className="flex flex-wrap items-end gap-2">
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <label htmlFor="picker-new-name" className="text-xs text-ink/50 dark:text-paper/50">
                  New entry
                </label>
                <input
                  id="picker-new-name"
                  type="text"
                  value={newName}
                  onChange={(event) => setNewName(event.target.value)}
                  disabled={isSpinning}
                  placeholder="Name"
                  className="h-10 w-full rounded-md border border-ink/10 bg-paper px-3 text-sm text-ink outline-none focus:border-accent disabled:opacity-50 dark:border-paper/10 dark:bg-ink dark:text-paper"
                />
              </div>
              <div className="flex w-20 flex-col gap-1">
                <label htmlFor="picker-new-weight" className="text-xs text-ink/50 dark:text-paper/50">
                  Weight
                </label>
                <input
                  id="picker-new-weight"
                  type="number"
                  min={1}
                  max={MAX_WEIGHT}
                  step={1}
                  value={newWeight}
                  onChange={(event) => {
                    const value = Math.round(Number(event.target.value));
                    if (Number.isFinite(value)) setNewWeight(Math.min(MAX_WEIGHT, Math.max(1, value)));
                  }}
                  disabled={isSpinning}
                  className="h-10 w-full rounded-md border border-ink/10 bg-paper px-2 text-sm text-ink outline-none focus:border-accent disabled:opacity-50 dark:border-paper/10 dark:bg-ink dark:text-paper"
                />
              </div>
              <Button type="submit" size="md" disabled={isSpinning || !newName.trim()}>
                Add
              </Button>
            </form>

            {entries.length === 0 ? (
              <p className="rounded-md border border-dashed border-ink/20 p-4 text-center text-sm text-ink/50 dark:border-paper/20 dark:text-paper/50">
                No entries yet — add one above.
              </p>
            ) : (
              <ul className="flex max-h-64 flex-col gap-1 overflow-y-auto rounded-md border border-ink/10 p-2 dark:border-paper/10">
                {entries.slice(0, MAX_LIST_ROWS).map((entry, index) => (
                  <li key={`${entry.sourceLine}-${entry.name}`} className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="h-3 w-3 shrink-0 rounded-full"
                      style={{ backgroundColor: colors[index % Math.max(colors.length, 1)] }}
                    />
                    <span className="min-w-0 flex-1 truncate text-sm text-ink dark:text-paper" title={entry.name}>
                      {entry.name}
                    </span>
                    <label className="flex items-center gap-1 text-xs text-ink/50 dark:text-paper/50">
                      <span className="sr-only">Weight for {entry.name}</span>
                      <span aria-hidden="true">×</span>
                      <input
                        type="number"
                        min={1}
                        max={MAX_WEIGHT}
                        step={1}
                        value={entry.weight}
                        onChange={(event) => handleChangeWeight(entry.sourceLine, event.target.value)}
                        disabled={isSpinning}
                        className="h-7 w-16 rounded border border-ink/10 bg-paper px-1.5 text-sm text-ink outline-none focus:border-accent disabled:opacity-50 dark:border-paper/10 dark:bg-ink dark:text-paper"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => editText((current) => removeLine(current, entry.sourceLine))}
                      disabled={isSpinning}
                      aria-label={`Remove ${entry.name}`}
                      className="rounded px-1.5 text-lg leading-none text-ink/40 hover:text-danger disabled:opacity-40 dark:text-paper/40"
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {entries.length > MAX_LIST_ROWS && (
              <p className="text-xs text-ink/50 dark:text-paper/50">
                Showing the first {MAX_LIST_ROWS} of {entries.length} entries — use &ldquo;Paste a list&rdquo; to edit the rest.
              </p>
            )}
          </div>
        )}

        {parsed.warnings.length > 0 && (
          <ul role="alert" className="flex flex-col gap-1 rounded-md bg-danger/10 px-3 py-2 text-xs text-danger">
            {parsed.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        )}
        {parsed.truncated && (
          <p role="alert" className="rounded-md bg-danger/10 px-3 py-2 text-xs text-danger">
            Only the first {MAX_ENTRIES} entries are used.
          </p>
        )}

        <div className="flex flex-col gap-2 rounded-md border border-ink/10 p-3 dark:border-paper/10">
          <Checkbox
            label="Remove winner after each pick"
            checked={removeWinner}
            onChange={(event) => setRemoveWinner(event.target.checked)}
            disabled={isSpinning}
          />
          <p className="text-xs text-ink/50 dark:text-paper/50">
            {removeWinner
              ? 'Each winner is taken off the wheel, so every spin draws from who is left — good for 1st, 2nd and 3rd place.'
              : 'Winners stay on the wheel, so every spin is an independent draw — someone can win more than once.'}
          </p>
        </div>
      </div>

      <div className="flex flex-col items-center gap-4">
        <div className="relative w-full max-w-[460px]">
          <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-0 z-10 -translate-x-1/2 -translate-y-1">
            <svg width="36" height="44" viewBox="0 0 36 44">
              <path d="M18 42 L3 4 Q18 -2 33 4 Z" fill="#111827" stroke="#FFFFFF" strokeWidth="3" strokeLinejoin="round" />
            </svg>
          </div>
          <canvas
            ref={canvasRef}
            role="img"
            aria-label={entries.length === 0 ? 'Empty wheel' : `Wheel with ${entries.length} ${entries.length === 1 ? 'entry' : 'entries'}`}
            className="block aspect-square h-auto w-full rounded-full will-change-transform"
          />
        </div>

        <Button size="md" onClick={handleSpin} disabled={isSpinning || entries.length === 0} className="min-w-40">
          {isSpinning ? 'Spinning…' : 'Spin the wheel'}
        </Button>

        <div
          role="status"
          aria-live="polite"
          className="flex min-h-[7rem] w-full flex-col items-center justify-center gap-2 rounded-md border border-ink/10 p-4 text-center dark:border-paper/10"
        >
          {isSpinning ? (
            <p className="text-sm text-ink/50 dark:text-paper/50">Spinning…</p>
          ) : winner ? (
            <>
              <p className="text-xs uppercase tracking-wide text-ink/50 dark:text-paper/50">Winner</p>
              <p className="max-w-full break-words text-3xl font-bold text-accent">{winner.name}</p>
              <p className="text-xs text-ink/50 dark:text-paper/50">
                Had a {formatChance(winner.chancePercent)}% chance{allDrawn ? ' · that was the last entry' : ''}
              </p>
              <CopyButton value={winner.name} label="Copy winner" ariaLabel={`Copy winner ${winner.name}`} />
            </>
          ) : allDrawn ? (
            <p className="text-sm text-ink/60 dark:text-paper/60">Everyone has been drawn. Add more entries to keep going.</p>
          ) : (
            <p className="text-sm text-ink/50 dark:text-paper/50">
              {entries.length === 0 ? 'Add some entries, then spin.' : 'Press “Spin the wheel” to pick a winner.'}
            </p>
          )}
        </div>

        <div className="flex w-full flex-col gap-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-ink dark:text-paper">Spin history</h2>
            <div className="flex items-center gap-1">
              <CopyButton value={historyText} label="Copy list" ariaLabel="Copy spin history" disabled={history.length === 0} />
              <Button variant="ghost" size="sm" onClick={() => setHistory([])} disabled={history.length === 0 || isSpinning}>
                Clear
              </Button>
            </div>
          </div>
          {history.length === 0 ? (
            <p className="text-xs text-ink/50 dark:text-paper/50">Winners will be listed here in the order they were picked.</p>
          ) : (
            <ol className="flex max-h-48 flex-col gap-1 overflow-y-auto rounded-md border border-ink/10 p-2 text-sm dark:border-paper/10">
              {history.map((item) => (
                <li key={item.pick} className="flex gap-2 text-ink dark:text-paper">
                  <span className="w-6 shrink-0 text-right text-ink/40 dark:text-paper/40">{item.pick}.</span>
                  <span className="min-w-0 break-words">{item.name}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}

function ViewButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded px-3 py-1.5 text-sm font-medium transition-colors ${
        active ? 'bg-paper text-ink shadow-sm dark:bg-ink dark:text-paper' : 'text-ink/60 hover:text-ink dark:text-paper/60 dark:hover:text-paper'
      }`}
    >
      {children}
    </button>
  );
}

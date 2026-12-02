'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { Button, CopyButton } from '@aakasa/ui';
import {
  NOTATION_HINT,
  formatNotation,
  getNotationRange,
  isNotationError,
  parseDiceNotation,
  type ParsedNotation,
} from './utils/parseDiceNotation';
import { getPipCells } from './utils/pipLayout';
import { rollDie } from './utils/rollDie';
import { executeRoll, formatRollBreakdown, type RollResult } from './utils/rollNotation';

type Mode = 'quick' | 'notation';

interface HistoryEntry {
  id: number;
  label: string;
  /** Breakdown including the total, e.g. "[4, 5] + 3 = 12". */
  text: string;
}

interface RollView {
  label: string;
  result: RollResult;
}

const QUICK_DICE = [4, 6, 8, 10, 12, 20, 100] as const;
const MAX_QUICK_COUNT = 20;
const ROLL_ANIMATION_MS = 650;
const FLICKER_MS = 70;
const COIN_FLIP_MS = 1500;
const MAX_HISTORY = 100;
const NOTATION_EXAMPLES = ['1d20', '2d6+3', '4d6-1', '3d8+2d4'];
const SAMPLE_NOTATION = '2d6+1d4+3';

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * A made-up, purely visual value for the "tumbling" frames of the roll
 * animation. It is a fixed arithmetic scramble of the frame number — no
 * randomness of any kind — and is thrown away when the real result (already
 * decided by crypto.getRandomValues before the animation starts) appears.
 */
function flickerValue(sides: number, index: number, tick: number): number {
  let hash = Math.imul(tick + 1, 0x9e3779b1) ^ Math.imul(index + 1, 0x85ebca6b);
  hash ^= hash >>> 15;
  hash = Math.imul(hash, 0x2c1b3c6d);
  hash ^= hash >>> 12;
  return ((hash >>> 0) % sides) + 1;
}

/** Runs the short "dice are tumbling" animation, then calls back once it has settled. */
function useRollAnimation() {
  const [rolling, setRolling] = useState(false);
  const [tick, setTick] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clear = useCallback(() => {
    if (intervalRef.current !== null) clearInterval(intervalRef.current);
    if (timeoutRef.current !== null) clearTimeout(timeoutRef.current);
    intervalRef.current = null;
    timeoutRef.current = null;
  }, []);

  useEffect(() => clear, [clear]);

  const start = useCallback(
    (onSettled: () => void) => {
      clear();
      if (prefersReducedMotion()) {
        onSettled();
        return;
      }
      setRolling(true);
      intervalRef.current = setInterval(() => setTick((value) => value + 1), FLICKER_MS);
      timeoutRef.current = setTimeout(() => {
        clear();
        setRolling(false);
        onSettled();
      }, ROLL_ANIMATION_MS);
    },
    [clear]
  );

  return { rolling, tick, start };
}

interface DieFaceProps {
  sides: number;
  value: number;
  index: number;
  rolling: boolean;
  tick: number;
  size?: 'md' | 'sm';
}

/** One die. A d6 shows real pips; every other die shows its number on a coloured tile. */
function DieFace({ sides, value, index, rolling, tick, size = 'md' }: DieFaceProps) {
  const shown = rolling ? flickerValue(sides, index, tick) : value;
  const dimension = size === 'md' ? 'h-16 w-16' : 'h-12 w-12';
  const style: CSSProperties = {
    transform: rolling ? `rotate(${(tick + index) % 2 === 0 ? -9 : 9}deg) scale(1.04)` : `rotate(${((index * 37) % 7) - 3}deg)`,
    transition: 'transform 70ms ease-out',
  };

  if (sides === 6) {
    const pips = getPipCells(shown);
    return (
      <div
        role="img"
        aria-label={`d6 showing ${shown}`}
        data-die="d6"
        data-value={shown}
        style={style}
        className={`${dimension} grid shrink-0 grid-cols-3 grid-rows-3 gap-0 rounded-xl border border-ink/20 bg-white p-2 shadow-md`}
      >
        {Array.from({ length: 9 }, (_, cell) => (
          <span key={cell} className="flex items-center justify-center">
            {pips.includes(cell) && (
              <span
                data-pip={cell}
                className={`rounded-full bg-ink ${size === 'md' ? 'h-2.5 w-2.5' : 'h-2 w-2'}`}
              />
            )}
          </span>
        ))}
      </div>
    );
  }

  const isCritical = !rolling && sides === 20 && value === 20;
  const isFumble = !rolling && sides === 20 && value === 1;
  const digits = String(shown).length;
  return (
    <div
      role="img"
      aria-label={`d${sides} showing ${shown}`}
      data-die={`d${sides}`}
      data-value={shown}
      style={style}
      className={`${dimension} relative flex shrink-0 items-center justify-center rounded-xl bg-accent font-mono font-bold text-white shadow-md ${
        isCritical ? 'ring-4 ring-success' : isFumble ? 'ring-4 ring-danger' : ''
      } ${digits >= 3 ? (size === 'md' ? 'text-lg' : 'text-sm') : size === 'md' ? 'text-2xl' : 'text-lg'}`}
    >
      {shown}
      <span className="absolute bottom-0.5 right-1 text-[9px] font-medium text-white/70">d{sides}</span>
    </div>
  );
}

function ModeButton({ active, onClick, id, panelId, children }: { active: boolean; onClick: () => void; id: string; panelId: string; children: string }) {
  return (
    <button
      type="button"
      role="tab"
      id={id}
      aria-selected={active}
      aria-controls={panelId}
      onClick={onClick}
      className={`rounded px-4 py-1.5 text-sm font-medium transition-colors ${
        active ? 'bg-paper text-ink shadow-sm dark:bg-ink dark:text-paper' : 'text-ink/60 hover:text-ink dark:text-paper/60 dark:hover:text-paper'
      }`}
    >
      {children}
    </button>
  );
}

export function DiceRoller() {
  const [mode, setMode] = useState<Mode>('quick');
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const historyIdRef = useRef(0);
  const animation = useRollAnimation();

  const [diceCount, setDiceCount] = useState(2);
  const [quick, setQuick] = useState<RollView | null>(null);
  const [quickAnnouncement, setQuickAnnouncement] = useState('');

  const [notation, setNotation] = useState(SAMPLE_NOTATION);
  const [notationError, setNotationError] = useState<string | null>(null);
  const [notationRoll, setNotationRoll] = useState<RollView | null>(null);
  const [notationAnnouncement, setNotationAnnouncement] = useState('');

  const addHistory = useCallback((label: string, result: RollResult) => {
    historyIdRef.current += 1;
    const entry: HistoryEntry = { id: historyIdRef.current, label, text: formatRollBreakdown(result) };
    setHistory((current) => [entry, ...current].slice(0, MAX_HISTORY));
  }, []);

  function handleQuickRoll(sides: number) {
    if (animation.rolling) return;
    const parsed: ParsedNotation = { rolls: [{ sides, count: diceCount, sign: 1 }], modifier: 0 };
    // The dice are rolled (crypto) right here, before any animation; the
    // flicker that follows only decorates the wait for this result.
    const result = executeRoll(parsed);
    const label = formatNotation(parsed);
    setQuick({ label, result });
    setQuickAnnouncement('');
    animation.start(() => {
      addHistory(label, result);
      setQuickAnnouncement(`${label}: ${formatRollBreakdown(result)}`);
    });
  }

  function handleNotationRoll(event?: FormEvent) {
    event?.preventDefault();
    if (animation.rolling) return;
    const parsed = parseDiceNotation(notation);
    if (isNotationError(parsed)) {
      setNotationError(parsed.error);
      return;
    }
    setNotationError(null);
    const result = executeRoll(parsed);
    const label = notation.trim().replace(/\s+/g, '') || formatNotation(parsed);
    setNotationRoll({ label, result });
    setNotationAnnouncement('');
    animation.start(() => {
      addHistory(label, result);
      setNotationAnnouncement(`${label}: ${formatRollBreakdown(result)}`);
    });
  }

  const parsedPreview = parseDiceNotation(notation);
  const livePreview = isNotationError(parsedPreview) ? null : parsedPreview;
  const previewRange = livePreview ? getNotationRange(livePreview) : null;
  const historyText = history.map((entry) => `${entry.label}: ${entry.text}`).join('\n');

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-4">
        <div role="tablist" aria-label="Roller mode" className="flex w-fit gap-1 rounded-md bg-ink/5 p-1 dark:bg-paper/10">
          <ModeButton active={mode === 'quick'} onClick={() => setMode('quick')} id="tab-quick" panelId="panel-quick">
            Quick Dice
          </ModeButton>
          <ModeButton active={mode === 'notation'} onClick={() => setMode('notation')} id="tab-notation" panelId="panel-notation">
            Notation Roller
          </ModeButton>
        </div>

        {mode === 'quick' ? (
          <div role="tabpanel" id="panel-quick" aria-labelledby="tab-quick" className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm text-ink/70 dark:text-paper/70">Number of dice</span>
              <div className="flex items-center gap-1">
                <Button
                  variant="secondary"
                  size="sm"
                  aria-label="Fewer dice"
                  onClick={() => setDiceCount((count) => Math.max(1, count - 1))}
                  disabled={diceCount <= 1}
                >
                  −
                </Button>
                <output aria-live="polite" className="w-8 text-center font-mono text-lg font-bold text-ink dark:text-paper">
                  {diceCount}
                </output>
                <Button
                  variant="secondary"
                  size="sm"
                  aria-label="More dice"
                  onClick={() => setDiceCount((count) => Math.min(MAX_QUICK_COUNT, count + 1))}
                  disabled={diceCount >= MAX_QUICK_COUNT}
                >
                  +
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2" role="group" aria-label="Roll dice">
              {QUICK_DICE.map((sides) => (
                <button
                  key={sides}
                  type="button"
                  onClick={() => handleQuickRoll(sides)}
                  disabled={animation.rolling}
                  aria-label={`Roll ${diceCount} d${sides}`}
                  className="h-12 min-w-16 rounded-lg bg-accent px-4 font-mono text-base font-bold text-white shadow-sm transition-colors hover:bg-accent/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  d{sides}
                </button>
              ))}
            </div>

            <div className="flex min-h-[10rem] flex-col gap-3 rounded-md border border-ink/10 p-4 dark:border-paper/10">
              {quick ? (
                <>
                  <div className="flex flex-wrap gap-3" data-testid="quick-dice">
                    {quick.result.terms[0]!.results.map((value, index) => (
                      <DieFace
                        key={index}
                        sides={quick.result.terms[0]!.sides}
                        value={value}
                        index={index}
                        rolling={animation.rolling}
                        tick={animation.tick}
                      />
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm text-ink/70 dark:text-paper/70">
                      {animation.rolling ? (
                        'Rolling…'
                      ) : (
                        <>
                          {quick.label}
                          {quick.result.individualRolls.length > 1 && (
                            <span className="ml-2 font-mono text-ink/50 dark:text-paper/50">[{quick.result.individualRolls.join(' + ')}]</span>
                          )}
                          <span className="ml-3 text-ink/50 dark:text-paper/50">Total</span>{' '}
                          <span data-testid="quick-total" className="text-2xl font-bold text-ink dark:text-paper">
                            {quick.result.total}
                          </span>
                        </>
                      )}
                    </p>
                    <CopyButton
                      value={`${quick.label}: ${formatRollBreakdown(quick.result)}`}
                      label="Copy result"
                      ariaLabel="Copy quick roll result"
                      disabled={animation.rolling}
                    />
                  </div>
                </>
              ) : (
                <p className="m-auto text-sm text-ink/50 dark:text-paper/50">Choose how many dice, then tap a die to roll.</p>
              )}
            </div>
            <div role="status" aria-live="polite" className="sr-only">
              {quickAnnouncement}
            </div>
          </div>
        ) : (
          <div role="tabpanel" id="panel-notation" aria-labelledby="tab-notation" className="flex flex-col gap-4">
            <form onSubmit={handleNotationRoll} className="flex flex-col gap-2">
              <label htmlFor="dice-notation" className="text-xs text-ink/50 dark:text-paper/50">
                Dice notation
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  id="dice-notation"
                  type="text"
                  value={notation}
                  onChange={(event) => {
                    setNotation(event.target.value);
                    setNotationError(null);
                  }}
                  spellCheck={false}
                  autoComplete="off"
                  aria-invalid={notationError !== null}
                  aria-describedby="dice-notation-help"
                  placeholder="2d6+3"
                  className={`h-11 min-w-0 flex-1 rounded-md border bg-paper px-3 font-mono text-base text-ink outline-none focus:border-accent dark:bg-ink dark:text-paper ${
                    notationError ? 'border-danger' : 'border-ink/10 dark:border-paper/10'
                  }`}
                />
                <Button type="submit" size="md" disabled={animation.rolling}>
                  Roll
                </Button>
              </div>
              <div id="dice-notation-help" className="flex flex-col gap-1.5 text-xs text-ink/50 dark:text-paper/50">
                <p>{NOTATION_HINT}</p>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span>Try:</span>
                  {NOTATION_EXAMPLES.map((example) => (
                    <button
                      key={example}
                      type="button"
                      onClick={() => {
                        setNotation(example);
                        setNotationError(null);
                      }}
                      className="rounded bg-ink/5 px-2 py-0.5 font-mono text-ink/70 hover:bg-ink/10 dark:bg-paper/10 dark:text-paper/70 dark:hover:bg-paper/20"
                    >
                      {example}
                    </button>
                  ))}
                </div>
                {livePreview && previewRange && !notationError && (
                  <p>
                    Rolls <span className="font-mono text-ink/70 dark:text-paper/70">{formatNotation(livePreview)}</span>, giving{' '}
                    {previewRange.min} to {previewRange.max}.
                  </p>
                )}
              </div>
              {notationError && (
                <p role="alert" className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">
                  {notationError}
                </p>
              )}
            </form>

            <div className="flex min-h-[10rem] flex-col gap-4 rounded-md border border-ink/10 p-4 dark:border-paper/10">
              {notationRoll ? (
                <>
                  <div className="flex flex-col gap-3" data-testid="notation-terms">
                    {notationRoll.result.terms.map((term, termIndex) => (
                      <div key={termIndex} className="flex flex-col gap-1.5">
                        <p className="text-xs text-ink/50 dark:text-paper/50">
                          <span className="font-mono">
                            {term.sign === -1 ? '− ' : termIndex > 0 ? '+ ' : ''}
                            {term.count}d{term.sides}
                          </span>
                          {!animation.rolling && (
                            <>
                              {' '}
                              → <span className="font-mono text-ink/70 dark:text-paper/70">{term.subtotal}</span>
                              {term.sign === -1 && ' (subtracted)'}
                            </>
                          )}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {term.results.map((value, index) => (
                            <DieFace
                              key={index}
                              sides={term.sides}
                              value={value}
                              index={index + termIndex * 7}
                              rolling={animation.rolling}
                              tick={animation.tick}
                              size={notationRoll.result.individualRolls.length > 12 ? 'sm' : 'md'}
                            />
                          ))}
                        </div>
                      </div>
                    ))}
                    {notationRoll.result.modifier !== 0 && (
                      <p className="text-xs text-ink/50 dark:text-paper/50">
                        Modifier{' '}
                        <span className="font-mono text-ink/70 dark:text-paper/70">
                          {notationRoll.result.modifier > 0 ? '+' : '−'}
                          {Math.abs(notationRoll.result.modifier)}
                        </span>
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink/10 pt-3 dark:border-paper/10">
                    {animation.rolling ? (
                      <p className="text-sm text-ink/70 dark:text-paper/70">Rolling…</p>
                    ) : (
                      <p className="text-sm text-ink/70 dark:text-paper/70">
                        <span className="font-mono">{formatRollBreakdown(notationRoll.result).replace(/ = -?\d+$/, '')}</span>
                        <span className="ml-3 text-ink/50 dark:text-paper/50">Total</span>{' '}
                        <span data-testid="notation-total" className="text-2xl font-bold text-ink dark:text-paper">
                          {notationRoll.result.total}
                        </span>
                      </p>
                    )}
                    <CopyButton
                      value={`${notationRoll.label}: ${formatRollBreakdown(notationRoll.result)}`}
                      label="Copy result"
                      ariaLabel="Copy notation roll result"
                      disabled={animation.rolling}
                    />
                  </div>
                </>
              ) : (
                <p className="m-auto text-sm text-ink/50 dark:text-paper/50">Enter some dice notation and press Roll.</p>
              )}
            </div>
            <div role="status" aria-live="polite" className="sr-only">
              {notationAnnouncement}
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-6">
        <CoinFlip />

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-ink dark:text-paper">Roll history</h2>
            <div className="flex items-center gap-1">
              <CopyButton value={historyText} label="Copy all" ariaLabel="Copy roll history" disabled={history.length === 0} />
              <Button variant="ghost" size="sm" onClick={() => setHistory([])} disabled={history.length === 0}>
                Clear
              </Button>
            </div>
          </div>
          {history.length === 0 ? (
            <p className="text-xs text-ink/50 dark:text-paper/50">Your rolls from either mode will be listed here, newest first.</p>
          ) : (
            <ol className="flex max-h-72 flex-col gap-1 overflow-y-auto rounded-md border border-ink/10 p-2 text-sm dark:border-paper/10">
              {history.map((entry) => (
                <li key={entry.id} className="flex flex-col gap-0.5 border-b border-ink/5 pb-1 last:border-b-0 last:pb-0 dark:border-paper/5">
                  <span className="font-mono text-xs text-ink/50 dark:text-paper/50">{entry.label}</span>
                  <span className="break-words font-mono text-ink dark:text-paper">{entry.text}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}

type CoinFace = 'heads' | 'tails';

function CoinFlip() {
  const [angle, setAngle] = useState(0);
  const [flipping, setFlipping] = useState(false);
  const [instant, setInstant] = useState(false);
  const [result, setResult] = useState<CoinFace | null>(null);
  const [tally, setTally] = useState({ heads: 0, tails: 0 });
  const [recent, setRecent] = useState<CoinFace[]>([]);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timeoutRef.current !== null) clearTimeout(timeoutRef.current);
    },
    []
  );

  function handleFlip() {
    if (flipping) return;

    // The outcome is decided here by crypto.getRandomValues (a fair 1-or-2
    // via rollDie), before the coin moves. The spin below is worked out to
    // end on exactly this face.
    const face: CoinFace = rollDie(2) === 1 ? 'heads' : 'tails';
    const targetAngle = face === 'heads' ? 0 : 180;
    const reduced = prefersReducedMotion();
    const extraTurns = reduced ? 0 : 5 * 360;
    const nextAngle = angle + extraTurns + ((((targetAngle - angle) % 360) + 360) % 360);

    setFlipping(true);
    setResult(null);
    setInstant(reduced);
    setAngle(nextAngle);

    timeoutRef.current = setTimeout(
      () => {
        setFlipping(false);
        setResult(face);
        setTally((current) => ({ ...current, [face]: current[face] + 1 }));
        setRecent((current) => [face, ...current].slice(0, 30));
      },
      reduced ? 0 : COIN_FLIP_MS
    );
  }

  const total = tally.heads + tally.tails;
  const percent = (count: number) => (total === 0 ? '—' : `${((count / total) * 100).toFixed(1)}%`);
  const tallyText = `Heads ${tally.heads}, Tails ${tally.tails} (${total} flips)`;

  const faceStyle: CSSProperties = {
    backfaceVisibility: 'hidden',
    WebkitBackfaceVisibility: 'hidden',
    background: 'radial-gradient(circle at 30% 28%, #fde68a, #f59e0b 58%, #b45309)',
  };

  return (
    <div className="flex flex-col items-center gap-3 rounded-md border border-ink/10 p-4 dark:border-paper/10">
      <h2 className="self-start text-sm font-medium text-ink dark:text-paper">Coin flip</h2>

      <div style={{ perspective: '800px' }} className="h-28 w-28">
        <div
          data-testid="coin"
          data-angle={angle}
          role="img"
          aria-label={result ? `Coin showing ${result}` : 'Coin'}
          style={{
            transformStyle: 'preserve-3d',
            transform: `rotateY(${angle}deg)`,
            transition: instant ? 'none' : `transform ${COIN_FLIP_MS}ms cubic-bezier(0.2, 0.7, 0.25, 1)`,
          }}
          className="relative h-full w-full"
        >
          <div
            data-face="heads"
            style={faceStyle}
            className="absolute inset-0 flex flex-col items-center justify-center rounded-full border-4 border-amber-700/60 text-amber-900 shadow-lg"
          >
            <span className="text-4xl font-black leading-none">H</span>
            <span className="text-[10px] font-semibold uppercase tracking-widest">Heads</span>
          </div>
          <div
            data-face="tails"
            style={{ ...faceStyle, transform: 'rotateY(180deg)' }}
            className="absolute inset-0 flex flex-col items-center justify-center rounded-full border-4 border-amber-700/60 text-amber-900 shadow-lg"
          >
            <span className="text-4xl font-black leading-none">T</span>
            <span className="text-[10px] font-semibold uppercase tracking-widest">Tails</span>
          </div>
        </div>
      </div>

      <Button onClick={handleFlip} disabled={flipping} size="md" className="min-w-32">
        {flipping ? 'Flipping…' : 'Flip coin'}
      </Button>

      <p role="status" aria-live="polite" data-testid="coin-result" className="min-h-[1.75rem] text-xl font-bold text-ink dark:text-paper">
        {result ? (result === 'heads' ? 'Heads' : 'Tails') : ''}
      </p>

      <div className="flex w-full flex-col gap-2">
        <div className="grid grid-cols-2 gap-2 text-center">
          <div className="rounded-md bg-ink/5 p-2 dark:bg-paper/10">
            <p className="text-xs text-ink/50 dark:text-paper/50">Heads</p>
            <p data-testid="heads-count" className="font-mono text-xl font-bold text-ink dark:text-paper">
              {tally.heads}
            </p>
            <p className="text-xs text-ink/50 dark:text-paper/50">{percent(tally.heads)}</p>
          </div>
          <div className="rounded-md bg-ink/5 p-2 dark:bg-paper/10">
            <p className="text-xs text-ink/50 dark:text-paper/50">Tails</p>
            <p data-testid="tails-count" className="font-mono text-xl font-bold text-ink dark:text-paper">
              {tally.tails}
            </p>
            <p className="text-xs text-ink/50 dark:text-paper/50">{percent(tally.tails)}</p>
          </div>
        </div>
        {recent.length > 0 && (
          <div className="flex flex-wrap gap-1" aria-label="Recent flips, newest first">
            {recent.map((face, index) => (
              <span
                key={index}
                className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${
                  face === 'heads' ? 'bg-amber-400 text-amber-900' : 'bg-ink/15 text-ink/70 dark:bg-paper/20 dark:text-paper/70'
                }`}
              >
                {face === 'heads' ? 'H' : 'T'}
              </span>
            ))}
          </div>
        )}
        <div className="flex items-center justify-between">
          <span className="text-xs text-ink/50 dark:text-paper/50">{total} {total === 1 ? 'flip' : 'flips'}</span>
          <div className="flex items-center gap-1">
            <CopyButton value={total > 0 ? tallyText : ''} label="Copy tally" ariaLabel="Copy coin flip tally" disabled={total === 0} />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setTally({ heads: 0, tails: 0 });
                setRecent([]);
                setResult(null);
              }}
              disabled={total === 0 || flipping}
            >
              Reset
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Pure Pomodoro timing and cycle logic. No React, no DOM, no timers.
 */

export type SessionType = 'focus' | 'short-break' | 'long-break';

export const SESSION_LABELS: Record<SessionType, string> = {
  focus: 'Focus',
  'short-break': 'Short Break',
  'long-break': 'Long Break',
};

export interface TimerSettings {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  /** Focus sessions to complete before a long break. */
  sessionsUntilLongBreak: number;
}

export const DEFAULT_SETTINGS: TimerSettings = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  sessionsUntilLongBreak: 4,
};

export const SETTING_LIMITS = {
  focusMinutes: { min: 1, max: 120 },
  shortBreakMinutes: { min: 1, max: 60 },
  longBreakMinutes: { min: 1, max: 120 },
  sessionsUntilLongBreak: { min: 1, max: 12 },
} as const;

/** Rounds to a whole number and keeps it within the setting's allowed range. */
export function clampSetting(key: keyof TimerSettings, value: number): number {
  const { min, max } = SETTING_LIMITS[key];
  if (!Number.isFinite(value)) return DEFAULT_SETTINGS[key];
  return Math.min(max, Math.max(min, Math.round(value)));
}

/**
 * Milliseconds left until `endTimestamp`, never negative.
 *
 * This is deliberately a comparison against the wall clock rather than a
 * counter that is decremented on every timer tick. Browsers throttle (or
 * pause) timers in background tabs, so a counter would silently fall behind;
 * `endTimestamp - now` is correct no matter how many ticks were delayed or
 * skipped, because it is recomputed from the real current time whenever it
 * is read.
 */
export function calculateRemainingTime(endTimestamp: number, now: number = Date.now()): number {
  return Math.max(0, endTimestamp - now);
}

export function getSessionDurationMs(type: SessionType, settings: TimerSettings): number {
  const minutes =
    type === 'focus' ? settings.focusMinutes : type === 'short-break' ? settings.shortBreakMinutes : settings.longBreakMinutes;
  return minutes * 60_000;
}

/**
 * What comes after `currentType` ends.
 *
 * `completedSessions` is the number of focus sessions finished in the
 * current cycle INCLUDING the one that just ended, if it was a focus session.
 * A focus session leads to a long break once that count reaches
 * `sessionsUntilLongBreak`, otherwise to a short break; any break leads back
 * to focus.
 */
export function getNextSessionType(currentType: SessionType, completedSessions: number, sessionsUntilLongBreak: number): SessionType {
  if (currentType !== 'focus') return 'focus';
  const threshold = Math.max(1, sessionsUntilLongBreak);
  return completedSessions >= threshold ? 'long-break' : 'short-break';
}

/** The "Session 2 of 4" style label for the current position in the cycle. */
export function getCycleLabel(type: SessionType, completedInCycle: number, sessionsUntilLongBreak: number): string {
  const total = Math.max(1, sessionsUntilLongBreak);
  if (type === 'focus') return `Session ${Math.min(completedInCycle + 1, total)} of ${total}`;
  if (type === 'short-break') return `${completedInCycle} of ${total} sessions done`;
  return `Cycle complete · ${total} of ${total} sessions`;
}

/**
 * MM:SS for a remaining time. Rounds UP to the next whole second so a fresh
 * 25-minute session reads 25:00 (not 24:59) and the display only reaches
 * 00:00 when the time is really up.
 */
export function formatClock(remainingMs: number): string {
  const totalSeconds = Math.ceil(Math.max(0, remainingMs) / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/** Browser-tab title, e.g. "24:35 - Focus", so the time shows even from another tab. */
export function formatTabTitle(type: SessionType, remainingMs: number, isPaused: boolean): string {
  const base = `${formatClock(remainingMs)} - ${SESSION_LABELS[type]}`;
  return isPaused ? `⏸ ${base}` : base;
}

/** Fraction of the session already elapsed, 0–1. */
export function getElapsedFraction(remainingMs: number, totalMs: number): number {
  if (totalMs <= 0) return 1;
  return Math.min(1, Math.max(0, 1 - remainingMs / totalMs));
}

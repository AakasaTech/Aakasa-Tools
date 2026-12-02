/**
 * TIME CONVENTION (applies to every period in this tool)
 * ------------------------------------------------------
 * The single underlying assumption is: 1 year = 365.25 days, 1 day = 24 h = 86,400 s.
 * That is the usual "Julian year" used when SLA "nines" tables are published,
 * and it averages in leap years (one extra day every four years).
 *
 * Every other period is derived from that one assumption, never from a
 * separately-chosen day count:
 *
 *   day     = 86,400 s                    (24 h)
 *   week    = 7 days        = 604,800 s
 *   year    = 365.25 days   = 31,557,600 s
 *   month   = year / 12     = 30.4375 days = 2,629,800 s   (an *average* month)
 *   quarter = year / 4      = 91.3125 days = 7,889,400 s   (an *average* quarter)
 *
 * Real calendar months are 28–31 days long; "month" here is the average, so
 * 12 months and 4 quarters always add up to exactly one year.
 */

export const SECONDS_PER_MINUTE = 60;
export const SECONDS_PER_HOUR = 3_600;
export const SECONDS_PER_DAY = 86_400;
export const DAYS_PER_YEAR = 365.25;

export const DAY_SECONDS = SECONDS_PER_DAY;
export const WEEK_SECONDS = 7 * DAY_SECONDS;
export const YEAR_SECONDS = DAYS_PER_YEAR * DAY_SECONDS;
export const MONTH_SECONDS = YEAR_SECONDS / 12;
export const QUARTER_SECONDS = YEAR_SECONDS / 4;

export type PeriodKey = 'day' | 'week' | 'month' | 'quarter' | 'year';

export interface PeriodDefinition {
  key: PeriodKey;
  label: string;
  seconds: number;
  /** Length in days under the stated convention, for display. */
  days: number;
}

export const PERIODS: readonly PeriodDefinition[] = [
  { key: 'day', label: 'Day', seconds: DAY_SECONDS, days: DAY_SECONDS / SECONDS_PER_DAY },
  { key: 'week', label: 'Week', seconds: WEEK_SECONDS, days: WEEK_SECONDS / SECONDS_PER_DAY },
  { key: 'month', label: 'Month', seconds: MONTH_SECONDS, days: MONTH_SECONDS / SECONDS_PER_DAY },
  { key: 'quarter', label: 'Quarter', seconds: QUARTER_SECONDS, days: QUARTER_SECONDS / SECONDS_PER_DAY },
  { key: 'year', label: 'Year', seconds: YEAR_SECONDS, days: YEAR_SECONDS / SECONDS_PER_DAY },
];

export function getPeriod(key: PeriodKey): PeriodDefinition {
  const found = PERIODS.find((period) => period.key === key);
  if (!found) {
    throw new Error(`Unknown period: ${key}`);
  }
  return found;
}

/** Rounds away floating-point noise (e.g. 31557.599999999995 -> 31557.6) without hiding real precision. */
function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/**
 * The downtime (in seconds) an SLA of `uptimePercent` permits over a period
 * of `periodSeconds`. Returns NaN for inputs outside the meaningful domain
 * (uptime outside 0–100, or a non-positive / non-finite period).
 */
export function calculateAllowedDowntime(uptimePercent: number, periodSeconds: number): number {
  if (!Number.isFinite(uptimePercent) || !Number.isFinite(periodSeconds)) {
    return Number.NaN;
  }
  if (uptimePercent < 0 || uptimePercent > 100 || periodSeconds <= 0) {
    return Number.NaN;
  }
  // Round the (100 - p) step first: 100 - 99.9 is 0.09999999999999432 in binary floating point.
  const downtimeFractionPercent = roundTo(100 - uptimePercent, 10);
  return roundTo((periodSeconds * downtimeFractionPercent) / 100, 9);
}

/**
 * The uptime percentage that results from `downtimeSeconds` of outage over a
 * period of `periodSeconds`. Returns NaN for negative downtime, downtime longer
 * than the period (uptime cannot be below 0%), or a non-positive period.
 */
export function calculateUptimeFromDowntime(downtimeSeconds: number, periodSeconds: number): number {
  if (!Number.isFinite(downtimeSeconds) || !Number.isFinite(periodSeconds)) {
    return Number.NaN;
  }
  if (downtimeSeconds < 0 || periodSeconds <= 0 || downtimeSeconds > periodSeconds) {
    return Number.NaN;
  }
  return roundTo(100 - (downtimeSeconds / periodSeconds) * 100, 10);
}

/** Trims trailing zeros from a fixed-decimal string: "1.500" -> "1.5", "2.000" -> "2". */
function trimNumber(text: string): string {
  return text.includes('.') ? text.replace(/\.?0+$/, '') : text;
}

/**
 * Human-readable duration: days / hours / minutes / seconds, omitting zero
 * parts, e.g. 31557.6 -> "8h 45m 57.6s", 3600 -> "1h", 0 -> "0s".
 * Seconds keep up to 2 decimals. Sub-second durations switch to ms / µs
 * (e.g. 0.0864 -> "86.4ms") so tiny SLA windows do not collapse to "0s".
 */
export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return '—';
  }
  if (seconds === 0) {
    return '0s';
  }

  if (seconds < 0.9995) {
    const milliseconds = seconds * 1_000;
    if (milliseconds >= 0.9995) {
      return `${trimNumber(Number(milliseconds.toPrecision(3)).toString())}ms`;
    }
    const microseconds = seconds * 1_000_000;
    if (microseconds >= 1) {
      return `${trimNumber(Number(microseconds.toPrecision(3)).toString())}µs`;
    }
    return '<1µs';
  }

  // Work in whole centiseconds so rounding can never produce "60s" or "60m".
  let centiseconds = Math.round(seconds * 100);
  const days = Math.floor(centiseconds / (SECONDS_PER_DAY * 100));
  centiseconds -= days * SECONDS_PER_DAY * 100;
  const hours = Math.floor(centiseconds / (SECONDS_PER_HOUR * 100));
  centiseconds -= hours * SECONDS_PER_HOUR * 100;
  const minutes = Math.floor(centiseconds / (SECONDS_PER_MINUTE * 100));
  centiseconds -= minutes * SECONDS_PER_MINUTE * 100;
  const wholeSeconds = centiseconds / 100;

  const parts: string[] = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  if (wholeSeconds > 0) parts.push(`${trimNumber(wholeSeconds.toFixed(2))}s`);
  return parts.length > 0 ? parts.join(' ') : '0s';
}

/** Formats an uptime percentage with up to `maxDecimals` places, trimming trailing zeros (99.9 -> "99.9"). */
export function formatPercent(percent: number, maxDecimals = 6): string {
  if (!Number.isFinite(percent)) {
    return '—';
  }
  return trimNumber(percent.toFixed(maxDecimals));
}

export interface ParseResult {
  value: number | null;
  error: string | null;
}

/** Parses a user-typed uptime percentage ("99.9" or "99.9%"). Must be a plain number from 0 to 100. */
export function parseUptimeInput(text: string): ParseResult {
  const cleaned = text.trim().replace(/%$/, '').trim();
  if (cleaned === '') {
    return { value: null, error: 'Enter an uptime percentage, e.g. 99.9.' };
  }
  if (!/^\d*\.?\d+$|^\d+\.$/.test(cleaned)) {
    return { value: null, error: 'Uptime must be a plain number, e.g. 99.95.' };
  }
  const value = Number(cleaned);
  if (value < 0 || value > 100) {
    return { value: null, error: 'Uptime must be between 0 and 100.' };
  }
  return { value, error: null };
}

export type DowntimeUnit = 'seconds' | 'minutes' | 'hours' | 'days';

export const DOWNTIME_UNIT_SECONDS: Readonly<Record<DowntimeUnit, number>> = {
  seconds: 1,
  minutes: SECONDS_PER_MINUTE,
  hours: SECONDS_PER_HOUR,
  days: SECONDS_PER_DAY,
};

/** Parses a user-typed non-negative downtime amount and converts it to seconds. */
export function parseDowntimeInput(text: string, unit: DowntimeUnit): ParseResult {
  const cleaned = text.trim();
  if (cleaned === '') {
    return { value: null, error: 'Enter the observed downtime.' };
  }
  if (!/^\d*\.?\d+$|^\d+\.$/.test(cleaned)) {
    return { value: null, error: 'Downtime must be a non-negative number.' };
  }
  const seconds = Number(cleaned) * DOWNTIME_UNIT_SECONDS[unit];
  if (!Number.isFinite(seconds)) {
    return { value: null, error: 'That number is too large.' };
  }
  return { value: seconds, error: null };
}

/** The "nines" shown in the reference table. */
export const STANDARD_NINES: ReadonlyArray<{ percent: number; label: string; nines: string }> = [
  { percent: 99, label: '99%', nines: 'two nines' },
  { percent: 99.9, label: '99.9%', nines: 'three nines' },
  { percent: 99.99, label: '99.99%', nines: 'four nines' },
  { percent: 99.999, label: '99.999%', nines: 'five nines' },
  { percent: 99.9999, label: '99.9999%', nines: 'six nines' },
];

/** The quick-select tiers (the nines plus the common 99.95%). */
export const QUICK_SELECT_TIERS: readonly number[] = [99, 99.9, 99.95, 99.99, 99.999, 99.9999];

/** The highest quick-select tier that an observed uptime still meets, or null if below 99%. */
export function highestTierMet(uptimePercent: number): number | null {
  let met: number | null = null;
  for (const tier of QUICK_SELECT_TIERS) {
    if (uptimePercent >= tier) {
      met = tier;
    }
  }
  return met;
}

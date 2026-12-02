'use client';

import { useState } from 'react';
import { Button, CopyButton } from '@aakasa/ui';
import {
  DAYS_PER_YEAR,
  DOWNTIME_UNIT_SECONDS,
  PERIODS,
  QUICK_SELECT_TIERS,
  STANDARD_NINES,
  YEAR_SECONDS,
  calculateAllowedDowntime,
  calculateUptimeFromDowntime,
  formatDuration,
  formatPercent,
  getPeriod,
  highestTierMet,
  parseDowntimeInput,
  parseUptimeInput,
  type DowntimeUnit,
  type PeriodKey,
} from './utils/slaCalculation';

type Mode = 'forward' | 'reverse';

const INPUT_CLASS =
  'rounded-md border border-ink/15 bg-paper px-3 py-2 font-mono text-sm text-ink dark:border-paper/15 dark:bg-ink dark:text-paper';

function formatDays(days: number): string {
  return `${days} ${days === 1 ? 'day' : 'days'}`;
}

export function SlaCalculator() {
  const [mode, setMode] = useState<Mode>('forward');

  const [targetText, setTargetText] = useState('99.9');

  const [downtimeText, setDowntimeText] = useState('47');
  const [downtimeUnit, setDowntimeUnit] = useState<DowntimeUnit>('minutes');
  const [reversePeriod, setReversePeriod] = useState<PeriodKey>('month');

  const target = parseUptimeInput(targetText);
  const downtime = parseDowntimeInput(downtimeText, downtimeUnit);

  const periodRows =
    target.value === null
      ? []
      : PERIODS.map((period) => ({
          period,
          seconds: calculateAllowedDowntime(target.value as number, period.seconds),
        }));

  const forwardSummary =
    target.value === null
      ? ''
      : [
          `${formatPercent(target.value)}% uptime allows:`,
          ...periodRows.map((row) => `${row.period.label}: ${formatDuration(row.seconds)}`),
          `(1 year = ${DAYS_PER_YEAR} days)`,
        ].join('\n');

  const reversePeriodDef = getPeriod(reversePeriod);
  const reverseUptime =
    downtime.value === null ? Number.NaN : calculateUptimeFromDowntime(downtime.value, reversePeriodDef.seconds);
  const downtimeTooLong = downtime.value !== null && downtime.value > reversePeriodDef.seconds;
  const reverseTier = Number.isNaN(reverseUptime) ? null : highestTierMet(reverseUptime);
  const reverseSummary = Number.isNaN(reverseUptime)
    ? ''
    : `${formatDuration(downtime.value as number)} of downtime over one ${reversePeriodDef.label.toLowerCase()} (${formatDays(reversePeriodDef.days)}) = ${formatPercent(reverseUptime)}% uptime`;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex gap-1.5">
        <Button variant={mode === 'forward' ? 'primary' : 'secondary'} size="sm" onClick={() => setMode('forward')}>
          Uptime → allowed downtime
        </Button>
        <Button variant={mode === 'reverse' ? 'primary' : 'secondary'} size="sm" onClick={() => setMode('reverse')}>
          Downtime → actual uptime
        </Button>
      </div>

      {mode === 'forward' && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <span className="text-sm text-ink/70 dark:text-paper/70">Target uptime</span>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Quick-select uptime targets">
              {QUICK_SELECT_TIERS.map((tier) => {
                const label = `${tier}%`;
                const active = target.value === tier;
                return (
                  <Button
                    key={tier}
                    variant={active ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() => setTargetText(String(tier))}
                    aria-pressed={active}
                  >
                    {label}
                  </Button>
                );
              })}
            </div>
            <label className="flex flex-col gap-1.5 text-sm text-ink/70 dark:text-paper/70">
              Custom uptime percentage
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  inputMode="decimal"
                  value={targetText}
                  onChange={(event) => setTargetText(event.target.value)}
                  aria-invalid={target.error !== null}
                  aria-describedby={target.error ? 'sla-target-error' : undefined}
                  className={`${INPUT_CLASS} w-40`}
                  placeholder="99.95"
                />
                <span className="font-mono text-sm text-ink/60 dark:text-paper/60">%</span>
              </div>
            </label>
            {target.error && (
              <p id="sla-target-error" role="alert" className="text-sm text-danger">
                {target.error}
              </p>
            )}
          </div>

          {target.value !== null && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-sm font-medium text-ink dark:text-paper">
                  Allowed downtime at {formatPercent(target.value)}% uptime
                </h2>
                <CopyButton value={forwardSummary} size="sm" ariaLabel="Copy allowed downtime for every period" />
              </div>
              <div className="flex flex-col gap-1.5 rounded-lg border border-ink/10 p-4 dark:border-paper/10">
                {periodRows.map((row) => (
                  <div key={row.period.key} className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="text-ink/60 dark:text-paper/60">
                      Per {row.period.label.toLowerCase()}{' '}
                      <span className="text-xs text-ink/40 dark:text-paper/40">({formatDays(row.period.days)})</span>
                    </span>
                    <span className="font-mono text-ink dark:text-paper" data-testid={`allowed-${row.period.key}`}>
                      {formatDuration(row.seconds)}
                    </span>
                  </div>
                ))}
              </div>
              {target.value === 100 && (
                <p className="text-xs text-ink/50 dark:text-paper/50">
                  100% uptime allows no downtime at all — no real service can promise that.
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {mode === 'reverse' && (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <label className="flex flex-col gap-1.5 text-sm text-ink/70 dark:text-paper/70">
              Observed downtime
              <input
                type="text"
                inputMode="decimal"
                value={downtimeText}
                onChange={(event) => setDowntimeText(event.target.value)}
                aria-invalid={downtime.error !== null}
                className={INPUT_CLASS}
                placeholder="47"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm text-ink/70 dark:text-paper/70">
              Unit
              <select
                value={downtimeUnit}
                onChange={(event) => setDowntimeUnit(event.target.value as DowntimeUnit)}
                className={INPUT_CLASS}
              >
                {(Object.keys(DOWNTIME_UNIT_SECONDS) as DowntimeUnit[]).map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-sm text-ink/70 dark:text-paper/70">
              Over one…
              <select
                value={reversePeriod}
                onChange={(event) => setReversePeriod(event.target.value as PeriodKey)}
                className={INPUT_CLASS}
              >
                {PERIODS.map((period) => (
                  <option key={period.key} value={period.key}>
                    {period.label} ({formatDays(period.days)})
                  </option>
                ))}
              </select>
            </label>
          </div>

          {downtime.error && (
            <p role="alert" className="text-sm text-danger">
              {downtime.error}
            </p>
          )}
          {downtimeTooLong && (
            <p role="alert" className="text-sm text-danger">
              That is longer than the {reversePeriodDef.label.toLowerCase()} itself ({formatDuration(reversePeriodDef.seconds)}), so
              it cannot be downtime within that period. Pick a longer period or a smaller number.
            </p>
          )}

          {!Number.isNaN(reverseUptime) && (
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-3 rounded-lg border border-ink/10 p-4 dark:border-paper/10">
                <div className="flex flex-col gap-1">
                  <span className="text-xs text-ink/50 dark:text-paper/50">Resulting uptime</span>
                  <span className="font-mono text-2xl text-ink dark:text-paper" data-testid="reverse-uptime">
                    {formatPercent(reverseUptime)}%
                  </span>
                </div>
                <CopyButton value={reverseSummary} size="sm" ariaLabel="Copy resulting uptime" />
              </div>
              <p className="text-sm text-ink/70 dark:text-paper/70" data-testid="reverse-tier">
                {reverseTier === null
                  ? 'This is below the lowest standard tier (99%).'
                  : `This meets a ${reverseTier}% SLA for that period${reverseTier === 99.9999 ? '' : ', but not the next tier up'}.`}
              </p>
              <p className="text-xs text-ink/50 dark:text-paper/50">{reverseSummary}</p>
            </div>
          )}
        </div>
      )}

      <div className="flex flex-col gap-2">
        <h2 className="text-sm font-medium text-ink dark:text-paper">The nines at a glance</h2>
        <div className="overflow-x-auto rounded-lg border border-ink/10 dark:border-paper/10">
          <table className="w-full min-w-[28rem] text-left text-sm">
            <thead>
              <tr className="border-b border-ink/10 text-xs text-ink/60 dark:border-paper/10 dark:text-paper/60">
                <th scope="col" className="px-3 py-2 font-medium">
                  Uptime
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Nines
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Downtime / year
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Downtime / month
                </th>
              </tr>
            </thead>
            <tbody>
              {STANDARD_NINES.map((row) => {
                const highlighted = mode === 'forward' && target.value === row.percent;
                return (
                  <tr
                    key={row.percent}
                    data-testid={`nines-row-${row.percent}`}
                    className={`border-b border-ink/5 last:border-b-0 dark:border-paper/5 ${
                      highlighted ? 'bg-accent/10' : ''
                    }`}
                  >
                    <td className="px-3 py-2 font-mono text-ink dark:text-paper">{row.label}</td>
                    <td className="px-3 py-2 text-ink/60 dark:text-paper/60">{row.nines}</td>
                    <td className="px-3 py-2 font-mono text-ink dark:text-paper">
                      {formatDuration(calculateAllowedDowntime(row.percent, YEAR_SECONDS))}
                    </td>
                    <td className="px-3 py-2 font-mono text-ink dark:text-paper">
                      {formatDuration(calculateAllowedDowntime(row.percent, getPeriod('month').seconds))}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-xs text-ink/50 dark:text-paper/50">
        Time convention: 1 year = {DAYS_PER_YEAR} days (31,557,600 s). Month = 1/12 year = 30.4375 days and quarter = 1/4 year
        = 91.3125 days (averages, not calendar months); week = 7 days; day = 24 hours. Every period is derived from that one
        assumption.
      </p>
    </div>
  );
}

# Claude Code Prompt — Build Tool #96: SLA / Uptime Calculator

Run after tool-shell and tools #1-95 exist. Directly relevant to your own
infrastructure/DevOps work — a genuinely practical tool for anyone
negotiating or monitoring SLA commitments.

---

```
Build the SLA / Uptime Calculator for the Aakasa Toolbox monorepo.

CONTEXT:
- Route: apps/web/app/tools/sla-calculator/
- Uses <ToolShell> and TOOL_REGISTRY as established.
- 100% client-side, pure arithmetic — no library needed. Be precise with
  time-unit math: a year is not exactly 365 days for these purposes in
  every convention (leap years exist), so state clearly which assumption
  is used (365.25 days/year is the common convention for these
  "9's of uptime" tables, or a specific calendar year — pick one, state it
  explicitly, and apply it consistently rather than mixing conventions
  across different calculated periods).
- Design tokens as established.

STEP 1 — Register:
  { slug: 'sla-calculator', title: 'SLA / Uptime Calculator',
    shortDescription: 'Calculate allowed downtime for any SLA uptime percentage, instantly.',
    category: 'calculators', tier: 'free' }

STEP 2 — page.tsx: standard metadata + ToolShell. relatedTools:
['percentage-calculator', 'unit-converter', 'age-calculator']. FAQ
(3-4 Q&A): what SLA uptime percentages mean in practice (the classic
"nines" — 99%, 99.9%, 99.99%, 99.999% — and why each additional nine
represents a dramatically smaller allowed downtime), the time-period
convention used for calculations (state explicitly, per CONTEXT), a
practical note that SLA agreements often define "downtime" with specific
exclusions (scheduled maintenance windows, force majeure, etc.) that this
simple calculator doesn't model — it computes the pure mathematical
allowance, not a specific contract's actual terms, and the privacy note.

STEP 3 — SlaCalculator.tsx:
- Input: target uptime percentage (numeric input, supporting the standard
  "nines" values as quick-select buttons: 99%, 99.9%, 99.95%, 99.99%,
  99.999%, 99.9999% — plus free-text entry for any custom percentage).
- Live-computed allowed DOWNTIME for each of several standard time periods
  simultaneously (not just one at a time — showing daily/weekly/monthly/
  quarterly/yearly allowances together is more useful for reference than
  making the user re-enter the period each time):
  - Per day
  - Per week
  - Per month (state the day-count convention used, e.g. 30.44 days as
    the average month length, or exact calendar months if you want more
    precision — pick one and state it)
  - Per quarter
  - Per year
  Each shown in a human-readable duration format (e.g. "8h 45m 57s" not
  just total seconds), since that's how these figures are actually
  discussed and referenced.
- Reverse mode: given an ACTUAL observed downtime over a period, calculate
  the resulting uptime percentage (e.g. "we had 47 minutes of downtime
  this month, what uptime percentage does that represent?") — a genuinely
  practical real-world use case (checking whether an incident breached an
  SLA commitment) distinct from the forward "what's allowed" calculation.
- A reference table showing the standard nines (99% through 99.999%) and
  their corresponding yearly downtime allowance, always visible as a
  quick-reference alongside the calculator — genuinely useful context.
- CopyButton on the results.

STEP 4 — Logic separation: apps/web/app/tools/sla-calculator/utils/
slaCalculation.ts — calculateAllowedDowntime(uptimePercent: number,
periodSeconds: number): number (seconds of allowed downtime for that
period), calculateUptimeFromDowntime(downtimeSeconds: number,
periodSeconds: number): number (the reverse calculation), and
formatDuration(seconds: number): string (human-readable breakdown into
days/hours/minutes/seconds). Define the period-length constants (day,
week, month, quarter, year in seconds) explicitly and consistently, per
the CONTEXT note on time-convention assumptions, with the assumption
documented in a code comment. Pure, typed, no `any`.

STEP 5 — Verify: registry entry resolves.

After building, tell me:
1. State the exact time-period conventions used (days per month, days per
   year) and confirm they're applied consistently across all period
   calculations (daily/weekly/monthly/quarterly/yearly figures should all
   derive from the same underlying assumptions, not mix different
   day-per-year figures for different periods).
2. Confirm the classic 99.9% yearly downtime figure matches the widely-
   cited reference value (approximately 8.76 hours/year, using the
   365.25-day convention) — state the actual computed value for this
   well-known reference point.
3. Confirm the reverse calculation (downtime → uptime percentage) is
   mathematically consistent with the forward calculation — test by
   taking a forward-calculated downtime allowance and feeding it back
   through the reverse calculation, confirming it returns to the original
   uptime percentage.
```

## Note
**Consistent time-unit conventions matter more than they might seem** for
a tool whose whole purpose is precise reference figures — mixing "30 days
per month" for the monthly calculation with "365 days per year" for the
yearly one produces a monthly-times-12 figure that doesn't cleanly relate
to the yearly figure, which would be a subtle inconsistency a careful user
comparing the two might notice and lose trust over. The 99.9%-yearly
reference check in the closing questions is a good sanity check since it's
a specific, widely-known figure worth confirming the implementation
reproduces.

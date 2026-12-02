# Claude Code Prompt — Build Tool #71: Loan / EMI Calculator

Run after tool-shell and tools #1-70 exist. Standard amortization math with
one genuine correctness trap: monthly rate conversion from an annual rate
is easy to get subtly wrong.

---

```
Build the Loan / EMI Calculator for the Aakasa Toolbox monorepo.

CONTEXT:
- Route: apps/web/app/tools/loan-calculator/
- Uses <ToolShell> and TOOL_REGISTRY as established.
- 100% client-side, pure arithmetic (standard amortization formula) — no
  library needed.
- Design tokens as established.

FRAMING NOTE:
Like Compound Interest Calculator, this produces a mathematical projection
based on user-supplied numbers, not a loan offer or approval. State plainly
this doesn't reflect any specific lender's actual terms, fees, or
approval criteria — it computes payments from the numbers entered, nothing
more.

STEP 1 — Register:
  { slug: 'loan-calculator', title: 'Loan & EMI Calculator',
    shortDescription: 'Calculate loan payments, EMI, and total interest instantly.',
    category: 'calculators', tier: 'free' }

STEP 2 — page.tsx: standard metadata + ToolShell. relatedTools:
['compound-interest-calculator', 'percentage-calculator', 'unit-converter'].
FAQ (3-4 Q&A): what EMI (Equated Monthly Installment) means and how the
standard amortization formula works at a high level, the difference
between the loan's nominal ANNUAL interest rate and the rate actually
applied each month (a genuinely common source of calculation errors —
explain that monthly rate = annual rate ÷ 12, not some other conversion),
a note that real loans may include fees, insurance, or rate changes this
simple calculator doesn't model, and the framing note above stated plainly.

STEP 3 — LoanCalculator.tsx:
- Inputs: loan principal, annual interest rate (%), loan term (years or
  months — a toggle for which unit is more convenient to enter).
- Live-computed results:
  - Monthly payment (EMI)
  - Total amount paid over the loan term
  - Total interest paid
- Amortization schedule (collapsible table): month-by-month breakdown
  showing payment number, principal portion, interest portion, and
  remaining balance — genuinely useful for anyone wanting to see how the
  principal/interest split shifts over the loan's life (more interest
  early, more principal later, a commonly surprising fact worth making
  visible).
- Chart: a simple stacked bar or line chart showing principal vs. interest
  paid over time, or the declining balance curve — visualizing this is
  more illuminating than the table alone for understanding loan structure.
- Extra payment scenario (optional but valuable): let the user add a
  recurring extra monthly payment amount and see the recalculated payoff
  time and interest savings — a genuinely practical "what if I pay more"
  feature people actually want from a loan calculator.
- CopyButton on the summary results.

STEP 4 — Logic separation: apps/web/app/tools/loan-calculator/utils/
loanCalculation.ts — calculateMonthlyPayment(principal, annualRate,
termMonths): number, implementing the standard formula M = P × [r(1+r)^n]
/ [(1+r)^n - 1] where r is the MONTHLY rate (annualRate / 100 / 12), and
generateAmortizationSchedule(principal, annualRate, termMonths,
extraPayment?): ScheduleEntry[], computing the month-by-month breakdown
iteratively (each month: interest = remaining balance × monthly rate,
principal portion = payment - interest, new balance = old balance -
principal portion), which is both correct and naturally handles the
extra-payment scenario by recalculating payoff length as principal
depletes faster. Pure, typed, no `any`.

STEP 5 — Verify: registry entry resolves.

After building, tell me:
1. Confirm the monthly rate conversion is annualRate / 12 (not, for
   instance, a compounded monthly-equivalent rate via (1+annual)^(1/12)-1,
   which is a DIFFERENT and less commonly used convention for standard
   loan amortization) — state which was used and why, since both are
   mathematically defensible in different contexts but standard EMI/loan
   calculators conventionally use the simple division approach.
2. Confirm the amortization schedule's final month leaves a $0.00 (or very
   near, accounting for rounding) remaining balance, not a small positive
   or negative residual — state the actual final balance for a test loan.
3. Confirm the extra-payment scenario correctly shortens the loan term and
   reduces total interest, with a specific before/after comparison stated
   for a test case (e.g. principal $200,000, 5% annual rate, 30-year term,
   with a $200/month extra payment — state the original and new payoff
   time and total interest).
```

## Note
**The monthly-rate conversion convention is the one place two
"reasonable" approaches diverge** — standard amortization/EMI calculators
universally use `annual rate / 12` for the periodic rate, not a
compounded-equivalent monthly rate. Getting this backwards produces
payment figures that are subtly wrong (not dramatically, which makes the
error harder to spot by eyeballing the output) and wouldn't match any
real-world loan calculator or amortization table a user might compare
against.

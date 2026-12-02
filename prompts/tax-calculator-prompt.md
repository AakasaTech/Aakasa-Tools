# Claude Code Prompt — Build Tool #75: Sales Tax Calculator

Run after tool-shell and tools #1-74 exist. Deliberately kept generic and
simple — tax rates and rules vary enormously by jurisdiction, and this tool
should not pretend to know any of them.

---

```
Build the Sales Tax Calculator for the Aakasa Toolbox monorepo.

CONTEXT:
- Route: apps/web/app/tools/tax-calculator/
- Uses <ToolShell> and TOOL_REGISTRY as established.
- 100% client-side, pure arithmetic — no library needed.
- Design tokens as established.

SCOPE NOTE — read before building:
Sales tax, VAT, and GST rates and rules vary enormously by country, region,
and even product category, and change over time. This tool does NOT attempt
to look up or know any jurisdiction's actual current tax rate — it is a
simple calculator where the USER supplies the tax rate themselves (a
number they already know or look up separately), and the tool does the
arithmetic (adding tax to a price, or extracting the tax/pre-tax amount
from a tax-inclusive total). Do not build in ANY hardcoded jurisdiction-
specific rates, do not attempt to guess a rate based on a selected country,
and state this scope limitation plainly and honestly in the FAQ and UI —
this tool is a calculator, not a tax database or tax advice source.

STEP 1 — Register:
  { slug: 'tax-calculator', title: 'Sales Tax & VAT Calculator',
    shortDescription: 'Calculate sales tax, VAT, or GST on any price, instantly.',
    category: 'calculators', tier: 'free' }

STEP 2 — page.tsx: standard metadata + ToolShell. relatedTools:
['percentage-calculator', 'invoice-generator', 'tip-calculator']. FAQ
(3-4 Q&A): what this tool does (adds or extracts a tax amount at a
rate YOU supply — it's arithmetic, not a tax rate lookup service), the
explicit SCOPE NOTE above stated honestly (you'll need to know or look up
your own applicable rate — this tool doesn't know it for you, and rates
vary by location, product type, and change over time), the distinction
between "add tax to a price" (price is pre-tax) and "extract tax from a
total" (given amount already includes tax, back out the pre-tax price and
tax portion) — these are genuinely different, commonly-needed
calculations, and a clear statement that this tool is not tax advice and
users should consult a tax professional or their relevant tax authority
for actual obligations, and the privacy note.

STEP 3 — TaxCalculator.tsx:
Two modes, clearly tabbed:

  MODE A — Add tax to a price:
  - Pre-tax price input, tax rate (%) input.
  - Result: tax amount, total price (pre-tax + tax).

  MODE B — Extract tax from a total:
  - Tax-inclusive total input, tax rate (%) input.
  - Result: pre-tax price (total ÷ (1 + rate/100)), tax amount (total -
    pre-tax price) — this reverse calculation is genuinely useful (e.g.
    "this receipt shows $107.50 total including 7.5% tax, what was the
    price before tax?") and easy to get backwards if implemented naively
    (subtracting the percentage directly from the total instead of
    dividing by (1 + rate) — the same class of error flagged in
    Percentage Calculator's reverse-percentage mode).
- Both modes: multi-item support (optional but practical) — a simple list
  of line items with individual prices, all taxed at the same user-supplied
  rate, with a running subtotal/tax/total — useful for anyone tallying a
  small shopping list or invoice by hand.
- Common rate presets: NOT jurisdiction-specific hardcoded values (per the
  SCOPE NOTE), but generic round-number quick-fill buttons (5%, 7%, 8.5%,
  10%, 15%, 20%) purely as typing shortcuts for common rate values, framed
  neutrally as convenience buttons, not as "this is your local rate."
- CopyButton on the results.

STEP 4 — Logic separation: apps/web/app/tools/tax-calculator/utils/
taxCalculation.ts — addTax(preTaxPrice, ratePercent): { tax: number; total:
number } and extractTax(totalAmount, ratePercent): { preTaxPrice: number;
tax: number }, the latter correctly implemented as totalAmount / (1 +
ratePercent/100) for the pre-tax price, NOT totalAmount - (totalAmount ×
ratePercent/100) which is the common incorrect shortcut. Pure, typed, no
`any`.

STEP 5 — Verify: registry entry resolves.

After building, tell me:
1. Confirm the tax-extraction (Mode B) formula is correct with a worked
   example: a $107.50 tax-inclusive total at a 7.5% rate should extract to
   a $100.00 pre-tax price and $7.50 tax (not $99.44 pre-tax from the
   naive incorrect subtraction approach) — state the actual computed
   values.
2. Confirm no jurisdiction-specific tax rates or country/region selectors
   were added anywhere in the build, per the SCOPE NOTE — state this
   plainly as a explicit negative confirmation.
```

## Note
**Tax extraction (Mode B) has the same reverse-percentage trap flagged in
Percentage Calculator** — subtracting the tax percentage directly from a
tax-inclusive total does not correctly back out the pre-tax price; the
correct approach divides by (1 + rate). This is worth a specific worked-
example check since the error is subtle enough to look plausible without
verification. Equally important: this build's scope discipline (no
hardcoded jurisdiction rates) matters as much as its math, for the same
reason BMI Calculator's scope discipline mattered — an eager
implementation might reasonably think "this would be more useful with a
few pre-set country tax rates," and that's explicitly the kind of feature
creep this tool should avoid, since tax rates are exactly the kind of fact
that goes stale and creates liability if presented as authoritative.

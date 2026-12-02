# Claude Code Prompt — Build Tool #74: Currency Converter

Run after tool-shell and tools #1-73 exist. This is the one tool in the
catalog that genuinely cannot be 100% client-side and stay accurate —
exchange rates change constantly and there's no client-side source of
truth for them. Read the framing note carefully before building.

---

```
Build the Currency Converter for the Aakasa Toolbox monorepo.

CONTEXT:
- Route: apps/web/app/tools/currency-converter/
- Uses <ToolShell> and TOOL_REGISTRY as established.
- HONEST SCOPE NOTE — read before building: exchange rates fluctuate
  constantly and no client-side-only approach can provide current, accurate
  rates (hardcoding rates at build time would go stale immediately and
  mislead users). This tool therefore requires a server-side or third-party
  API call to fetch current rates — similar in spirit to Meta Tag Previewer
  and the optional domain-check in Business Name Generator, but for a
  different reason (data freshness, not CORS). Options, in order of
  preference:
  (a) A minimal API route (apps/web/app/api/exchange-rates/route.ts) that
      fetches current rates from a free/reasonably-priced exchange rate API
      (e.g. exchangerate-api.com, open.er-api.com, or similar — check
      current options and pick one with a workable free tier) on a cache
      with a reasonable TTL (e.g. cache rates for 1-6 hours server-side
      rather than calling the upstream API on every single user request,
      to stay within free-tier limits and keep the tool fast) — this keeps
      the ACTUAL conversion math on the client, with only the rate data
      fetched via your server.
  (b) If you'd rather avoid adding an external API dependency in this pass,
      ship the tool with a clearly-labeled "rates last updated: [static
      date]" using a reasonably current snapshot of rates as static data,// 
      with a PROMINENT, unmissable disclaimer that these are NOT live rates
      and the tool is for rough/illustrative conversion only, not
      financial transactions — this is a legitimate, honest fallback if
      the external-API route feels like too much scope for this pass, but
      it must be disclosed clearly, not quietly presented as if it were
      live data.
  Pick whichever approach given your judgment of scope for this build, but
  do NOT present static/stale rates as if they were current — that's the
  one thing this build must not do either way.
- Design tokens as established.

STEP 1 — Register:
  { slug: 'currency-converter', title: 'Currency Converter',
    shortDescription: 'Convert between currencies instantly.',
    category: 'calculators', tier: 'free' }

STEP 2 — page.tsx: standard metadata + ToolShell. relatedTools:
['unit-converter', 'percentage-calculator', 'invoice-generator']. FAQ
(3-4 Q&A): how exchange rates are sourced and how current they are (state
plainly whichever approach was taken per CONTEXT — live-fetched-and-cached,
or static snapshot with a clear "as of" date), an explicit statement this
is not suitable for financial transactions requiring exact current rates
(e.g. actual currency trading, official conversions) — recommend a bank or
dedicated financial service for that, and this tool is for quick estimates/
budgeting/travel planning, and the privacy note (clarify the rate-fetching,
if implemented, doesn't transmit any user input — only the currency
codes/amounts needed for display, computed client-side).

STEP 3 — CurrencyConverter.tsx:
- Amount input, From-currency and To-currency selectors (searchable
  combobox, reuse the established pattern from Unit Converter/Timestamp
  Converter if factored into packages/ui).
- Swap button.
- Live-computed converted amount as the amount or currencies change (using
  already-fetched/loaded rate data — the actual multiplication is instant
  client-side math, only the RATE data itself needed a network/static
  source).
- Rate display: show the current exchange rate being used (e.g. "1 USD =
  0.92 EUR") and, per CONTEXT, either a "rates updated [timestamp]" note
  (if live-fetched) or a clear "static snapshot as of [date], for
  illustrative purposes only" disclaimer (if static) — this must be
  visible near the converter itself, not just in the FAQ.
- Common currency quick-select (a handful of frequently-used currencies as
  quick-pick buttons — USD, EUR, GBP, and a few others relevant to likely
  users, e.g. LKR/INR given Aakasa Digital's context) alongside the full
  searchable list.
- A small historical-context caveat (not a chart, just a sentence) noting
  exchange rates can move significantly and this tool reflects a single
  point in time, not a live trading feed.

STEP 4 — Logic separation: apps/web/app/tools/currency-converter/utils/
currencyConvert.ts — convertCurrency(amount: number, rate: number): number
(trivial, the actual math), plus, if the live-fetch approach was taken,
apps/web/app/api/exchange-rates/route.ts implementing the cached-fetch
described in CONTEXT with a sensible TTL and graceful fallback (if the
upstream API is unreachable, serve the last successfully cached rates with
a note they may be stale, rather than the tool breaking entirely).

STEP 5 — Verify: registry entry resolves.

After building, tell me:
1. State explicitly which approach was taken (live-fetched-and-cached API
   route, or static snapshot) and why, given the scope tradeoff described
   in CONTEXT.
2. If live-fetched: confirm the caching TTL and behavior when the upstream
   API is unreachable (does it fail gracefully with last-known rates, or
   break the tool entirely?).
3. If static: confirm the "not live data" disclaimer is genuinely prominent
   in the UI (describe exactly where/how it's shown) rather than a small
   easily-missed caption, since presenting stale rates as current would be
   actively misleading for a tool like this.
```

## Note
**This is the one tool where "100% client-side" genuinely isn't achievable
without sacrificing honesty** — exchange rates are external, time-sensitive
facts with no client-side source of truth, unlike every prior tool where
the "no server" principle was a real, achievable design choice. The
critical requirement either way is that whatever data-freshness tradeoff is
made, it's disclosed honestly and prominently, not hidden — presenting
stale conversion rates as if they were current is the one outcome this
build must avoid regardless of which technical approach is chosen.

# Claude Code Prompt — Build Tool #81: Number Base Converter

Run after tool-shell and tools #1-80 exist. This begins the final batch
(#81-100) — the original 100-tool brainstorm (minus PDF tools, built
separately) is now fully covered, so this batch adds new, genuinely useful
tools rounding out the toolbox, leaning into developer/infra utilities and
a few fast, fun ones.

---

```
Build the Number Base Converter for the Aakasa Toolbox monorepo.

CONTEXT:
- Route: apps/web/app/tools/number-base-converter/
- Uses <ToolShell> and TOOL_REGISTRY as established.
- 100% client-side. Use native BigInt for conversions (not Number) so this
  tool correctly handles values beyond JavaScript's safe integer range
  (2^53) — a plain Number-based implementation silently loses precision on
  large binary/hex inputs, which is a common real need for this kind of
  tool (e.g. converting a 64-bit hex value). BigInt's native .toString(radix)
  and parsing support bases up to 36 directly.
- Design tokens as established. Values in font-mono.

STEP 1 — Register:
  { slug: 'number-base-converter', title: 'Number Base Converter',
    shortDescription: 'Convert numbers between binary, octal, decimal, and hexadecimal, instantly.',
    category: 'developer', tier: 'free' }

STEP 2 — page.tsx: standard metadata + ToolShell. relatedTools:
['uuid-hash-generator', 'timestamp-converter', 'ip-subnet-calculator']
(drop unregistered — ip-subnet-calculator is likely built later in this
batch). FAQ (3-4 Q&A): what each base represents and common uses (binary
for low-level bit operations, hex for memory addresses/colors, octal for
Unix file permissions), a note that this tool uses BigInt to correctly
handle values larger than JavaScript's normal safe integer limit, and the
privacy note.

STEP 3 — NumberBaseConverter.tsx:
- Four synced input fields: Binary, Octal, Decimal, Hexadecimal — editing
  ANY one live-updates all the others (same "edit any field" pattern
  established in Unit Converter/Color Converter).
- Input validation per field (reject characters invalid for that base,
  e.g. '2' in a binary field) with a clear inline error rather than
  silently truncating or misparsing.
- Custom base support (optional, bonus): a fifth field letting the user
  specify an arbitrary base from 2-36 and see the value in that base too.
- Bitwise operations panel (a genuinely useful addition for this
  audience): given the current value, show it with a configurable bit
  width (8/16/32/64-bit) and let the user toggle individual bits directly
  in a visual bit-grid (click a bit to flip it, value updates live) — a
  nice hands-on way to understand binary representation, not just convert
  between formats.
- Negative number handling: support two's-complement representation for
  negative values at a chosen bit width, clearly labeled.
- CopyButton per field.

STEP 4 — Logic separation: apps/web/app/tools/number-base-converter/utils/
baseConvert.ts — convertBase(value: string, fromBase: number, toBase:
number): { result: string; error?: string }, using BigInt throughout (per
CONTEXT), plus toTwosComplement(value: bigint, bitWidth: number): string
for negative-number handling. Pure, typed, no `any`.

STEP 5 — Verify: registry entry resolves.

After building, tell me:
1. Confirm BigInt (not Number) was used throughout — test with a value
   large enough to exceed Number.MAX_SAFE_INTEGER (e.g. a 20-digit hex
   value) and confirm all base conversions remain precise, not rounded.
2. Confirm the bit-toggle grid correctly updates the decimal/hex/etc.
   values when a bit is flipped, and vice versa.
```

## Note
**BigInt vs. Number is the one correctness trap** — a naive
`parseInt(value, base).toString(newBase)` implementation silently loses
precision on large inputs because it round-trips through a 64-bit float,
not an arbitrary-precision integer. Worth specifically testing with a large
value that would expose this, since small test values (under 2^53) would
pass either way and mask the bug.

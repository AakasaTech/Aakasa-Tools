# Claude Code Prompt — Build Tool #90: Aspect Ratio Calculator

Run after tool-shell and tools #1-89 exist. Simple, fast, genuinely useful
calculator — closes a natural gap alongside DPI Calculator and Unit
Converter.

---

```
Build the Aspect Ratio Calculator for the Aakasa Toolbox monorepo.

CONTEXT:
- Route: apps/web/app/tools/aspect-ratio-calculator/
- Uses <ToolShell> and TOOL_REGISTRY as established.
- 100% client-side, pure arithmetic (greatest common divisor + ratio
  scaling) — no library needed.
- Design tokens as established.

STEP 1 — Register:
  { slug: 'aspect-ratio-calculator', title: 'Aspect Ratio Calculator',
    shortDescription: 'Calculate and convert aspect ratios and dimensions instantly.',
    category: 'calculators', tier: 'free' }

STEP 2 — page.tsx: standard metadata + ToolShell. relatedTools:
['dpi-calculator', 'image-resizer', 'unit-converter']. FAQ (3-4 Q&A): what
an aspect ratio is and common examples (16:9 for widescreen video, 4:3 for
older displays, 1:1 for square social posts), how the calculator's two
main modes work (per Step 3), and the privacy note.

STEP 3 — AspectRatioCalculator.tsx:
Two modes, tabbed:

  MODE A — Calculate dimensions from a ratio:
  - Ratio input (e.g. "16:9"), plus EITHER a target width OR target height
    — computes the other dimension to match the ratio exactly.
  - Common ratio presets (16:9, 4:3, 1:1, 21:9, 9:16 for vertical/mobile,
    3:2, 5:4) as quick-fill buttons.

  MODE B — Calculate the ratio from dimensions:
  - Width + height inputs — computes and displays the simplified ratio
    (e.g. 1920×1080 → 16:9), using correct GCD-based simplification, not
    an approximation or a lookup against only the common presets (a
    non-standard resolution should still get a correctly simplified exact
    ratio, e.g. 1920×1200 → 8:5, not incorrectly forced to the nearest
    "common" ratio).
  - Shows the decimal ratio too (e.g. 1.778) alongside the simplified
    integer ratio, since both forms are useful in different contexts.
  - Nearest common ratio: additionally show which well-known standard
    ratio (16:9, 4:3, etc.) the input is closest to, if it doesn't exactly
    match one — useful context without pretending an exact match when
    there isn't one.

- Both modes: a live visual preview showing a rectangle at the current
  ratio/dimensions (scaled to fit the display, not rendered at actual
  pixel size for large values) — genuinely helpful for visualizing what a
  given ratio actually looks like.
- CopyButton on results.

STEP 4 — Logic separation: apps/web/app/tools/aspect-ratio-calculator/
utils/aspectRatioCalc.ts — gcd(a: number, b: number): number (standard
Euclidean algorithm), simplifyRatio(width: number, height: number): {
  ratioWidth: number; ratioHeight: number; decimal: number },
calculateDimensionFromRatio(ratioWidth: number, ratioHeight: number,
knownDimension: number, knownIsWidth: boolean): number, and
findNearestCommonRatio(decimal: number): { ratio: string; difference:
number }. Pure, typed, no `any`.

STEP 5 — Verify: registry entry resolves.

After building, tell me:
1. Confirm ratio simplification uses genuine GCD-based reduction, not a
   lookup-table approximation — test with a non-standard resolution (e.g.
   2560×1600) and confirm it correctly simplifies to its exact mathematical
   ratio (8:5), not rounded to a nearby common ratio like 16:9.
2. Confirm dimension calculation from a ratio produces exact integer
   results where possible, and sensible rounding (stated clearly, e.g.
   rounded to the nearest whole pixel) where the ratio doesn't divide
   evenly into the target dimension.
```

## Note
This is a low-risk, straightforward build — the one thing worth confirming
is that ratio simplification uses real GCD-based math rather than snapping
to the nearest well-known preset, since a tool that silently "corrects" an
unusual but valid resolution's ratio to the nearest common one would give
technically wrong answers for anyone working with non-standard dimensions
(a real and common need, e.g. custom print sizes or non-standard camera
sensor ratios).

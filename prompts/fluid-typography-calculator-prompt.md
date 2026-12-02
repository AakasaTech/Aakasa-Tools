# Claude Code Prompt — Build Tool #89: Fluid Typography Calculator

Run after tool-shell and tools #1-88 exist. Focused, genuinely valuable
tool for the toolbox's designer/developer audience — generates a CSS
clamp() expression for responsive font scaling.

---

```
Build the Fluid Typography Calculator for the Aakasa Toolbox monorepo.

CONTEXT:
- Route: apps/web/app/tools/fluid-typography-calculator/
- Uses <ToolShell> and TOOL_REGISTRY as established.
- 100% client-side, pure CSS math — no library needed. The core computation
  is deriving a `clamp(MIN, PREFERRED, MAX)` CSS value where PREFERRED is a
  linear function of viewport width (typically expressed in vw units plus
  a rem offset) that interpolates between a minimum font size at a minimum
  viewport width and a maximum font size at a maximum viewport width — this
  is a well-established, documented technique (often called "fluid
  typography" or referencing tools like utopia.fyi's approach) with a
  specific, correct formula worth implementing precisely.
- Design tokens as established.

STEP 1 — Register:
  { slug: 'fluid-typography-calculator', title: 'Fluid Typography Calculator',
    shortDescription: 'Generate responsive CSS clamp() font sizes that scale smoothly with viewport width.',
    category: 'color-design', tier: 'free' }

STEP 2 — page.tsx: standard metadata + ToolShell. relatedTools:
['flexbox-grid-playground', 'css-gradient-generator', 'font-pairing']. FAQ
(3-4 Q&A): what fluid typography is and why clamp() is used for it (font
size scales smoothly between a minimum and maximum viewport width, rather
than jumping abruptly at fixed breakpoints — a single clamp() declaration
replaces what would otherwise need several media queries), how the
underlying linear-interpolation math works at a high level, browser
support for clamp() (very broad in modern browsers, brief reassurance),
and the privacy note.

STEP 3 — FluidTypographyCalculator.tsx:
- Inputs: minimum font size (at minimum viewport width), maximum font size
  (at maximum viewport width), minimum viewport width, maximum viewport
  width — with a unit toggle (px/rem) for the font sizes, since both
  conventions are common and this tool should support whichever the user
  is working in, correctly converting to consistent units internally for
  the calculation.
- Live-generated CSS clamp() output (font-mono), e.g.
  `font-size: clamp(1rem, 0.5rem + 2vw, 2rem);` — the exact correct
  formula, not an approximation.
- Live visual preview: a sample text element whose font size actually
  updates as the user resizes their browser window (or, since resizing the
  actual browser window mid-tool-use is awkward, a draggable "viewport
  width" slider directly in the UI that resizes a bounded preview
  container, showing the text scale in real time as if the viewport were
  that width) — this is the most convincing way to demonstrate the clamp()
  value is actually correct, beyond just trusting the generated string.
- Multi-size scale generator (a valuable extension): given a base fluid
  size, generate a full type scale (e.g. small/body/h3/h2/h1/display) each
  with its own appropriately-scaled clamp() values based on a chosen scale
  ratio (e.g. 1.25, 1.333, 1.5 — common typographic scale ratios) — output
  as a complete set of CSS custom properties or Tailwind-style scale
  values, genuinely useful for setting up a whole design system's type
  scale in one pass rather than one size at a time.
- CopyButton on individual clamp() values and on the full multi-size scale
  output.

STEP 4 — Logic separation: apps/web/app/tools/fluid-typography-calculator/
utils/fluidTypeCalc.ts — calculateClamp(minSizePx: number, maxSizePx:
number, minViewportPx: number, maxViewportPx: number): { css: string; 
  slope: number; yIntercept: number }, implementing the standard formula:
  slope = (maxSize - minSize) / (maxViewport - minViewport), then the
  preferred value = minSize - (slope * minViewport) [as a rem offset] +
  (slope * 100)vw — converting correctly between px and rem (assuming a
  16px root font size, the standard default, and noting this assumption
  explicitly since it affects rem-based calculations) and formatting the
  clamp() string with reasonable precision (not excessive decimal places).
  Also generateTypeScale(baseSizePx, ratio, steps, viewport bounds):
  ScaleEntry[] for the multi-size feature. Pure, typed, no `any`.

STEP 5 — Verify: registry entry resolves.

After building, tell me:
1. Confirm the generated clamp() formula is mathematically correct by
   checking it evaluates to exactly the specified minimum size at the
   minimum viewport width and exactly the maximum size at the maximum
   viewport width (state the actual computed values at both boundary
   points for a test case) — this is the definitive check that the slope/
   intercept math was implemented correctly, not just "looks like a
   plausible clamp() string."
2. Confirm the draggable viewport-width preview slider correctly shows the
   text scaling smoothly and matches the mathematically expected size at a
   few sample viewport widths (e.g. check the size at the midpoint between
   min and max viewport width against the expected linearly-interpolated
   value).
3. State the assumed root font size (16px) used for rem conversions and
   confirm it's noted in the tool's documentation/FAQ.
```

## Note
**The clamp() formula's correctness is precisely checkable at its two
boundary conditions** — a correct implementation must evaluate to exactly
the specified min size at the min viewport and exactly the max size at the
max viewport; any deviation at those exact boundaries indicates a formula
error (likely in the slope calculation or px-to-rem conversion), which is
worth confirming numerically rather than only eyeballing whether the
preview "looks like it's scaling."

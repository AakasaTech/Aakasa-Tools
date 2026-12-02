# Claude Code Prompt — Build Tool #91: Word Cloud Generator

Run after tool-shell and tools #1-90 exist. Visual, shareable tool —
genuinely popular category, with real algorithmic work in avoiding
overlapping words during layout.

---

```
Build the Word Cloud Generator for the Aakasa Toolbox monorepo.

CONTEXT:
- Route: apps/web/app/tools/word-cloud-generator/
- Uses <ToolShell> and TOOL_REGISTRY as established.
- Check apps/web/app/tools/word-counter/utils/textStats.ts first — reuse
  its getKeywordDensity/stop-word-filtering logic as the basis for word
  frequency extraction rather than reimplementing.
- 100% client-side. Use the `d3-cloud` npm package (a well-established
  layout algorithm specifically for word-cloud placement — install with
  `npm install d3-cloud @types/d3-cloud`) for the actual non-overlapping
  spiral-placement layout algorithm, rendering the result to Canvas or SVG
  — do not hand-roll word-cloud collision detection/placement, since
  d3-cloud's spiral-placement algorithm is the standard, well-tested
  solution to a genuinely non-trivial 2D packing problem.
- Import color utilities from packages/color-utils for color scheme
  options.
- Design tokens as established.

STEP 1 — Register:
  { slug: 'word-cloud-generator', title: 'Word Cloud Generator',
    shortDescription: 'Turn any text into a visual word cloud, free.',
    category: 'text-writing', tier: 'free' }

STEP 2 — page.tsx: standard metadata + ToolShell. relatedTools:
['word-counter', 'readability-analyzer', 'color-palette']. FAQ (3-4 Q&A):
how word frequency determines size (more frequent words render larger),
how stop words are handled (common words like "the," "a," "is" are
excluded by default so the cloud reflects meaningful content, consistent
with Word Counter's existing keyword-density feature), export options,
and the privacy note.

STEP 3 — WordCloudGenerator.tsx:
- Input: text textarea (font-mono) OR file upload (.txt) for longer
  documents.
- Options:
  - Stop-word filtering toggle (default ON, reusing word-counter's
    existing stop-word list).
  - Case sensitivity toggle for word counting (default OFF — "Word" and
    "word" counted together).
  - Max words to display (e.g. top 50-150, a slider — too many words
    makes the cloud unreadable, worth a sensible cap).
  - Color scheme: a few curated palette options (monochrome/single-hue
    shades, a duotone pair, or a fuller multi-color scheme) — reuse Color
    Palette Generator's harmony logic if convenient, otherwise a few
    hand-picked palette presets are sufficient scope here.
  - Font family (a small curated set, could reuse Font Pairing
    Previewer's catalog if convenient).
  - Layout shape: rectangular (default) vs. a rough circular/elliptical
    boundary (d3-cloud supports a shape function for this) — a nice visual
    variety option.
  - Word orientation: horizontal only (simpler, more readable) vs. mixed
    horizontal/vertical (more visually dynamic, standard word-cloud
    aesthetic) — expose as a toggle.
- Live-rendered word cloud (Canvas or SVG per d3-cloud's output, sized
  reasonably for on-screen display).
- Regenerate/reshuffle button (word-cloud layout algorithms are
  probabilistic/order-dependent in their placement attempts, so
  regenerating with the same words can produce a visually different valid
  layout — a "shuffle" option is a nice way to let users pick a
  composition they like).
- Export: Download as PNG (rasterized at a higher resolution than the
  on-screen preview for print/sharing quality) and Download as SVG (if
  rendered via SVG, offering genuine vector export).

STEP 4 — Logic separation: apps/web/app/tools/word-cloud-generator/utils/:
- extractWordFrequencies.ts — thin wrapper reusing word-counter's
  getKeywordDensity or equivalent logic, adapted for this tool's larger
  max-word-count needs (word-counter's version was built for a "top 10"
  display, confirm it generalizes to "top 150" without modification, or
  extend it if needed rather than duplicating the core frequency-counting
  logic).
- renderWordCloud.ts — a thin typed wrapper around d3-cloud's layout API,
  configuring it with the options above and rendering the resulting
  positioned words to Canvas/SVG.

STEP 5 — Verify: registry entry resolves.

After building, tell me:
1. Confirm word frequency extraction was reused/extended from word-
   counter's existing logic rather than reimplemented from scratch.
2. Confirm d3-cloud's layout genuinely avoids word overlap at a
   realistic word count (e.g. 100+ words) — describe what was observed,
   since layout algorithms like this can occasionally fail to place every
   word within reasonable bounds/attempts, and confirm the tool handles a
   word that couldn't be placed (e.g. by dropping it gracefully with a
   note, rather than crashing or rendering it overlapping another word).
3. Confirm both PNG and SVG export produce genuinely usable output at a
   higher resolution than the on-screen preview.
```

## Note
**Word-overlap avoidance is d3-cloud's whole job, but worth verifying it
was actually wired up correctly** — a naive integration might render
words at their computed positions without properly respecting the
library's collision-detection results, or might not handle the case where
the algorithm can't fit every requested word within its layout bounds
(which does happen, especially with many long, similarly-frequent words).
Confirming graceful handling of that edge case, rather than assuming it
never occurs, is worth the explicit check.

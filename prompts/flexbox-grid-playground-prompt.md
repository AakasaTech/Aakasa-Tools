# Claude Code Prompt — Build Tool #80: CSS Flexbox & Grid Playground

Run after tool-shell and tools #1-79 exist. Closes out this batch — the
most interactive/educational tool in the Color & Design category, similar
interaction complexity to Screenshot Annotator but for CSS layout
properties rather than image annotation.

---

```
Build the CSS Flexbox & Grid Playground for the Aakasa Toolbox monorepo.

CONTEXT:
- Route: apps/web/app/tools/flexbox-grid-playground/
- Uses <ToolShell> and TOOL_REGISTRY as established.
- 100% client-side. Pure CSS property manipulation with live rendering —
  no library needed, this is native CSS applied to real DOM elements in
  the preview area.
- Design tokens as established, though the PLAYGROUND preview area itself
  needs a clearly-bounded, visually distinct "canvas" (e.g. a dashed or
  subtly-bordered container) with visibly distinguishable child boxes
  (numbered or colored differently, e.g. a small palette of the toolbox's
  own accent-family colors at different opacities) so users can clearly
  see how each property affects layout.

STEP 1 — Register:
  { slug: 'flexbox-grid-playground', title: 'CSS Flexbox & Grid Playground',
    shortDescription: 'Visually build and understand CSS Flexbox and Grid layouts, free.',
    category: 'color-design', tier: 'free' }

STEP 2 — page.tsx: standard metadata + ToolShell. relatedTools:
['css-gradient-generator', 'box-shadow-generator', 'border-radius-generator'].
FAQ (3-4 Q&A): what Flexbox and Grid are and when each is more appropriate
(Flexbox for one-dimensional layouts — a row or column — Grid for
two-dimensional layouts with both rows and columns; a brief, genuinely
helpful distinction since this is a common point of confusion for
newer developers), how to use this tool (adjust properties, see the live
result and generated CSS, copy it into your project), and the privacy
note.

STEP 3 — FlexboxGridPlayground.tsx:
Two tabs: Flexbox / Grid.

  FLEXBOX TAB:
  - Container property controls: flex-direction (row/row-reverse/column/
    column-reverse), justify-content (flex-start/center/flex-end/space-
    between/space-around/space-evenly), align-items (stretch/flex-start/
    center/flex-end/baseline), flex-wrap (nowrap/wrap/wrap-reverse), gap
    (numeric slider).
  - Number-of-items control (add/remove child boxes, e.g. 1-10).
  - Per-item controls (selectable child box, then adjust): flex-grow,
    flex-shrink, flex-basis, align-self (override) — each item
    independently configurable, since real-world flex layouts commonly
    have items with different flex properties, not uniform children.
  - Live preview: the actual rendered flex container with visually
    distinct child boxes, updating in real time as any control changes.

  GRID TAB:
  - Container property controls: grid-template-columns and grid-template-
    rows (via a simple builder — e.g. "3 equal columns," "custom track
    sizes" with a text input for values like "1fr 2fr 1fr" — supporting
    both a friendly preset-based builder AND raw value entry for users who
    know exactly what they want), gap, justify-items, align-items,
    justify-content, align-content.
  - Number-of-items control.
  - Per-item controls (selectable child): grid-column (start/end or span),
    grid-row (start/end or span) — enabling the classic "make this one
    item span multiple cells" grid interaction, which is genuinely the
    most illustrative and commonly-needed grid feature to actually see
    working live.
  - Live preview: the actual rendered grid container with visually
    distinct, distinguishable child boxes showing their grid placement.

- Both tabs: generated CSS output (font-mono), showing the complete
  container rule and any per-item overrides as their own selectors (e.g.
  `.item:nth-child(2) { grid-column: span 2; }`) — CopyButton on the full
  CSS.
- Both tabs: preset layouts (quick-load buttons demonstrating common
  patterns — e.g. for Flexbox: "Navbar (space-between)", "Centered content
  (center/center)", "Sidebar layout"; for Grid: "12-column grid", "Holy
  grail layout (header/sidebar/content/footer)", "Card grid (auto-fill)")
  — genuinely educational as worked examples, not just a blank-slate tool.
- Reset button per tab.

STEP 4 — Logic separation: apps/web/app/tools/flexbox-grid-playground/
utils/:
- buildFlexCss.ts — buildFlexboxCss(containerProps, items: ItemProps[]):
  string, generating the container rule plus any per-item override rules.
- buildGridCss.ts — buildGridCss(containerProps, items: ItemProps[]):
  string, similarly for Grid properties.
- presetLayouts.ts — typed preset configurations for the quick-load
  buttons described above, for both Flexbox and Grid.
All pure, typed, no `any`.

STEP 5 — Verify: registry entry resolves.

After building, tell me:
1. Confirm the live preview actually applies real CSS to real DOM elements
   (not a static illustration/approximation) — this matters because the
   tool's entire educational value depends on the preview being genuinely
   accurate to how the generated CSS would actually render, not a
   simplified visual stand-in.
2. Confirm per-item overrides (e.g. one flex item with a different
   flex-grow value, or one grid item spanning multiple columns) render
   correctly in the live preview AND appear correctly as distinct CSS
   rules in the generated output.
3. Confirm at least one preset layout (e.g. the Grid "holy grail" layout)
   renders as a genuinely recognizable, correct example of that layout
   pattern when loaded.
```

## Note
**The live preview must be real, applied CSS, not a decorative
approximation** — this tool's entire purpose is letting someone see exactly
how Flexbox/Grid properties behave, so any gap between the preview's actual
rendering and the generated CSS's actual behavior would undermine the
tool's core educational value. This is worth confirming explicitly rather
than assuming a "looks right" preview is functionally accurate, since it
would be easy (and tempting, for development speed) to fake the preview
with simplified positioning logic that doesn't match real CSS layout
algorithm behavior in edge cases like flex-wrap or grid item spanning.

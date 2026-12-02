# Claude Code Prompt — Build Tool #79: SVG Pattern Generator

Run after tool-shell and tools #1-78 exist. Visual, generative tool —
produces tileable SVG background patterns, a genuinely popular category of
design tool with real differentiation potential through variety of pattern
types.

---

```
Build the SVG Pattern Generator for the Aakasa Toolbox monorepo.

CONTEXT:
- Route: apps/web/app/tools/svg-pattern-generator/
- Uses <ToolShell> and TOOL_REGISTRY as established.
- Import color utilities from packages/color-utils where relevant (color
  pickers for pattern colors).
- 100% client-side, pure SVG string generation — no library needed, this
  is well within straightforward SVG markup construction.
- Design tokens as established. Large, prominent tiled live preview
  (showing the pattern actually repeating/tiling, not just one tile in
  isolation, since tiling behavior is the entire point and a single-tile
  preview wouldn't reveal seam issues).

STEP 1 — Register:
  { slug: 'svg-pattern-generator', title: 'SVG Pattern Generator',
    shortDescription: 'Design seamless, tileable SVG background patterns, free.',
    category: 'color-design', tier: 'free' }

STEP 2 — page.tsx: standard metadata + ToolShell. relatedTools:
['css-gradient-generator', 'color-palette', 'border-radius-generator']. FAQ
(3-4 Q&A): what makes a pattern "seamless"/tileable (its edges align
perfectly with the next repetition, so repeating it shows no visible seam
line), common use cases (website backgrounds, textures for design mockups,
decorative elements), how to actually use the exported pattern (as a CSS
`background-image` with `background-repeat`, briefly explained), and the
privacy note.

STEP 3 — SvgPatternGenerator.tsx:
- Pattern type tabs, each a genuinely distinct tileable pattern style:
  - Dots (grid of circles, configurable size/spacing/color)
  - Stripes (diagonal or straight, configurable angle/width/spacing/colors
    for a two-tone stripe pattern)
  - Grid/Graph paper (thin lines forming a grid, configurable spacing/
    line-width/color — genuinely useful for design mockups)
  - Checkerboard (configurable square size, two colors)
  - Waves (a repeating wavy line pattern, configurable amplitude/
    frequency/color)
  - Triangles (a tessellating triangle pattern, configurable size/colors)
  - Hexagons (a tessellating hex-grid pattern, configurable size/color) —
    a visually distinctive, popular pattern style worth including
    specifically for its differentiation value.
- Per-pattern-type controls (relevant subset of): primary color, secondary/
  background color (with alpha/opacity on either), size/scale, spacing,
  rotation angle, stroke width (for line-based patterns).
- Live tiled preview: a reasonably large area showing the pattern
  genuinely repeating (e.g. rendering the pattern as an actual CSS
  background-repeat on a preview div, or rendering several tiles
  side-by-side within an SVG) so seamlessness is visibly demonstrated, not
  just asserted.
- Randomize button (within the current pattern type, randomizes the
  color/spacing/size parameters to a reasonable-looking result).
- Export options:
  - Download as standalone SVG file (a single tile, properly defined with
    a `<pattern>` element and viewBox so it's genuinely tileable when used)
  - Copy as CSS: a ready-to-paste CSS snippet using the pattern as a
    data-URI background-image with background-repeat — this is likely the
    most immediately useful export format for a web-focused audience,
    make it prominent.
  - Download as PNG (rasterized at a chosen resolution/tile size, for
    contexts needing a raster image rather than SVG/CSS).

STEP 4 — Logic separation: apps/web/app/tools/svg-pattern-generator/
utils/:
- patternGenerators.ts — one function per pattern type, each building the
  correct SVG `<pattern>` markup for that style (e.g. generateDotsPattern
  (options): string, generateHexagonPattern(options): string, etc.) —
  keeping each pattern type's generation logic isolated makes adding more
  pattern types later straightforward.
- exportFormats.ts — buildCssBackgroundSnippet(svgMarkup: string): string
  (base64-encodes the SVG into a data URI wrapped in the appropriate CSS),
  and a PNG export helper using Canvas to rasterize the tiled SVG at a
  chosen size.
All typed, no `any`.

STEP 5 — Verify: registry entry resolves.

After building, tell me:
1. Confirm at least the hexagon and wave patterns (the two most
   geometrically complex types) actually tile seamlessly — describe how
   this was verified (e.g. rendering multiple tiles adjacent to each other
   and visually confirming no seam/misalignment) rather than assuming the
   math is correct without checking.
2. Confirm the "copy as CSS" export produces a genuinely valid, working CSS
   snippet — test by pasting the generated snippet's data URI into an
   actual HTML element's background-image and confirming it renders
   correctly.
3. Confirm the PNG export correctly rasterizes at the chosen tile size
   without distortion or misalignment at the tile boundary.
```

## Note
**Seamless tiling is the entire value proposition of this tool, and it's
the one thing genuinely worth verifying rather than assuming** — a pattern
generator whose patterns don't actually tile cleanly (visible seams, subtle
misalignment at repeat boundaries) would be a fundamentally broken version
of the tool's core promise, even if each individual tile looks fine in
isolation. The hexagon and wave patterns are the most likely to have subtle
tiling math errors given their more complex geometry compared to dots or
stripes, so they're worth specifically checking rather than assuming the
same math that worked for simpler patterns generalizes correctly.

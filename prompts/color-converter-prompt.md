# Claude Code Prompt — Build Tool #78: Color Format Converter

Run after tool-shell and tools #1-77 exist. Standalone, focused color
converter — imports from packages/color-utils rather than duplicating
conversion math, and adds CMYK support that the shared package doesn't
currently have.

---

```
Build the Color Format Converter for the Aakasa Toolbox monorepo.

CONTEXT:
- Route: apps/web/app/tools/color-converter/
- Uses <ToolShell> and TOOL_REGISTRY as established.
- Check packages/color-utils FIRST (established during CSS Gradient
  Generator's build) — reuse hexToRgb, rgbToHsl, hslToRgb, rgbToHex from
  there rather than reimplementing. This tool ADDS CMYK conversion, which
  isn't in the existing shared package (CMYK matters for print design, a
  genuinely different use case from the web-focused RGB/HSL/hex tools
  already built) — implement rgbToCmyk/cmykToRgb here, and consider adding
  them to packages/color-utils itself if this tool is being built with an
  eye toward CMYK becoming relevant to future tools too (your judgment —
  if uncertain, keep it local to this tool for now, it's a smaller
  commitment than the earlier hex/RGB/HSL extraction which had three
  established consumers at the time it was extracted).
- Design tokens as established.

STEP 1 — Register:
  { slug: 'color-converter', title: 'Color Format Converter',
    shortDescription: 'Convert colors between HEX, RGB, HSL, and CMYK instantly.',
    category: 'color-design', tier: 'free' }

STEP 2 — page.tsx: standard metadata + ToolShell. relatedTools:
['color-palette', 'contrast-checker', 'css-gradient-generator']. FAQ
(3-4 Q&A): brief description of each format and where it's typically used
(HEX/RGB/HSL for web/screen design, CMYK for print — since CMYK is a
subtractive color model used by printers, converting between RGB/HEX and
CMYK is inherently approximate since screens and printers reproduce color
differently — state this honestly, a converted CMYK value is a reasonable
approximation for reference, not a guarantee of exact print color
matching, which really requires proper color profile management), and the
privacy note.

STEP 3 — ColorConverter.tsx:
- A single color picker (native color input) plus a live-synced value in
  each of the four formats: HEX, RGB, HSL, CMYK — editing any ONE format's
  input should live-update all the others (this is the tool's core
  interaction: enter a color once, in whichever format you have it, see it
  in every other format immediately).
- Each format's input should accept direct typing/pasting (e.g. paste a
  hex code, or type RGB values individually) in addition to using the
  color picker — a common real use case is having a color value in one
  format from somewhere else and needing to convert it, not necessarily
  picking a color visually.
- Live color swatch preview (a prominent block showing the actual color),
  updating with any input.
- CopyButton per format (each format's value independently copyable).
- Validation: handle invalid input gracefully per format (e.g. an
  out-of-range RGB value like 300, or a malformed hex string) with a clear
  inline error rather than a silent failure or NaN propagating through to
  other formats.
- "Random color" button for quick exploration/testing.
- History: a small list of recently viewed/converted colors within the
  session (client-side state only, consistent with the toolbox's
  established no-persistence pattern) — useful when comparing a few
  colors in one sitting.

STEP 4 — Logic separation: apps/web/app/tools/color-converter/utils/
cmykConversion.ts — rgbToCmyk(r, g, b): { c: number; m: number; y: number;
k: number } and cmykToRgb(c, m, y, k): { r: number; g: number; b: number },
implementing the standard RGB↔CMYK conversion formulas. Pure, typed, no
`any`. Import hexToRgb/rgbToHex/rgbToHsl/hslToRgb from packages/color-utils
for the other three formats rather than reimplementing.

STEP 5 — Verify: registry entry resolves.

After building, tell me:
1. Confirm this tool imports hex/RGB/HSL conversion from packages/color-
   utils rather than duplicating it — state the import path explicitly.
2. Confirm CMYK conversion round-trips reasonably (convert an RGB color to
   CMYK, then back to RGB, and confirm the result is at least very close
   to the original — small rounding differences are expected and fine
   given CMYK/RGB conversion is inherently approximate, but a gross
   mismatch would indicate a formula error) — state the actual round-trip
   result for a test color.
3. Confirm editing any one format (e.g. typing directly into the RGB
   fields) correctly and immediately updates all three other formats, not
   just the picker-driven color.
```

## Note
**CMYK conversion is inherently approximate, and the tool should say so
honestly** — RGB (additive, screen-based) and CMYK (subtractive, print-
based) don't have a single universally "correct" conversion without a
specific color profile in play, so this tool's CMYK values are a reasonable
reference approximation, not a professional print-color-matching
guarantee. The round-trip test in the closing questions is the practical
way to confirm the formula is at least internally consistent, even though
perfect round-tripping isn't strictly guaranteed for every color given the
approximate nature of the conversion.

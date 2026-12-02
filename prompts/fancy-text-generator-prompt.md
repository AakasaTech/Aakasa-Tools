# Claude Code Prompt — Build Tool #92: Fancy Text Generator

Run after tool-shell and tools #1-91 exist. Fun, popular niche tool — real
technical substance in correctly using Unicode's mathematical alphanumeric
symbol blocks rather than actual font styling (which isn't possible in
plain text).

---

```
Build the Fancy Text Generator for the Aakasa Toolbox monorepo.

CONTEXT:
- Route: apps/web/app/tools/fancy-text-generator/
- Uses <ToolShell> and TOOL_REGISTRY as established.
- 100% client-side, pure Unicode character mapping — no library needed.
  IMPORTANT TECHNICAL NOTE: "fancy text" generators work by mapping normal
  ASCII letters to their look-alike counterparts in Unicode's Mathematical
  Alphanumeric Symbols block (and a few other blocks) — these are actual
  distinct Unicode code points that happen to render as bold/italic/script/
  etc. versions of Latin letters, NOT font styling applied to normal text
  (plain text has no font styling capability at all — that's the whole
  reason this technique exists). Note that the Mathematical Alphanumeric
  Symbols block does NOT include a complete character for every ASCII
  letter/digit in every style (a few styles have documented gaps or use a
  fallback character for certain letters, e.g. some script/fraktur
  variants lack certain letters and use the regular Latin letter as a
  fallback in that position per Unicode's own documented conventions) —
  implement each style's mapping precisely per the Unicode standard,
  including these documented fallback cases, rather than inventing your
  own substitute mapping for gaps.
- Design tokens as established.

STEP 1 — Register:
  { slug: 'fancy-text-generator', title: 'Fancy Text Generator',
    shortDescription: 'Convert text into stylish Unicode fonts for bios, captions, and more.',
    category: 'text-writing', tier: 'free' }

STEP 2 — page.tsx: standard metadata + ToolShell. relatedTools:
['case-converter', 'ascii-art-generator', 'social-post-previewer']. FAQ
(3-4 Q&A): how this actually works (explain the Unicode-lookalike-
characters technique plainly — genuinely interesting and clarifies why
this isn't "real" font styling), where these styled characters work and
where they don't (most social media bios/posts, which accept plain
Unicode text, display these correctly; contexts with strict character-set
filtering or older systems might not render them, or might show a
"missing character" box — mention this honestly), an accessibility note
(worth including: screen readers may not read these styled Unicode
characters correctly since they're technically different code points, not
just visually-styled normal letters, e.g. a screen reader might spell out
each letter individually or fail to recognize a word — worth a genuine
callout for anyone using this for anything beyond decorative,
non-essential text), and the privacy note.

STEP 3 — FancyTextGenerator.tsx:
- Text input (single line or short phrase — this style of tool is
  typically used for short text like bios/handles/captions).
- Style gallery: a grid of style options, each showing a live preview of
  the CURRENT input text rendered in that style, so users browse by
  actual visual result rather than a style name alone. Cover a good
  variety: Bold, Italic, Bold Italic, Script/Cursive, Bold Script,
  Fraktur/Gothic, Bold Fraktur, Double-struck (blackboard bold), Monospace,
  Sans-serif Bold, Circled letters, Squared letters, Small caps, Superscript,
  Strikethrough (using combining characters), Underline (using combining
  characters), Upside-down text (a genuinely different technique — Unicode
  character rotation/mirroring lookups, not the alphanumeric symbols block
  — implement this as its own distinct mapping), and a couple of playful
  ones like "vaporwave" (full-width Unicode characters) and "bubble text."
- Click any style in the gallery to select it as the "active" result,
  shown larger with its own CopyButton.
- CopyButton on every gallery style too (not just the selected one — a
  common real pattern is scanning the gallery and copying whichever one
  looks best without a separate selection step).

STEP 4 — Logic separation: apps/web/app/tools/fancy-text-generator/utils/:
- unicodeStyleMaps.ts — a typed registry of style name → character mapping
  (a Record<string, string> or Map per style, mapping each supported ASCII
  character to its Unicode styled equivalent), including documented
  fallback handling for styles with incomplete coverage (per CONTEXT) —
  reference the actual Unicode block/code point ranges precisely rather
  than approximating.
- upsideDownMap.ts — a separate mapping for the upside-down text technique
  (character rotation lookalikes), plus logic to also REVERSE the string
  order (since upside-down text reads right-to-left when flipped) —
  a detail easy to miss (mapping characters to their upside-down look-
  alikes without also reversing the string order produces text that's
  flipped-per-character but still in the original left-to-right sequence,
  which doesn't read correctly as "upside down" when the whole line is
  turned over).
- applyStyle.ts — applyTextStyle(text: string, styleName: string): string,
  dispatching to the correct mapping and handling unmappable characters
  (numbers, punctuation, or characters outside the mapped style's
  coverage) by falling back to the original character rather than
  dropping it.

STEP 5 — Verify: registry entry resolves.

After building, tell me:
1. Confirm the upside-down style correctly BOTH maps characters to their
   rotated look-alikes AND reverses the string order — test with a short
   phrase and confirm the result reads correctly when mentally flipped
   180 degrees (both the character shapes and their left-right sequence).
2. Confirm at least one style with documented Unicode coverage gaps (e.g.
   a script or fraktur variant known to lack certain letters) correctly
   falls back to the plain character for those specific letters rather
   than silently omitting them or crashing.
3. Confirm the accessibility note about screen readers is genuinely
   present and honest in the FAQ, not omitted or downplayed.
```

## Note
**The upside-down text technique has a specific, easy-to-miss detail**:
it requires BOTH character-level substitution (mapping each letter to its
rotated look-alike) AND reversing the overall string order, since flipping
a line of text 180 degrees reverses reading direction as well as each
letter's orientation — a common bug in casual implementations of this
specific style is doing only the character substitution and producing text
that looks wrong when actually flipped. The documented gaps in Unicode's
styled-alphabet coverage are the other real trap — worth implementing
precisely against the actual standard rather than guessing at
substitutions for missing characters.

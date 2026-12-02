# Claude Code Prompt — Build Tool #72: Markdown to HTML Converter

Run after tool-shell and tools #1-71 exist. Straightforward library wrapper
with one real security consideration: rendered HTML output needs XSS
sanitization before being used as a live preview.

---

```
Build the Markdown to HTML Converter for the Aakasa Toolbox monorepo.

CONTEXT:
- Route: apps/web/app/tools/markdown-to-html/
- Uses <ToolShell> and TOOL_REGISTRY as established.
- 100% client-side. Use `marked` (a fast, well-established Markdown parser
  — install with `npm install marked`) for parsing, PLUS `dompurify`
  (install with `npm install dompurify @types/dompurify`) to sanitize the
  resulting HTML before rendering it as a live preview. This is not
  optional: Markdown supports raw inline HTML by default in most parsers,
  meaning a pasted Markdown document could contain a <script> tag or an
  onload handler that would execute if the rendered HTML is inserted into
  the DOM unsanitized (via dangerouslySetInnerHTML or equivalent) — sanitize
  every render, even though this tool's own input is typically the user's
  own content, since "typically" isn't "always" and the safe default costs
  nothing here.
- Design tokens as established. Input/output (raw HTML) in font-mono; the
  rendered PREVIEW should render as normal formatted content (font-body/
  headings etc.), not font-mono, since it's simulating an actual rendered
  page.

STEP 1 — Register:
  { slug: 'markdown-to-html', title: 'Markdown to HTML Converter',
    shortDescription: 'Convert Markdown to HTML instantly, with live preview.',
    category: 'text-writing', tier: 'free' }

STEP 2 — page.tsx: standard metadata + ToolShell. relatedTools:
['html-to-markdown', 'html-entity-tool', 'json-formatter'] (check
TOOL_REGISTRY, drop unregistered — html-to-markdown is likely built right
after this one in sequence). FAQ (3-4 Q&A): what Markdown is and common
use cases (READMEs, documentation, forum/chat formatting), which Markdown
flavor this tool supports (GitHub Flavored Markdown via `marked` — mention
tables, task lists, and fenced code blocks are supported, which are GFM
extensions beyond original/vanilla Markdown), a note that raw HTML embedded
in Markdown input is sanitized in the live preview for safety (state this
plainly — it's a genuinely reasonable thing for a technical user to want
to understand about how the tool handles their input), and the privacy
note.

STEP 3 — MarkdownToHtml.tsx:
- Input: Markdown textarea (font-mono).
- Three-way view: raw Markdown input / rendered preview (sanitized HTML,
  rendered visually) / raw HTML output (font-mono, the actual generated
  HTML source, NOT sanitized in this text view since it's shown as text
  not executed — sanitization matters specifically for the rendered
  preview pane, not the HTML-as-text output pane) — either as three
  visible panes (Markdown | Preview | HTML source) if space allows, or a
  toggle between Preview and HTML-source views alongside the always-visible
  Markdown input.
- Live conversion as the user types (debounced ~200ms).
- Options: GFM extensions toggle (tables, task lists, strikethrough — on
  by default), line breaks handling (whether single newlines become <br>
  or require a blank line for a new paragraph, matching marked's
  configurable `breaks` option — briefly explain the difference since it's
  a common point of confusion when Markdown doesn't render line breaks as
  expected).
- CopyButton on the HTML output specifically (the more likely "I want to
  paste this somewhere" action than copying the rendered preview, which
  isn't text).
- Sample Markdown button (a document showcasing headings, lists, a code
  block, a table, and a link, so the preview demonstrates real range).

STEP 4 — Logic separation: apps/web/app/tools/markdown-to-html/utils/
markdownConvert.ts — convertMarkdownToHtml(markdown: string, options: {
  gfm: boolean; breaks: boolean }): { rawHtml: string; sanitizedHtml: string
}, wrapping marked for parsing and dompurify for sanitizing — return BOTH
the raw and sanitized versions since the HTML-source view should show the
actual generated markup (raw) while the live preview renders the sanitized
version. Typed, no `any`.

STEP 5 — Verify: registry entry resolves, and confirm the (soon-to-exist)
HTML to Markdown Converter's relatedTools reference back to this tool
works once both are built.

After building, tell me:
1. Confirm the live PREVIEW pane specifically renders sanitized HTML — test
   by pasting Markdown containing an embedded raw <script>alert(1)</script>
   tag (or an <img> with an onerror handler) and confirming it does NOT
   execute in the preview, while the HTML-SOURCE text view can still show
   the tag as inert text (since displaying it as text is safe, only
   rendering it live is the risk).
2. Confirm the raw HTML output view shows the actual unsanitized markup
   (useful for a developer who wants to see exactly what was generated),
   distinct from what's rendered in the live preview.
3. Confirm GFM-specific features (a table and a task list in the sample
   input) render correctly in the preview.
```

## Note
**Sanitizing the live preview is the one non-negotiable security
requirement** — Markdown-to-HTML is a specific, well-known case where an
otherwise simple conversion tool can become an XSS vector if the rendered
output is inserted into the DOM without sanitization, since Markdown
parsers commonly pass through raw embedded HTML by design. This needs to
be tested with an actual script-tag payload, not assumed safe because
"the user is just converting their own text."

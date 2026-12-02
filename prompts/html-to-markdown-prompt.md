# Claude Code Prompt — Build Tool #73: HTML to Markdown Converter

Run immediately after Markdown to HTML Converter (#72) — this is its
reverse direction and closes that tool's relatedTools reference.

---

```
Build the HTML to Markdown Converter for the Aakasa Toolbox monorepo.

CONTEXT:
- Route: apps/web/app/tools/html-to-markdown/
- Uses <ToolShell> and TOOL_REGISTRY as established.
- 100% client-side. Use `turndown` (a well-established HTML-to-Markdown
  converter — install with `npm install turndown @types/turndown`). Parsing
  arbitrary HTML input for this conversion uses DOMParser internally
  (which turndown handles) — no additional sanitization is needed for THIS
  direction specifically, since the output is plain Markdown text, not
  HTML being rendered live; the XSS concern from Markdown-to-HTML's
  live-preview doesn't apply symmetrically here since Markdown text itself
  isn't executable the way rendered HTML is. (If this tool also offers a
  "preview the resulting Markdown as rendered HTML" feature, THAT preview
  would need the same marked+dompurify sanitization treatment as tool #72
  — apply the same discipline if that round-trip preview is included.)
- Design tokens as established.

STEP 1 — Register:
  { slug: 'html-to-markdown', title: 'HTML to Markdown Converter',
    shortDescription: 'Convert HTML to clean Markdown instantly.',
    category: 'text-writing', tier: 'free' }

STEP 2 — page.tsx: standard metadata + ToolShell. relatedTools:
['markdown-to-html', 'html-entity-tool', 'json-formatter']. FAQ (3-4 Q&A):
common use cases (converting a web page's content, an email, or exported
HTML document into clean Markdown for use in a README, note-taking app, or
CMS that prefers Markdown), a note on what happens to HTML elements with no
direct Markdown equivalent (e.g. complex tables with merged cells, embedded
media/iframes, custom styling — these get converted as reasonably as
possible or dropped, turndown handles the common cases well but isn't
lossless for arbitrary complex HTML — state this honestly), and the
privacy note.

STEP 3 — HtmlToMarkdown.tsx:
- Input: HTML textarea (font-mono) — paste raw HTML markup.
- Options (turndown supports configuring these):
  - Heading style: ATX (`# Heading`) vs. Setext (`Heading\n===`) —
    ATX is the more common modern default.
  - Bullet list marker: `-`, `*`, or `+`.
  - Code block style: fenced (```) vs. indented.
  - Link style: inline vs. reference-style.
- Live conversion as the user types (debounced ~200ms).
- Output: Markdown result (font-mono), CopyButton, Download (.md) button.
- "Paste from clipboard" convenience: since a very common real use case is
  copying rendered content from a web page (which places both HTML and
  plain text on the clipboard) and wanting the HTML version specifically —
  if the Clipboard API's read capability is used, prefer reading the HTML
  MIME type from the clipboard over plain text when both are available, so
  pasting directly from a browser selection converts the actual rich HTML
  rather than losing formatting to a plain-text paste. Handle clipboard
  permission gracefully (this API requires user permission in most
  browsers) with a clear fallback to normal manual paste if permission is
  denied or the API isn't available.
- Sample HTML button (a snippet with headings, a list, a link, bold/italic
  text, and a code block, to demonstrate real conversion range).

STEP 4 — Logic separation: apps/web/app/tools/html-to-markdown/utils/
htmlToMarkdown.ts — convertHtmlToMarkdown(html: string, options:
TurndownOptions): string, a thin typed wrapper around turndown configured
with the options above. Typed, no `any` beyond turndown's own API surface,
narrowed at the boundary.

STEP 5 — Verify: registry entry resolves, and confirm Markdown to HTML
Converter's relatedTools reference to 'html-to-markdown' now resolves.

After building, tell me:
1. Confirm the rich-HTML-clipboard-read feature (if implemented) works as
   described — paste rendered content copied from an actual web page and
   confirm the HTML structure (not just plain text) was converted,
   preserving things like bold/links/lists that a plain-text paste would
   have lost.
2. Confirm each heading-style/bullet-marker/code-block-style option
   actually changes the output format when toggled (test each option
   with a simple input containing a heading, a list, and a code block).
3. Confirm a nested/complex structure (e.g. a list containing a link and
   bold text within a list item) converts to correctly-nested Markdown,
   not flattened or malformed.
```

## Note
**The rich-HTML clipboard read is the one feature worth verifying actually
adds value over a plain textarea paste** — if it's not implemented
correctly (falling back silently to plain text, or not reading the HTML
MIME type at all), the feature would be indistinguishable from just pasting
normally, silently failing to deliver its intended benefit. Worth an actual
test with real copied web content, not just typed-in HTML markup, since
that's the realistic use case this feature targets.

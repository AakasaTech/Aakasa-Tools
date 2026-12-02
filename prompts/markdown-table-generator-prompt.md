# Claude Code Prompt — Build Tool #100: Markdown Table Generator

Run after tool-shell and tools #1-99 exist. The final tool in the Aakasa
Toolbox's first 100 — a genuinely useful, frequently-needed utility that
closes the set on a simple, high-value note: nobody enjoys hand-aligning
Markdown table pipes.

---

```
Build the Markdown Table Generator for the Aakasa Toolbox monorepo.

CONTEXT:
- Route: apps/web/app/tools/markdown-table-generator/
- Uses <ToolShell> and TOOL_REGISTRY as established.
- 100% client-side, pure text generation — no library needed.
- Design tokens as established. Output in font-mono (correct pipe-and-dash
  alignment depends on monospace rendering, same reasoning as ASCII Art
  Generator's font requirement).

STEP 1 — Register:
  { slug: 'markdown-table-generator', title: 'Markdown Table Generator',
    shortDescription: 'Build and format Markdown tables visually, without hand-aligning pipes.',
    category: 'text-writing', tier: 'free' }

STEP 2 — page.tsx: standard metadata + ToolShell. relatedTools:
['markdown-to-html', 'csv-json-converter', 'readme-generator']. FAQ
(3-4 Q&A): Markdown table syntax basics (pipes and a header-separator row,
briefly explained), a note on column alignment syntax (`:---`, `:---:`,
`---:` for left/center/right alignment), how this tool handles pasted
CSV/TSV data (per Step 3), and the privacy note.

STEP 3 — MarkdownTableGenerator.tsx:
- Spreadsheet-like editable grid: click any cell to edit its content
  directly, add/remove rows and columns via simple controls — this is the
  core interaction, building the table visually rather than typing pipe
  syntax by hand.
- Per-column alignment control (left/center/right), reflected in the
  generated output's separator row syntax.
- Header row toggle (first row treated as a header, bold in the visual
  editor, generating the standard header-separator row beneath it in
  output).
- Paste-to-populate: detect when the user pastes tab-separated or comma-
  separated data (e.g. copied directly from Excel/Google Sheets, or a CSV
  file's content) into the grid and automatically parse it into the
  correct number of rows/columns rather than dumping it all into one cell
  — this is likely the single most valuable feature for real-world use,
  since manually re-entering existing tabular data cell-by-cell would be
  tedious; reuse PapaParse (already a toolbox dependency from CSV↔JSON
  Converter) for robust delimiter detection and parsing of pasted content.
- Live-generated Markdown output (font-mono), with CORRECT pipe alignment
  — pad each column to the width of its longest cell content so the
  generated Markdown source itself looks visually aligned when viewed as
  plain text (not just when rendered), which is a genuinely nice quality-
  of-life detail many simpler table generators skip, producing correct
  but visually ragged raw Markdown.
- "Compact" output toggle: an alternative output mode without the padding/
  alignment (minimal pipe syntax, smaller raw file size) for users who
  don't care about raw-source readability and just want the rendered
  result.
- Live rendered preview (reuse Markdown to HTML Converter's sanitized
  rendering, consistent with the pattern established in README Generator
  and Changelog Generator, rather than a fourth Markdown-rendering
  integration).
- CopyButton on the Markdown output.
- Sample table button.

STEP 4 — Logic separation: apps/web/app/tools/markdown-table-generator/
utils/:
- generateMarkdownTable.ts — buildMarkdownTable(data: string[][],
  headerRow: boolean, alignments: ColumnAlignment[], compact: boolean):
  string, implementing correct column-width padding for the aligned mode
  (compute each column's max content width across all rows, pad every
  cell in that column to match) and the standard alignment-syntax
  separator row (`:---`, `:---:`, `---:`, or plain `---` for unspecified
  alignment).
- parsePastedData.ts — parseTabularPaste(text: string): string[][],
  reusing PapaParse (imported from the established csv-json-converter
  dependency) to detect and parse tab- or comma-delimited pasted content
  into a 2D array ready to populate the grid.

STEP 5 — Verify: registry entry resolves.

After building, tell me:
1. Confirm the aligned (non-compact) output mode correctly pads every
   column to its longest cell's width, producing visually aligned pipe
   characters when the raw Markdown is viewed as plain text — show the
   actual generated output for a test table with cells of noticeably
   different lengths, confirming the pipes line up vertically.
2. Confirm pasting genuine tab-separated data (e.g. copied from a
   spreadsheet) correctly populates multiple cells/rows rather than
   dumping the whole paste into a single cell — describe how this was
   tested.
3. Confirm per-column alignment settings correctly generate the right
   separator syntax (`:---:` for center, etc.) and confirm this doesn't
   break the column-width padding logic (aligned columns should still be
   padded to consistent width, just with the alignment colons correctly
   placed in the separator row).
```

## Note
**Column-width padding for the aligned output mode is the one detail that
separates a genuinely polished table generator from a merely functional
one** — both padded and unpadded Markdown tables render identically once
processed by a Markdown parser, but the padded version is dramatically
more pleasant to read and edit as raw source text, which matters a lot for
anyone maintaining the Markdown file directly (e.g. in a README) rather
than only viewing the rendered result. The paste-to-populate feature is
this tool's biggest practical time-saver and worth testing with real
copied spreadsheet data specifically, since that's the realistic path most
users will actually take rather than manually typing every cell.

---

**This closes the Aakasa Toolbox's first 100 tools.** Across this build
order, several shared packages emerged organically as real infrastructure
worth double-checking are in good shape before considering the initial
buildout complete: packages/tool-shell and packages/ui (established
early, consumed by every tool), packages/color-utils (extracted at tool
#29, consumed by at least 6-7 later tools), the zip-export utility
(established in Image Compressor, reused across most batch-image tools),
and the CSV parsing logic that ended up spread across 4-5 tools (csv-json-
converter, csv-viewer, csv-to-excel, data-merger, markdown-table-generator)
— worth a final pass to confirm that's cleanly consolidated rather than
quietly duplicated, given how many tools now depend on it.

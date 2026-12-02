# Claude Code Prompt — Build Tool #76: Data Merger

Run after tool-shell and tools #1-75 exist. Combines multiple CSV/JSON
files into one dataset — reuses CSV↔JSON Converter's parsing infrastructure
directly rather than building a third parser.

---

```
Build the Data Merger for the Aakasa Toolbox monorepo.

CONTEXT:
- Route: apps/web/app/tools/data-merger/
- Uses <ToolShell> and TOOL_REGISTRY as established.
- Check apps/web/app/tools/csv-json-converter/utils/ and
  apps/web/app/tools/csv-viewer/ FIRST — reuse existing CSV/JSON parsing
  (PapaParse-based) rather than a fourth implementation of it in the
  codebase (this would be the fourth CSV-touching tool: csv-json-converter,
  csv-viewer, csv-to-excel, now this one — if parsing logic is still
  duplicated across these by this point, this build is a good moment to
  actually consolidate into a shared packages/csv-utils, similar to the
  color-utils consolidation pattern established earlier in the build
  order; use your judgment on whether that refactor is warranted now given
  four consumers, or whether continuing to import from csv-json-converter's
  utils directly remains simpler).
- 100% client-side.
- Design tokens as established.

STEP 1 — Register:
  { slug: 'data-merger', title: 'CSV & JSON Data Merger',
    shortDescription: 'Combine multiple CSV or JSON files into one dataset, free.',
    category: 'data-files', tier: 'free' }

STEP 2 — page.tsx: standard metadata + ToolShell. relatedTools:
['csv-json-converter', 'csv-viewer', 'csv-to-excel']. FAQ (3-4 Q&A): what
this tool does (combines multiple files with the same or similar structure
into one unified dataset), the two merge strategies available (per Step 3
— append rows vs. join on a key), a note on how mismatched columns across
files are handled (per Step 3), and the privacy note.

STEP 3 — DataMerger.tsx:
- FileDropzone accepting multiple CSV and/or JSON files (mixed types
  allowed — the tool should parse each according to its own format, then
  work with a unified in-memory row/column representation regardless of
  source format).
- Per-file preview: show a small summary of each uploaded file (row count,
  column names) before merging, so the user can confirm structure matches
  what they expect across files.
- Merge strategy selector:
  - "Stack rows" (append/union): combines all files' rows into one dataset.
    If files have DIFFERING columns, union all column names across files
    (matching the established pattern from CSV↔JSON Converter's JSON-to-CSV
    handling of inconsistent keys) and leave cells empty for rows missing a
    given column, with a clear summary of which columns weren't present in
    which source files — don't silently drop mismatched columns or error
    out, since combining slightly-inconsistent exports is a very realistic
    real-world need.
  - "Join on key" (relational join): given a common column name present in
    multiple files (e.g. "id" or "email"), join rows across files that
    share the same value in that column — support inner join (only rows
    present in all files) and left join (all rows from the first/primary
    file, with matching data from others where available, empty otherwise)
    as the two most commonly needed join types; let the user pick the join
    column via a dropdown populated from columns common to the uploaded
    files.
- Column mapping/renaming: if the same underlying data has differently-
  named columns across files (e.g. "email" in one file, "Email Address" in
  another), let the user manually map/rename columns before merging so
  they align correctly — a simple per-file column-rename interface, since
  automatic fuzzy-matching of column names would be unreliable and risk
  incorrect merges.
- Preview of the merged result before finalizing (a table view, reusing
  CSV Viewer's grid display if factored generically, even a simplified
  read-only version).
- Export: download merged result as CSV or JSON.
- Stats summary: total rows in merged output, columns, and (for the join
  mode) how many rows matched vs. didn't match across files.

STEP 4 — Logic separation: apps/web/app/tools/data-merger/utils/:
- parseAnyFormat.ts — a small dispatcher that parses either CSV or JSON
  input into a unified Row[] representation (array of objects), delegating
  to existing CSV parsing utilities for .csv files and standard JSON.parse
  (with the established error-handling conventions) for .json files.
- mergeStrategies.ts — stackRows(datasets: Row[][]): { merged: Row[];
  columnSummary: ColumnPresenceInfo[] } (union-of-columns append) and
  joinOnKey(datasets: Row[][], keyColumn: string, joinType: 'inner' |
  'left'): { merged: Row[]; matchStats: MatchStats }. Pure, typed, no `any`.

STEP 5 — Verify: registry entry resolves.

After building, tell me:
1. Confirm whether existing CSV parsing was reused (state the import path)
   or whether a consolidation into a shared packages/csv-utils was
   performed given this is the fourth CSV-touching tool — either is
   acceptable, but state which was done and why.
2. Confirm "stack rows" correctly handles files with genuinely different
   column sets (test with two files sharing some but not all columns) and
   that the resulting union-of-columns output correctly leaves cells empty
   where a source file lacked that column, rather than misaligning data
   into the wrong columns.
3. Confirm "join on key" correctly distinguishes inner vs. left join
   behavior — test with two files where some key values exist in both and
   some exist in only one, and confirm inner join excludes non-matching
   rows while left join includes all rows from the primary file with
   empty fields for unmatched data.
```

## Note
**This is the fourth tool in the catalog touching CSV parsing** (after
CSV↔JSON Converter, CSV Viewer, and CSV to Excel Converter) — the closing
question about whether to finally consolidate into a shared package is a
real decision point, not a formality, following the same reasoning that
drove the color-utils extraction after three color-math consumers. The
join-type distinction (inner vs. left) is the one place this tool's logic
needs actual verification beyond "it combines the files somehow," since
getting the two join semantics backwards or conflated would produce
plausible-looking but incorrect merged datasets.

# Claude Code Prompt — Build Tool #83: JSON Diff Checker

Run after tool-shell and tools #1-82 exist. Distinct from the generic Diff
Tool (#26) — this compares JSON STRUCTURALLY (by value/path), not line by
line, which is what actually matters for comparing two JSON documents that
may be formatted differently but semantically equivalent or different.

---

```
Build the JSON Diff Checker for the Aakasa Toolbox monorepo.

CONTEXT:
- Route: apps/web/app/tools/json-diff-checker/
- Uses <ToolShell> and TOOL_REGISTRY as established.
- Check apps/web/app/tools/json-formatter/utils/jsonFormat.ts first for
  existing JSON parsing/error-handling conventions to reuse.
- 100% client-side. This tool needs a STRUCTURAL diff (comparing parsed
  JSON values by key path, not comparing formatted text line-by-line —
  that's what the existing Diff Tool already does and would give
  misleading results for JSON, e.g. flagging differences that are purely
  formatting/key-order artifacts). Implement a recursive deep-diff:
  recursively compare two parsed JSON values by walking their structure,
  producing a list of { path, type: 'added'|'removed'|'changed',
  oldValue?, newValue? } entries. This is a well-defined, bounded
  recursive algorithm — no external library strictly required, though
  checking for a small well-maintained JSON-diff-specific library (as
  opposed to a general object-diff library) is worth a quick check before
  committing to a hand-rolled implementation, given key-ordering and
  array-diffing nuances are easy to get subtly wrong.
- Design tokens as established. Output in font-mono.

STEP 1 — Register:
  { slug: 'json-diff-checker', title: 'JSON Diff Checker',
    shortDescription: 'Compare two JSON documents and see exactly what changed, by structure not text.',
    category: 'developer', tier: 'free' }

STEP 2 — page.tsx: standard metadata + ToolShell. relatedTools:
['json-formatter', 'diff-tool', 'json-to-typescript']. FAQ (3-4 Q&A): how
this differs from a plain text diff (compares by JSON structure/value, so
two JSON documents that are formatted differently but represent the same
data show as identical — unlike a text-based diff which would flag every
whitespace/formatting difference), how array comparison works (per Step 3
— by index by default, since JSON arrays are ordered, with a note that
reordered-but-identical array items would show as changes unless a
by-value matching mode is used), and the privacy note.

STEP 3 — JsonDiffChecker.tsx:
- Two input panels: "Original" and "Changed" JSON (textareas, font-mono),
  each independently validated with clear parse-error messages (reusing
  json-formatter's error-handling conventions).
- Live structural diff as both inputs become valid JSON.
- Diff output options:
  - Tree view: the merged structure shown as a collapsible tree, with
    added (success-tinted), removed (danger-tinted), and changed
    (a distinct third color, e.g. the accent color) values clearly marked
    inline at their actual location in the structure.
  - Flat list view: a simple list of each detected difference as a
    JSON-path + description (e.g. "user.address.city: changed from
    'Boston' to 'Chicago'", "user.tags[2]: added"), useful for a quick
    scan or for pasting into a code review comment.
- Array comparison mode: by-index (default — position matters, standard
  for ordered JSON arrays) vs. by-value (attempts to match array items
  regardless of order/position, useful when array order isn't semantically
  meaningful for the user's specific data) — expose this as a toggle since
  neither is universally correct and the user knows their own data's
  semantics.
- Ignore options: ignore key order (JSON object keys are semantically
  unordered in standard JSON, though textually a reordered object would
  otherwise show no difference anyway in a proper structural diff — this
  option mainly matters for how the tree view visually orders keys, not
  for diff detection itself, clarify this distinction in a tooltip if
  included), ignore whitespace-only string differences (e.g. trailing
  space in a string value) as a separate, more substantive option.
- Stats summary: count of added, removed, and changed values.
- CopyButton on the flat-list diff summary (useful for pasting into a PR
  description or bug report).

STEP 4 — Logic separation: apps/web/app/tools/json-diff-checker/utils/
jsonDiff.ts — diffJson(original: unknown, changed: unknown, options: {
  arrayMode: 'by-index' | 'by-value' }): DiffEntry[], implementing the
  recursive structural comparison described above. Handle type mismatches
  explicitly (e.g. a key that's a string in one document and a number in
  the other should show as "changed," not crash or be silently skipped).
  Pure, typed, no `any` (use `unknown` and narrow via typeof/Array.isArray
  checks throughout, since JSON values are inherently dynamically typed).

STEP 5 — Verify: registry entry resolves.

After building, tell me:
1. Confirm two JSON documents that are textually very different (different
   whitespace, different key order) but structurally IDENTICAL correctly
   show zero differences — this is the core case demonstrating why a
   structural diff differs from a plain text diff.
2. Confirm a type-mismatch case (e.g. the same key holding a string in one
   document and a number in the other) is correctly reported as "changed,"
   not crashed on or silently ignored.
3. Confirm the by-value array comparison mode actually produces
   meaningfully different results from by-index mode for a test case with
   reordered array items — state the specific difference observed between
   the two modes for the same input pair.
```

## Note
**Structural vs. textual diffing is this tool's entire reason to exist
separately from the generic Diff Tool** — if it were built as a thin
wrapper reusing the text-diff library from tool #26, it would fail its core
purpose (two semantically-identical but differently-formatted JSON
documents would incorrectly show as heavily different). The recursive
deep-diff needs to be a genuine value-level comparison, and the
key-order/whitespace-formatting insensitivity is worth specifically
verifying rather than assumed from the implementation approach alone.

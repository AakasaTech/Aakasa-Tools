# Claude Code Prompt — Build Tool #99: GraphQL Query Formatter

Run after tool-shell and tools #1-98 exist. Closes out the developer-
formatter family alongside SQL/JSON/XML/YAML formatters already in the
catalog — a real parser needed, not a regex-based approximation.

---

```
Build the GraphQL Query Formatter for the Aakasa Toolbox monorepo.

CONTEXT:
- Route: apps/web/app/tools/graphql-formatter/
- Uses <ToolShell> and TOOL_REGISTRY as established.
- 100% client-side. Use the `graphql` npm package (the official reference
  GraphQL.js library — install with `npm install graphql`), specifically
  its `parse` and `print` functions, which together form a proper parse-
  then-pretty-print pipeline. Do NOT attempt to format GraphQL queries via
  regex/string manipulation — GraphQL has real, non-trivial syntax
  (fragments, directives, variables, nested selections, inline fragments)
  that genuinely requires parsing into an AST to format correctly and
  validate syntax; the official library's print() function is the
  standard, correct way to get canonical formatting.
- Design tokens as established. Input/output in font-mono.

STEP 1 — Register:
  { slug: 'graphql-formatter', title: 'GraphQL Query Formatter',
    shortDescription: 'Format, validate, and minify GraphQL queries instantly.',
    category: 'developer', tier: 'free' }

STEP 2 — page.tsx: standard metadata + ToolShell. relatedTools:
['json-formatter', 'sql-formatter', 'regex-tester']. FAQ (3-4 Q&A): what
GraphQL query formatting improves (consistent indentation and structure
for readability, especially for deeply nested selections), what this tool
validates (syntax correctness only — it does NOT validate a query against
any specific GraphQL schema, since it has no knowledge of any particular
API's schema; be explicit this is a syntax formatter, not a schema
validator, since those are genuinely different capabilities), and the
privacy note.

STEP 3 — GraphQLFormatter.tsx:
- Input textarea (font-mono) accepting a GraphQL query, mutation,
  subscription, or fragment definition.
- Real-time syntax validation as the user types (debounced ~300ms) —
  parse via graphql.js's `parse()`, catching and displaying its
  GraphQLError messages (which include line/column info) clearly on
  invalid syntax, rather than a generic failure message.
- Format button: pretty-prints via `print()` with consistent indentation.
- Minify option: a compact single-line-ish representation (print() itself
  produces formatted output; for minification, strip unnecessary
  whitespace from the printed AST representation, or use print() and then
  apply a whitespace-collapse pass — whichever produces valid, compact
  GraphQL syntax) for use cases like embedding a query as a string
  constant where minimal size matters.
- Variables panel (optional but useful): a separate JSON textarea for
  GraphQL variables (the `variables` object commonly sent alongside a
  query in real API requests) — this tool doesn't execute anything, but
  displaying/formatting the variables JSON alongside the query is a
  practical, commonly-needed companion feature (reuse json-formatter's
  JSON handling/validation for this specific sub-panel rather than
  building a second JSON validator).
- CopyButton and Download (.graphql) on the formatted output.
- Sample query button (a moderately complex example with nested
  selections, a variable, and a fragment, to demonstrate real formatting
  value).

STEP 4 — Logic separation: apps/web/app/tools/graphql-formatter/utils/
formatGraphQL.ts — formatQuery(query: string): { result: string; error?: {
  message: string; line?: number; column?: number } }, wrapping graphql.js's
  parse+print pipeline with this tool's error-handling conventions, and
  minifyQuery(query: string): { result: string; error?: string }. Typed,
  no `any` beyond the graphql library's own AST types, narrowed
  appropriately.

STEP 5 — Verify: registry entry resolves.

After building, tell me:
1. Confirm parse errors surface graphql.js's actual line/column
   information clearly in the UI — test with a deliberately malformed
   query (e.g. an unclosed brace) and confirm the error message correctly
   identifies where the problem is.
2. Confirm formatting correctly handles a query containing a fragment
   definition and a variable declaration, not just a simple flat query —
   test with the sample query and confirm the output is well-formed,
   correctly-indented GraphQL.
3. Confirm the variables JSON sub-panel reused json-formatter's existing
   validation/formatting logic rather than reimplementing it.
```

## Note
**A real parser is non-negotiable here, unlike some of the simpler
formatter tools in the catalog** — GraphQL's syntax (fragments, inline
fragments, directives, nested selection sets, variable definitions) is
genuinely complex enough that a regex-or-string-manipulation approach to
formatting would break on realistic real-world queries, even though it
might work on trivial flat examples during casual testing. Using the
official graphql.js library's actual parse-then-print pipeline is what
makes this tool reliably correct rather than "works for simple cases."

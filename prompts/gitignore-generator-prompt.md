# Claude Code Prompt — Build Tool #84: .gitignore Generator

Run after tool-shell and tools #1-83 exist. Genuinely useful developer
tool with a real content-sourcing consideration: use the actual official
GitHub gitignore templates, not invented ones.

---

```
Build the .gitignore Generator for the Aakasa Toolbox monorepo.

CONTEXT:
- Route: apps/web/app/tools/gitignore-generator/
- Uses <ToolShell> and TOOL_REGISTRY as established.
- 100% client-side. Source the actual template CONTENT from GitHub's
  official, community-maintained gitignore template collection
  (github/gitignore repository, MIT-ish/CC0-style permissively licensed
  and specifically intended for exactly this kind of reuse) rather than
  writing your own from scratch — these templates are the de facto
  standard and reinventing them risks missing entries a real project
  needs. Fetch/bundle a curated, reasonably current snapshot of the most
  commonly needed templates (Node, Python, Java, Go, Rust, Ruby, PHP,
  macOS, Windows, JetBrains IDEs, VS Code, and a handful more relevant to
  a full-stack/DevOps audience like Terraform, Docker) as static bundled
  data at build time (fetched once during development via
  raw.githubusercontent.com from the github/gitignore repo, then committed
  as static files in this tool's own data folder) rather than fetching
  live from GitHub at runtime — this keeps the tool 100% client-side at
  runtime while still using authoritative, correctly-licensed content.
  Confirm the specific license terms of the github/gitignore repo before
  bundling and note it in your summary.
- Design tokens as established. Output in font-mono.

STEP 1 — Register:
  { slug: 'gitignore-generator', title: '.gitignore Generator',
    shortDescription: 'Generate a .gitignore file for your stack — Node, Python, Java, and more.',
    category: 'developer', tier: 'free' }

STEP 2 — page.tsx: standard metadata + ToolShell. relatedTools:
['license-generator', 'readme-generator', 'json-formatter'] (drop
unregistered — likely built later in this batch). FAQ (3-4 Q&A): what a
.gitignore file does (tells Git which files/patterns to exclude from
version control — build artifacts, dependencies, secrets, OS-specific
files), where the template content comes from (state explicitly it's
sourced from GitHub's official community-maintained gitignore templates,
giving appropriate credit), a note that combining multiple stack templates
(e.g. Node + macOS + JetBrains) is supported and common, and the privacy
note.

STEP 3 — GitignoreGenerator.tsx:
- Multi-select template picker: searchable checklist of available
  templates (organized by category — Languages, IDEs/Editors, Operating
  Systems, Frameworks/Tools) — the user can select several at once (e.g.
  "Node" + "macOS" + "VS Code" is an extremely common combination).
- Live-generated combined .gitignore output (font-mono), correctly
  de-duplicating any identical lines that appear across multiple selected
  templates and adding clear section-header comments separating each
  source template's contribution (e.g. "### Node ###" / "### macOS ###")
  so the output stays readable and it's clear which template contributed
  which lines.
- Custom additions: a free-text area where the user can add their own
  extra patterns, appended to the output under its own "### Custom ###"
  section.
- CopyButton and "Download .gitignore" button.
- Search/filter for the template list (given the full set may be sizable).

STEP 4 — Logic separation: apps/web/app/tools/gitignore-generator/
data/templates/ — the bundled static template content (per CONTEXT),
organized as individual files or a single typed registry mapping template
name to its content and category.
apps/web/app/tools/gitignore-generator/utils/combineTemplates.ts —
combineGitignoreTemplates(selectedTemplateNames: string[], customPatterns:
string): string, handling de-duplication and section-header formatting.
Pure, typed, no `any`.

STEP 5 — Verify: registry entry resolves.

After building, tell me:
1. Confirm the source and license of the bundled template content — state
   explicitly where the templates came from and confirm the license
   permits this kind of bundling/redistribution.
2. Confirm combining two templates that share some identical lines (e.g.
   most language templates and most IDE templates both commonly ignore
   `.DS_Store` or similar) correctly de-duplicates in the output rather
   than repeating the same line under multiple section headers.
3. State how many templates were bundled and confirm the search/filter
   works correctly across them.
```

## Note
**Content provenance matters here** — this tool's entire value is
providing correct, currently-accepted ignore patterns for each ecosystem,
and that's only true if the underlying template content comes from the
actual authoritative source (GitHub's official collection) rather than
being approximated or written fresh, which risks missing entries a real
project genuinely needs (e.g. a specific build-tool cache directory a
hand-written list might not think to include). Confirming the license
explicitly is worth doing once, given this content is being bundled into a
commercial product rather than used in a one-off script.

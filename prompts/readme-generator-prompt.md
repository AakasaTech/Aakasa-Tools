# Claude Code Prompt — Build Tool #86: README Generator

Run after tool-shell and tools #1-85 exist. Closes a natural trio with
.gitignore Generator and License Generator — a project-scaffolding set
genuinely useful to your own dev workflow.

---

```
Build the README Generator for the Aakasa Toolbox monorepo.

CONTEXT:
- Route: apps/web/app/tools/readme-generator/
- Uses <ToolShell> and TOOL_REGISTRY as established.
- 100% client-side, pure templated Markdown generation — no library needed.
- Design tokens as established. Output preview should render as actual
  formatted Markdown (reuse Markdown to HTML Converter's marked+dompurify
  setup if a live-preview is included — check that tool's utils first
  rather than adding a second Markdown-rendering dependency).

STEP 1 — Register:
  { slug: 'readme-generator', title: 'README Generator',
    shortDescription: 'Generate a well-structured README.md for your project, instantly.',
    category: 'developer', tier: 'free' }

STEP 2 — page.tsx: standard metadata + ToolShell. relatedTools:
['gitignore-generator', 'license-generator', 'markdown-to-html']. FAQ
(3-4 Q&A): what makes a good README (clear description, installation
steps, usage examples, contribution guidelines — brief, genuinely helpful
context), how the generated sections map to common conventions (badges,
table of contents, etc.), and the privacy note.

STEP 3 — ReadmeGenerator.tsx:
- Section-based form, each section optional/toggleable (only checked
  sections appear in the output):
  - Project title & one-line description
  - Badges: a small set of common badge templates (build status, license,
    version, npm/PyPI package — shields.io-style badge URLs constructed
    from user-supplied values like package name/repo — genuinely useful
    and a common README convention) with a simple picker for which badges
    to include and their parameters.
  - Table of Contents: auto-generated from whichever other sections are
    enabled, with correct Markdown anchor links (lowercased, hyphenated
    heading text, matching GitHub's actual heading-to-anchor convention)
  - About/Description (longer free-text)
  - Features (a bulleted list, add/remove items)
  - Installation (free-text or a few common preset snippets — npm install,
    pip install, etc. — as quick-fill starting points)
  - Usage (free-text, with a code-block formatting helper)
  - Configuration/Environment Variables (a simple table builder: variable
    name, description, default value — rendered as a Markdown table)
  - API/Screenshots placeholder sections (simple free-text with
    appropriate Markdown image/heading scaffolding)
  - Contributing guidelines (a few common preset paragraph templates,
    editable)
  - License (a short mention section, ideally referencing whichever
    license was chosen in License Generator if that context is available,
    otherwise a simple free-text/dropdown of common license names)
  - Contact/Acknowledgments
- Live preview: rendered Markdown-as-HTML (reusing Markdown to HTML
  Converter's sanitized rendering, per CONTEXT) alongside or toggled
  against the raw Markdown source view.
- Reorder sections (simple up/down controls, since section order is a
  real stylistic choice different projects want differently).
- CopyButton and "Download README.md" button.
- Template presets: a couple of full starting templates (e.g. "Minimal",
  "Open Source Project", "Internal Tool") that pre-check a sensible subset
  of sections with placeholder content, as a faster starting point than
  building from a fully blank form.

STEP 4 — Logic separation: apps/web/app/tools/readme-generator/utils/:
- generateReadme.ts — buildReadmeMarkdown(sections: ReadmeSectionData[]):
  string, assembling enabled sections in their configured order into final
  Markdown.
- generateToc.ts — generateTableOfContents(headings: string[]): string,
  implementing GitHub's actual heading-to-anchor-link conversion rules
  (lowercase, spaces to hyphens, strip non-alphanumeric characters except
  hyphens) correctly, since a TOC with broken anchor links is worse than
  no TOC at all.
- badgeUrls.ts — buildBadgeMarkdown(badgeType: string, params: Record<
  string, string>): string, constructing shields.io-style badge URLs and
  Markdown image syntax.

STEP 5 — Verify: registry entry resolves.

After building, tell me:
1. Confirm the auto-generated Table of Contents links actually work —
   test by generating a README with several headings, rendering the
   preview, and confirming each TOC link correctly jumps to (or would
   jump to, on an actual GitHub-rendered page) its corresponding heading's
   anchor.
2. Confirm the live preview reused Markdown to HTML Converter's existing
   sanitized rendering setup rather than adding a duplicate Markdown
   rendering path.
3. Confirm at least one full template preset (e.g. "Open Source Project")
   produces a genuinely complete, sensible-looking README when loaded
   without further edits.
```

## Note
**GitHub's specific heading-to-anchor conversion rules are the one detail
worth getting exactly right** — a Table of Contents with links that don't
match how GitHub (or most Markdown renderers) actually generates heading
anchors would be a broken, frustrating result for a feature whose entire
point is working navigation. This is a well-documented, bounded
transformation, but easy to get subtly wrong (e.g. mishandling punctuation
or multiple consecutive spaces in a heading) if implemented casually.

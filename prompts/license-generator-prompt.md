# Claude Code Prompt — Build Tool #85: Open Source License Generator

Run after tool-shell and tools #1-84 exist. Similar content-provenance
discipline to .gitignore Generator — license TEXT must be the exact,
unmodified official text, not a paraphrase.

---

```
Build the Open Source License Generator for the Aakasa Toolbox monorepo.

CONTEXT:
- Route: apps/web/app/tools/license-generator/
- Uses <ToolShell> and TOOL_REGISTRY as established.
- 100% client-side. Bundle the EXACT, VERBATIM official text of each
  supported license as static data — MIT, Apache 2.0, GPL v3, BSD 2-Clause,
  BSD 3-Clause, ISC, Mozilla Public License 2.0, Unlicense (a reasonable,
  commonly-needed set covering the vast majority of real-world project
  needs). This is one case in this entire toolbox where reproducing text
  verbatim and completely is not just acceptable but REQUIRED — license
  text has specific legal meaning and must not be paraphrased, summarized,
  or altered in any way (unlike the toolbox's general copyright-conscious
  approach to reproducing other sources' content elsewhere). Source the
  text from the licenses' own official/canonical sources (e.g.
  opensource.org, or the SPDX license list on GitHub) to ensure accuracy,
  and confirm the boilerplate placeholder conventions each license uses
  (e.g. MIT's "[year] [fullname]" pattern) are preserved exactly as
  officially specified.
- Design tokens as established. License text output in font-mono
  (monospace formatting is actually how these are conventionally
  distributed as LICENSE files).

STEP 1 — Register:
  { slug: 'license-generator', title: 'Open Source License Generator',
    shortDescription: 'Generate a LICENSE file for MIT, Apache 2.0, GPL, and more, instantly.',
    category: 'developer', tier: 'free' }

STEP 2 — page.tsx: standard metadata + ToolShell. relatedTools:
['gitignore-generator', 'readme-generator', 'changelog-generator'] (drop
unregistered). FAQ (3-4 Q&A): a brief, genuinely helpful (but not
legal-advice) comparison of when each license type is commonly chosen
(MIT/ISC/BSD for permissive, minimal-restriction use; Apache 2.0 similar
but with an explicit patent grant; GPL for copyleft/share-alike
requirements; Unlicense for public-domain-style dedication) — framed as
general informational context, not a recommendation, with an explicit
statement that choosing a license has real legal implications and this
tool doesn't provide legal advice — consulting a lawyer or a resource
like choosealicense.com is the right move for anything beyond a personal/
hobby project, and the privacy note.

STEP 3 — LicenseGenerator.tsx:
- License selector: the supported set from CONTEXT, each with a one-line
  plain description shown alongside its name in the picker.
- Placeholder fields: year (default current year) and full name/
  organization — the two most common placeholders across licenses (MIT,
  BSD, ISC all use this pattern; note in the UI when a selected license
  doesn't need these, e.g. Apache 2.0 and GPL don't have a simple
  name/year substitution in the same way — some licenses need an
  appendix/NOTICE file convention instead, handle this honestly rather
  than forcing every license into the same two-field template).
- Live-generated, VERBATIM license text (font-mono) with only the
  officially-specified placeholders substituted — no other wording
  changed.
- CopyButton and "Download LICENSE" button (no file extension, per the
  standard convention of naming this file exactly "LICENSE" or
  "LICENSE.md" — offer both naming options).
- Side-by-side comparison view (optional, nice-to-have): a compact table
  summarizing a few key permission/condition differences across licenses
  (commercial use, modification, distribution, patent grant, copyleft
  requirement) — genuinely useful at-a-glance context, similar in spirit
  to comparison tables used elsewhere, though keep this factual/neutral
  and clearly note it's a simplified summary, not a substitute for reading
  the actual license text.

STEP 4 — Logic separation: apps/web/app/tools/license-generator/
data/licenses/ — the bundled verbatim license text files, one per license,
stored as static text/template files with clearly marked placeholder
tokens (e.g. `{{YEAR}}`, `{{FULLNAME}}`) only where officially specified.
apps/web/app/tools/license-generator/utils/generateLicense.ts —
generateLicenseText(licenseId: string, placeholders: { year?: string;
fullName?: string }): string, doing simple token substitution only — no
other text transformation. Typed, no `any`.

STEP 5 — Verify: registry entry resolves.

After building, tell me:
1. Confirm each bundled license's text is verbatim/unmodified from its
   official source — state which source was used for verification (e.g.
   opensource.org, SPDX) for at least the MIT and Apache 2.0 licenses
   specifically.
2. Confirm placeholder substitution only touches the officially-designated
   placeholder tokens and doesn't alter any other license text.
3. Confirm the UI honestly handles licenses that don't fit the simple
   year/name placeholder pattern (e.g. GPL, Apache 2.0's NOTICE file
   convention) rather than forcing an incorrect substitution.
```

## Note
**This is the one tool in the entire catalog where verbatim reproduction
is the correct and required behavior**, not a copyright concern to work
around — license text has specific legal force and must be reproduced
exactly, unlike quotes or reference content elsewhere in the toolbox where
paraphrasing is the right approach. The discipline required here is the
opposite direction from usual: resist any temptation to "clean up" or
summarize the license text, and verify it against an authoritative source
rather than reproducing from memory, since even a small wording change to
a license's actual terms would misrepresent what the generated file legally
says.

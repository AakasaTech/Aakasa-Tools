# Claude Code Prompt — Build Tool #97: .env File Generator & Validator

Run after tool-shell and tools #1-96 exist. Genuinely useful developer
tool with a real, important safety consideration: this tool will very
likely see real secrets pasted into it, and needs to be treated with the
same privacy discipline as Password Strength Checker.

---

```
Build the .env File Generator & Validator for the Aakasa Toolbox monorepo.

CONTEXT:
- Route: apps/web/app/tools/env-file-tool/
- Uses <ToolShell> and TOOL_REGISTRY as established.
- 100% client-side, pure text parsing/generation — no library needed for
  the core .env format (KEY=VALUE lines, comments, quoting conventions).
- CRITICAL SAFETY NOTE: .env files very commonly contain real secrets —
  API keys, database passwords, tokens. This tool must have zero network
  requests of any kind when processing user input, and this needs to be
  stated PROMINENTLY in the UI, not just the FAQ, with the same level of
  seriousness given to Password Strength Checker's privacy framing. Do not
  add any analytics event that includes .env content, even partially or
  in hashed form.
- Design tokens as established. Values in font-mono.

STEP 1 — Register:
  { slug: 'env-file-tool', title: '.env File Generator & Validator',
    shortDescription: 'Generate and validate .env files, entirely offline in your browser.',
    category: 'developer', tier: 'free' }

STEP 2 — page.tsx: standard metadata + ToolShell. relatedTools:
['gitignore-generator', 'json-formatter', 'password-strength-checker'].
FAQ (3-4 Q&A): what .env files are and their standard format conventions
(KEY=VALUE, comments with #, quoting for values containing spaces or
special characters), a genuinely prominent, explicit privacy statement
(nothing pasted here is ever transmitted, logged, or stored — worth
stating with the same seriousness as a password tool, since .env content
routinely includes real credentials), a reminder that .env files should
typically be added to .gitignore and never committed to version control
(a genuinely helpful, relevant safety reminder for this tool's audience,
with a cross-link to the .gitignore Generator), and confirmation of the
privacy stance restated plainly.

STEP 3 — EnvFileTool.tsx:
Two modes, tabbed:

  MODE A — Generate:
  - Key/value pair builder: add rows, each with a key name and value,
    optional inline comment.
  - Grouping/section comments: allow inserting a `# Section Name` comment
    line between groups of related variables (e.g. "# Database", "# API
    Keys") for organization in the generated file.
  - Auto-quoting: values containing spaces or special characters are
    automatically wrapped in quotes in the generated output per standard
    .env conventions, values that don't need quoting are left bare —
    handle this correctly rather than quoting everything uniformly or
    nothing at all.
  - "Generate .env.example" option: alongside the real .env output, offer
    to generate a companion .env.example file with the same keys but
    placeholder/empty values (e.g. `API_KEY=` or `API_KEY=your_key_here`)
    — a genuinely standard, valuable convention for sharing which
    environment variables a project needs without exposing actual secret
    values, worth building as a first-class feature, not an afterthought.
  - Live preview of the generated .env content (font-mono).

  MODE B — Validate:
  - Paste an existing .env file's content for validation.
  - Checks performed: syntax validation (malformed lines, unmatched
    quotes, duplicate keys — flag duplicates clearly since a later
    duplicate key value would silently override an earlier one when
    actually loaded by most .env parsing libraries, which is a genuinely
    common source of confusing bugs), and a basic "looks like a real
    secret" heustic warning (NOT a security scanner — a lightweight,
    honest check for obviously placeholder-looking values like "your_key_
    here", "changeme", "TODO", or empty values, flagged as "this looks
    like it might still be a placeholder" — explicitly do NOT claim to
    detect actual leaked/exposed secrets or perform any real secret-
    scanning, that would overstate this tool's capability and could give
    false confidence; frame this feature honestly as a very basic
    incompleteness checker, not a security tool).
  - Clear list of detected issues with line numbers.

- Both modes: CopyButton and Download (.env / .env.example) buttons.

STEP 4 — Logic separation: apps/web/app/tools/env-file-tool/utils/:
- generateEnvFile.ts — buildEnvContent(entries: EnvEntry[], asExample:
  boolean): string, handling quoting rules and example-mode value
  stripping.
- validateEnvFile.ts — validateEnvContent(content: string): {
  issues: { line: number; message: string; severity: 'error' | 'warning'
  }[] }, implementing syntax checks and the honest placeholder-detection
  heuristic described above. Pure, typed, no `any`.

STEP 5 — Verify: registry entry resolves.

After building, tell me:
1. Confirm zero network requests occur at any point while using this
   tool's core functionality — describe how this was verified.
2. Confirm the duplicate-key detection correctly identifies a test .env
   file with the same key appearing twice, flagging both the line number
   and noting which value would actually take effect (typically the last
   one, per standard .env parsing behavior — confirm this convention is
   stated correctly).
3. Confirm the placeholder-detection feature's framing in the UI is
   genuinely honest about NOT being a real secret-scanner — quote the
   actual wording used.
```

## Note
**This tool's privacy stance needs the same seriousness as Password
Strength Checker's**, not the toolbox's default level of care — .env files
are one of the most common places real, valid credentials end up pasted
into a text tool, and the zero-network-requests verification is worth
treating as a hard gate. Equally important: the placeholder-detection
feature must not overstate itself as a security/secret-scanning
capability, since falsely implying "I checked this for exposed secrets"
when the tool only does basic pattern-matching on obviously-placeholder-
looking values would be actively misleading about a genuinely
security-relevant claim.

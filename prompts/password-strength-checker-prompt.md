# Claude Code Prompt — Build Tool #77: Password Strength Checker

Run after tool-shell and tools #1-76 exist. Closes a gap flagged back in
Password Generator's build — reuses its entropy calculation directly, and
needs one important safety consideration: never transmit or log what the
user types.

---

```
Build the Password Strength Checker for the Aakasa Toolbox monorepo.

CONTEXT:
- Route: apps/web/app/tools/password-strength-checker/
- Uses <ToolShell> and TOOL_REGISTRY as established.
- IMPORTANT: check apps/web/app/tools/password-generator/utils/
  generatePassword.ts first — that file already implements
  calculateEntropy and getStrengthLabel functions per its own build spec.
  Reuse those directly rather than reimplementing entropy calculation a
  second time — this tool's checker and that tool's generator should agree
  on what "strong" means, which is easiest to guarantee by sharing the
  actual calculation code, not just the concept.
- 100% client-side. This is critical for this specific tool: a password
  strength checker inherently involves the user typing a real, possibly
  currently-in-use password — under no circumstances should this input be
  sent anywhere, logged, cached, or included in analytics events. Confirm
  no network requests occur at all when using this tool's core
  functionality (no analytics event should fire containing password field
  content, even in aggregate/hashed form).
- Design tokens as established.

STEP 1 — Register:
  { slug: 'password-strength-checker', title: 'Password Strength Checker',
    shortDescription: 'Check how strong your password is, entirely offline, in your browser.',
    category: 'developer', tier: 'free' }

STEP 2 — page.tsx: standard metadata + ToolShell. relatedTools:
['password-generator', 'uuid-hash-generator', 'file-hash-checker']. FAQ
(3-4 Q&A): how strength is measured (entropy-based, considering length and
character variety — same calculation basis as this toolbox's own Password
Generator, for consistency), an explicit and prominent statement that this
tool never transmits, stores, or logs anything typed into it — genuinely
important here more than almost any other tool in the catalog, since
people may check a real password they currently use, and this needs
stating plainly and confidently, not as boilerplate, a note on common
weaknesses beyond raw entropy (e.g. dictionary words, common patterns,
reused character sequences — mention that pure entropy math doesn't catch
"password123"-style weak-but-technically-varied passwords, and that this
tool's pattern-detection, described in Step 3, tries to address this gap),
and standard password hygiene guidance kept brief and factual (unique
passwords per site, a password manager, avoiding personal info) without
being preachy.

STEP 3 — PasswordStrengthChecker.tsx:
- Password input field: MASKED by default (dots/asterisks, standard
  password input behavior) with a show/hide toggle — this is the one input
  field in the entire toolbox that should default to hidden, given its
  sensitive nature.
- Live strength analysis as the user types (debounced ~150ms):
  - Entropy in bits (reusing password-generator's calculateEntropy) and
    the strength label (weak/fair/strong/very-strong, reusing
    getStrengthLabel).
  - Visual strength meter (same visual treatment as Password Generator's
    meter, for consistency across the toolbox).
  - Estimated time-to-crack: a rough, clearly-labeled-as-approximate
    figure (e.g. "would take approximately X to crack via brute force at
    Y guesses/second") — a genuinely engaging, motivating way to
    communicate strength beyond an abstract bit count; state the assumed
    guesses-per-second figure used and that this is a simplified estimate
    (real attacks vary enormously by method — online vs. offline,
    hardware, whether the password is in a leaked-password dictionary —
    so frame this as illustrative, not precise).
- Pattern-based weakness detection (beyond raw entropy, per the FAQ note):
  flag common weak patterns even if they'd technically score reasonable
  entropy — sequential characters (abc, 123), keyboard-adjacent sequences
  (qwerty, asdf), repeated characters (aaa, 111), and common substitution
  patterns (e.g. "p@ssw0rd" — leetspeak substitutions of an otherwise
  common word) — a modest, pattern-matching-based check, not a full
  dictionary-attack simulation, but genuinely useful for catching the
  "technically has a number and a symbol but is still weak" case that
  pure entropy scoring misses.
- Practical suggestions: if the password is weak, show specific,
  actionable feedback (e.g. "add more character variety," "increase
  length," "avoid keyboard patterns like 'qwerty'") rather than only a
  score — genuinely more useful than a bare number.
- Link/mention to Password Generator (for whoever wants a fresh strong
  password instead of trying to fix their current one) — a natural,
  relevant internal cross-link, not a forced upsell.

STEP 4 — Logic separation: apps/web/app/tools/password-strength-checker/
utils/:
- detectWeakPatterns.ts — detectPatterns(password: string): { pattern:
  string; description: string }[], implementing the sequential/keyboard-
  adjacent/repeated-character/leetspeak-substitution detection described
  above as a small set of independently-testable pure functions.
- estimateCrackTime.ts — estimateCrackTime(entropyBits: number,
  guessesPerSecond?: number): string, a simple, clearly-approximate
  time-to-crack estimate with a sensible default guesses-per-second
  assumption (state the assumption explicitly in a code comment).
Import calculateEntropy and getStrengthLabel from password-generator's
existing utils rather than reimplementing — this is the central
instruction for this build.

STEP 5 — Verify: registry entry resolves, and confirm no network requests
fire (check browser devtools network tab or equivalent) when typing into
the password field.

After building, tell me:
1. Confirm explicitly: calculateEntropy and getStrengthLabel were imported
   from password-generator's utils, not reimplemented — state the exact
   import path.
2. Confirm zero network activity occurs when using this tool's core
   functionality — describe how this was verified (e.g. checked the
   network tab while typing a test password).
3. Confirm pattern detection correctly flags a password like "P@ssw0rd123"
   as containing weak patterns (leetspeak substitution of a common word,
   plus a simple trailing number sequence) DESPITE it likely scoring
   reasonable raw entropy due to character variety — this is the specific
   case that demonstrates why pattern detection adds value beyond entropy
   alone.
```

## Note
**This tool has the highest privacy stakes of anything in the catalog so
far** — unlike most tools where "nothing leaves your browser" is a nice
property, here it's the entire reason anyone would trust the tool with a
real password at all. The verification step explicitly checking for zero
network activity isn't a formality; it's the one thing that must be true
without exception. The entropy-reuse from Password Generator also matters
for a subtler reason: if the generator and checker disagreed on what
counts as "strong," a password the generator produces as its own output
could inconsistently score as merely "fair" in the checker, which would
undermine confidence in both tools.

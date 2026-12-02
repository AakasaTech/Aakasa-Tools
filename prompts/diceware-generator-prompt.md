# Claude Code Prompt — Build Tool #87: Diceware Passphrase Generator

Run after tool-shell and tools #1-86 exist. Distinct from Password
Generator — this uses the diceware method (random dictionary words) rather
than random characters, a genuinely different and popular approach with
its own security properties worth explaining honestly.

---

```
Build the Diceware Passphrase Generator for the Aakasa Toolbox monorepo.

CONTEXT:
- Route: apps/web/app/tools/diceware-generator/
- Uses <ToolShell> and TOOL_REGISTRY as established.
- Check apps/web/app/tools/password-generator/utils/ for the established
  Web Crypto API randomness pattern and entropy-calculation approach —
  this tool needs the same crypto.getRandomValues-based security
  discipline (never Math.random()), applied to word selection instead of
  character selection.
- 100% client-side. Bundle the actual, standard EFF (Electronic Frontier
  Foundation) long wordlist or the original Diceware wordlist (both are
  well-established, publicly available, and specifically created for this
  exact purpose — using a real, vetted wordlist matters for actual entropy
  guarantees, don't generate or approximate a word list yourself, since
  diceware's security properties depend on the specific list's size and
  quality) as static bundled data. Confirm the license of whichever list
  is used (both EFF's and the original Diceware list are intended for free
  public use, but confirm and note this).
- Design tokens as established.

STEP 1 — Register:
  { slug: 'diceware-generator', title: 'Diceware Passphrase Generator',
    shortDescription: 'Generate secure, memorable passphrases using the diceware method.',
    category: 'developer', tier: 'free' }

STEP 2 — page.tsx: standard metadata + ToolShell. relatedTools:
['password-generator', 'password-strength-checker', 'uuid-hash-generator'].
FAQ (3-4 Q&A): what diceware is and how it works (randomly selecting words
from a large, fixed wordlist — originally via physical dice rolls, here
via cryptographically secure random selection — to build a passphrase
that's both high-entropy and genuinely memorable, unlike a random
character string), why word COUNT matters more than word choice for
security here (each additional word multiplies the search space by the
wordlist size — explain the entropy math briefly: log2(wordlist size) bits
per word), which wordlist this tool uses and its size (state explicitly,
since entropy calculations depend on it), and confirmation the tool uses
the Web Crypto API for randomness, with nothing transmitted anywhere.

STEP 3 — DicewareGenerator.tsx:
- Word count selector (slider/input, e.g. 4-8 words, default 6 — a
  reasonable balance of memorability and security, with the FAQ/UI
  explaining more words = more security).
- Separator character selector: space (traditional), hyphen, or none
  (concatenated) — a common practical choice depending on where the
  passphrase will be typed/used.
- Capitalization option: none (all lowercase, traditional diceware), or
  capitalize each word's first letter (a common variant some services
  require or users prefer).
- Optional number/symbol insertion: an option to insert a random digit
  and/or symbol at a random position within the passphrase — note in the
  UI this is an OPTIONAL addition some services require (e.g. "must
  contain a number"), and that pure word-based diceware is already
  strong without it; framing this honestly rather than implying it's
  necessary for security.
- Live-generated passphrase, regenerating on demand (Generate button, plus
  auto-generate on initial page load).
- Displayed entropy in bits, computed correctly as
  wordCount × log2(wordlistSize), plus additional bits if number/symbol
  insertion is enabled — reuse or mirror Password Generator's entropy
  display conventions for consistency across the toolbox.
- Bulk generation: "Generate 5" option showing several passphrases at once
  for the user to pick from, consistent with the bulk-generation pattern
  established in Password Generator and UUID Generator.
- CopyButton per passphrase.

STEP 4 — Logic separation: apps/web/app/tools/diceware-generator/
data/wordlist.ts — the bundled wordlist (per CONTEXT) as a static array.
utils/generatePassphrase.ts — generatePassphrase(options: { wordCount:
number; separator: string; capitalize: boolean; includeNumber: boolean;
includeSymbol: boolean }): { passphrase: string; entropyBits: number },
using crypto.getRandomValues for word selection (implementing an unbiased
random-index selection from the wordlist — be careful of modulo bias when
mapping a random byte/value to a wordlist index; use rejection sampling or
an equivalent unbiased technique rather than a naive `randomByte % listLength`,
which introduces a slight but real statistical bias for wordlist sizes that
don't evenly divide the random source's range). Pure, typed, no `any`.

STEP 5 — Verify: registry entry resolves.

After building, tell me:
1. Confirm which wordlist was bundled (EFF long list vs. original Diceware
   vs. other), its size, and confirm its license permits this use.
2. Confirm word selection uses crypto.getRandomValues with an unbiased
   selection method (not naive modulo) — describe the specific technique
   used to avoid modulo bias.
3. Confirm the displayed entropy calculation matches wordCount ×
   log2(wordlistSize) for a test case — state the actual wordlist size and
   confirm the bits-per-word figure shown is mathematically consistent
   with it.
```

## Note
**Modulo bias in random word selection is the one subtle correctness trap**
— mapping a random byte or integer to a wordlist index via a naive
`% wordlistLength` operation introduces a slight statistical bias unless
the wordlist size happens to evenly divide the random source's range,
which very slightly weakens the passphrase's real-world randomness compared
to its theoretical entropy. This is a well-known issue with a standard fix
(rejection sampling), worth confirming was actually applied rather than
assumed unnecessary for "close enough" security-adjacent tooling — since
getting this right is specifically the kind of correctness this tool exists
to provide.

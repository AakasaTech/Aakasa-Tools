# Claude Code Prompt — Build Tool #95: Dice Roller & Coin Flip

Run after tool-shell and tools #1-94 exist. Simple, fun utility — same
crypto-randomness discipline as Wheel of Names, with the added nuance of
correctly parsing standard tabletop-gaming dice notation.

---

```
Build the Dice Roller & Coin Flip for the Aakasa Toolbox monorepo.

CONTEXT:
- Route: apps/web/app/tools/dice-roller/
- Uses <ToolShell> and TOOL_REGISTRY as established.
- 100% client-side. Use crypto.getRandomValues for all randomness
  (consistent with Password Generator/Wheel of Names' established
  standard), with proper unbiased range mapping for each die size (avoid
  naive modulo bias, same consideration flagged in Diceware Generator's
  build — use rejection sampling or an equivalent technique when mapping
  a random value to a 1-N die range).
- Design tokens as established, though this tool's visuals can lean more
  playful/game-like than the toolbox's typical restrained aesthetic —
  dice and coins are inherently physical objects worth rendering with
  some visual character (e.g. actual pip-dot layouts for standard d6
  dice, not just a number).

STEP 1 — Register:
  { slug: 'dice-roller', title: 'Dice Roller & Coin Flip',
    shortDescription: 'Roll dice or flip a coin, with support for tabletop gaming notation.',
    category: 'text-writing', tier: 'free' }

STEP 2 — page.tsx: standard metadata + ToolShell. relatedTools:
['random-picker-wheel', 'random-data-generator', 'password-generator'].
FAQ (3-4 Q&A): standard dice notation explained (e.g. "2d6+3" means roll
two 6-sided dice and add 3 to the total — a genuinely common tabletop
gaming convention worth explaining for anyone unfamiliar), confirmation of
cryptographically secure randomness (consistent messaging with other
"random" tools in this toolbox), and the privacy note.

STEP 3 — DiceRoller.tsx:
Two modes, tabbed:

  MODE A — Quick Dice:
  - Common die-type quick buttons: d4, d6, d8, d10, d12, d20, d100 —
    click to roll one of that type instantly, with a satisfying roll
    animation (a brief random-number-flicker effect settling on the final
    result, or a simple visual "roll" transition) before showing the
    result.
  - Number-of-dice selector alongside the die type (roll multiple of the
    same type at once), showing each individual die's result plus the
    sum.
  - Standard d6 dice should render with actual pip-dot layouts (the
    familiar 1-6 dot arrangements), not just a numeral, for a more
    genuine "dice" feel — this is a nice, not-much-extra-effort visual
    touch worth including specifically for d6.

  MODE B — Notation Roller:
  - A text input accepting standard dice notation (e.g. "2d6+3", "1d20",
    "4d6-1", "3d8+2d4"), parsed and rolled according to the notation.
  - Show the individual die results AND the final computed total
    (including any modifier), so users can see the breakdown, not just
    the sum.
  - Clear error handling for invalid notation (e.g. malformed input) with
    a specific message about what's wrong, plus a brief inline syntax
    hint/example.
  - Roll history: a running list of past rolls (notation + result) within
    the session.

- Coin flip (a simple, separate, always-visible small section or its own
  tab): a single Heads/Tails flip button with a flip animation, and a
  running tally of heads vs. tails counts across flips in the session
  (genuinely satisfying for anyone flipping many times to check fairness
  or settle a series of decisions).
- CopyButton on results/history.

STEP 4 — Logic separation: apps/web/app/tools/dice-roller/utils/:
- rollDie.ts — rollDie(sides: number): number, using crypto.getRandomValues
  with unbiased range mapping (rejection sampling, per CONTEXT) for a
  fair 1-to-N result.
- parseDiceNotation.ts — parseDiceNotation(notation: string): { rolls: {
  sides: number; count: number }[]; modifier: number } | { error: string },
  parsing standard "NdS+M" / "NdS-M" style notation, including multi-term
  expressions like "2d6+1d4+3" — implement a reasonably robust parser for
  the common notation patterns rather than only the simplest single-term
  case.
- rollNotation.ts — executeRoll(parsed: ParsedNotation): { individualRolls:
  number[]; total: number }, combining parseDiceNotation's output with
  rollDie to produce the full result breakdown.
All pure, typed, no `any`.

STEP 5 — Verify: registry entry resolves.

After building, tell me:
1. Confirm rollDie uses unbiased range mapping (rejection sampling or
   equivalent), not naive modulo — state the specific technique used.
2. Confirm dice notation parsing correctly handles a multi-term expression
   (e.g. "2d6+1d4+3") producing the correct combined total and showing all
   individual die results, not just the simplest single-die-type case.
3. Confirm the d6 pip-dot rendering displays the correct standard dot
   pattern for at least a few different rolled values (e.g. 1, 4, 6).
```

## Note
**Unbiased die-roll randomness is worth the same care given to Diceware's
word selection** — mapping a random source to a 1-N range via naive modulo
introduces slight statistical bias for die sizes that don't evenly divide
the random source's range (this affects d6 and d10 specifically, given
common random byte ranges), and while the practical impact for a casual
dice-rolling tool might seem minor, it's the same class of correctness
issue flagged elsewhere in this toolbox's randomness-dependent tools and
worth fixing consistently rather than only in the tools framed as
"security" tools.

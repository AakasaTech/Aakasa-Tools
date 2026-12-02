# Claude Code Prompt — Build Tool #93: Wheel of Names / Random Picker

Run after tool-shell and tools #1-92 exist. Fun, genuinely useful utility
(raffles, team assignment, decision-making) — the one real requirement is
that randomness must be provably fair, not just look random.

---

```
Build the Wheel of Names / Random Picker for the Aakasa Toolbox monorepo.

CONTEXT:
- Route: apps/web/app/tools/random-picker-wheel/
- Uses <ToolShell> and TOOL_REGISTRY as established.
- 100% client-side. Use the Web Crypto API (crypto.getRandomValues) for
  the actual random selection, NOT Math.random() — this matters here
  specifically because this tool will genuinely be used for things people
  care are fair (raffles, picking who goes first, random team assignment),
  and while Math.random() is statistically fine for most casual purposes,
  using the same crypto-grade randomness source established elsewhere in
  this toolbox (Password Generator, UUID Generator) keeps a consistent,
  defensible standard across every tool that makes a "random" claim.
- Canvas API for rendering the spinning wheel visual and its rotation
  animation — no external wheel/spinner library needed, this is a
  straightforward Canvas arc-drawing and CSS/JS rotation animation.
- Design tokens as established, though the wheel segments should use a
  varied, visually distinct color palette (reuse Color Palette Generator's
  harmony logic to generate N distinct, pleasant colors for N segments)
  rather than the toolbox's own restrained ink/paper/accent palette, since
  this tool's whole purpose is a colorful, fun visual.

STEP 1 — Register:
  { slug: 'random-picker-wheel', title: 'Wheel of Names / Random Picker',
    shortDescription: 'Spin a wheel to randomly pick a name, free and fair.',
    category: 'text-writing', tier: 'free' }

STEP 2 — page.tsx: standard metadata + ToolShell. relatedTools:
['random-data-generator', 'password-generator', 'business-name-generator'].
FAQ (3-4 Q&A): how the randomness works (cryptographically secure random
selection, the same standard used elsewhere in this toolbox for security-
sensitive tools — genuinely fair, not a fake/scripted animation), common
use cases (raffles, deciding who goes first, random team assignment,
picking a winner from entries), a note on weighted entries (per Step 3),
and the privacy note.

STEP 3 — RandomPickerWheel.tsx:
- Entry input: a textarea (one name/entry per line) OR individual add/
  remove entry fields — support both, since some users have a prepared
  list to paste and others want to add entries one at a time.
- Weighted entries (optional, genuinely useful): allow appending a weight
  to an entry (e.g. "Alice x3" or a separate weight input per entry) so
  some entries have proportionally higher selection probability — useful
  for weighted raffles (e.g. someone bought more tickets). Clearly default
  to equal weighting when not specified.
- "Remove winner after pick" toggle (default OFF) — useful for running
  multiple sequential draws from the same list without replacement (e.g.
  picking 1st, 2nd, 3rd place from one entry list) vs. leaving the winner
  in for repeated independent draws.
- Visual spinning wheel: segments sized proportionally to each entry's
  weight, colored distinctly (per CONTEXT), with a smooth spin animation
  (the FINAL resting position must correspond to the actual cryptographically
  -selected winner determined BEFORE the animation starts — the animation
  is a visual reveal of an already-determined fair result, not a separate
  visual randomization layered on top; this distinction matters for
  genuine fairness, not just for a "smooth" experience) — implement the
  animation as a deterministic spin-to-target-angle given the pre-selected
  winner's segment position, with a reasonable spin duration and easing
  (fast start, decelerating to a stop) for a satisfying feel.
- "Spin" button, disabled while a spin is in progress, with a clear winner
  announcement once the wheel stops (a prominent result display, not just
  the wheel's resting position alone — some users may have many small
  segments where the resting position is hard to read precisely).
- Spin history: a running list of past winners within the session (useful
  for the "remove after pick" sequential-draw use case, so the order of
  picks is visible).
- CopyButton on the winner announcement / history list.

STEP 4 — Logic separation: apps/web/app/tools/random-picker-wheel/utils/:
- selectWinner.ts — selectWeightedRandom(entries: { name: string; weight:
  number }[]): { winner: string; winnerIndex: number }, using
  crypto.getRandomValues for an unbiased weighted random selection
  (cumulative-weight range selection is the standard correct technique:
  build a cumulative weight array, pick a random point in the total weight
  range, find which entry's cumulative range contains it) — implement this
  correctly rather than a naive approach that doesn't properly account for
  varying weights.
- wheelRender.ts — drawWheelSegments(canvas, entries, colors): void and
  calculateSpinAnimation(targetSegmentAngle: number, currentRotation:
  number): { finalRotation: number; duration: number }, computing a
  rotation target that lands precisely on the pre-determined winning
  segment after a visually satisfying number of full rotations plus the
  final offset.

STEP 5 — Verify: registry entry resolves.

After building, tell me:
1. Confirm the winner is genuinely determined via crypto.getRandomValues
   BEFORE the spin animation begins, and that the animation is purely a
   visual reveal of that pre-determined result — describe how this was
   verified (e.g. by tracing the code flow) since this is the one thing
   that makes this tool's randomness claim actually true rather than
   theatrical.
2. Confirm weighted selection is implemented via correct cumulative-weight
   range selection — test with a simple case (e.g. two entries, one
   weighted 3x the other) and run enough trials to sanity-check the
   observed ratio roughly matches the expected 3:1 weighting (state the
   actual observed distribution across a reasonable number of test spins,
   e.g. 100+ programmatic trials, not just eyeballing a couple of manual
   spins).
3. Confirm "remove winner after pick" correctly excludes the previous
   winner from subsequent spins' entry pool.
```

## Note
**The winner must be determined before the animation starts, not derived
from where the animation happens to stop** — this is the one detail that
determines whether this tool's "fair random pick" claim is actually true.
A naive implementation might animate a spin to an arbitrary/random-looking
stopping angle and then read off whichever segment that angle lands on,
which sounds equivalent but subtly isn't, depending on how segment
boundaries and rotation math interact — the robust approach is: pick the
winner first via crypto-secure weighted selection, then compute an
animation that's guaranteed to land on that predetermined segment. Worth
confirming this distinction was actually implemented correctly.

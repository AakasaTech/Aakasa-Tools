# Claude Code Prompt — Build Tool #88: Morse Code Translator

Run after tool-shell and tools #1-87 exist. Fun, fast, low-risk build —
the one nice-to-have feature (audio playback) is worth doing properly
since it's what makes this tool genuinely more interesting than a plain
text lookup table.

---

```
Build the Morse Code Translator for the Aakasa Toolbox monorepo.

CONTEXT:
- Route: apps/web/app/tools/morse-code-translator/
- Uses <ToolShell> and TOOL_REGISTRY as established.
- 100% client-side, pure lookup-table-based text transform for the
  encode/decode logic — no library needed. For AUDIO playback (playing the
  Morse code as actual beeps), use the native Web Audio API
  (OscillatorNode) to generate tones programmatically — no audio file
  assets needed, tones are synthesized directly.
- Design tokens as established. Morse output in font-mono (dots/dashes
  benefit from monospace alignment).

STEP 1 — Register:
  { slug: 'morse-code-translator', title: 'Morse Code Translator',
    shortDescription: 'Translate text to Morse code and back, with audio playback.',
    category: 'text-writing', tier: 'free' }

STEP 2 — page.tsx: standard metadata + ToolShell. relatedTools:
['text-reverser', 'case-converter', 'ascii-art-generator']. FAQ (3-4 Q&A):
what Morse code is (brief history/context — genuinely interesting, low
effort to include), the standard timing convention (a dash is 3x the
duration of a dot, inter-element gap is 1 dot-length, inter-letter gap is
3 dot-lengths, inter-word gap is 7 dot-lengths — mention this since it's
what makes the audio playback and the "." vs "-" visual spacing
meaningful, not arbitrary), and the privacy note.

STEP 3 — MorseCodeTranslator.tsx:
- Direction toggle: Text → Morse / Morse → Text.
- Two-pane layout: input and live-translated output (font-mono for the
  Morse side).
- Text → Morse: standard international Morse code mapping (letters,
  numbers, common punctuation), using "/" or a clear space-based
  convention to separate words, "." and "-" for dots/dashes with proper
  inter-letter spacing.
- Morse → Text: parse dots/dashes/spaces back to text, with graceful
  handling of unrecognized sequences (show what couldn't be decoded rather
  than silently dropping characters or crashing).
- Audio playback: a "Play" button that sounds out the current Morse output
  using Web Audio API oscillator tones, correctly following the standard
  timing ratios described in the FAQ (implement dot/dash/gap durations as
  actual proportional timings, not arbitrary fixed delays, so the audio
  genuinely resembles real Morse code rhythm). Include a playback speed
  control (adjusts the base dot-duration, scaling all other timings
  proportionally) and a tone frequency control (a reasonable default like
  600-800 Hz, adjustable).
- Visual playback indicator: highlight the currently-playing letter/symbol
  in the output text as audio plays, so users can follow along visually
  (genuinely useful for anyone actually trying to learn Morse code by ear).
- CopyButton on the output.
- Reference chart (collapsible): the full Morse code alphabet/number
  table, for reference/learning.

STEP 4 — Logic separation: apps/web/app/tools/morse-code-translator/
utils/:
- morseMap.ts — the static bidirectional lookup table (character ↔ Morse
  sequence).
- morseTranslate.ts — textToMorse(text: string): string, morseToText
  (morse: string): { result: string; unrecognized: string[] }. Pure,
  typed, no `any`.
- morseAudio.ts — playMorseAudio(morse: string, options: { wpm: number;
  frequency: number }, onSymbolStart?: (index: number) => void): Promise
  <void>, implementing the Web Audio oscillator-based playback with
  correct proportional timing (standard PARIS-based WPM calculation: dot
  duration in ms = 1200 / wpm, with dash/gap durations derived
  proportionally per the standard ratios), calling the optional callback
  to drive the visual highlight-as-it-plays feature.

STEP 5 — Verify: registry entry resolves.

After building, tell me:
1. Confirm audio playback uses correct proportional timing (dash = 3x dot
   duration, inter-letter gap = 3x dot, inter-word gap = 7x dot) rather
   than arbitrary fixed delays — state the actual millisecond values
   computed for a test WPM setting and confirm they follow these ratios.
2. Confirm the visual highlight-while-playing feature stays synchronized
   with the actual audio timing (test by playing a short phrase and
   confirming the highlighted symbol changes in sync with the audible
   tones, not noticeably ahead or behind).
```

## Note
**Correct proportional timing is what separates genuine Morse code audio
from "beeps of arbitrary length"** — the standard dot/dash/gap ratios are
well-defined and specific, and getting them right (rather than using
approximate fixed delays) is the difference between an audio feature that
actually teaches/resembles real Morse code rhythm and one that's just
decorative noise. This is worth verifying with actual computed timing
values rather than trusting the implementation "sounds about right."

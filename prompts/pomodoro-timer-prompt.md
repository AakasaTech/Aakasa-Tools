# Claude Code Prompt — Build Tool #94: Pomodoro Timer

Run after tool-shell and tools #1-93 exist. Simple, genuinely useful daily-
use tool — the one real technical consideration is keeping the timer
accurate even when the browser tab is backgrounded/throttled.

---

```
Build the Pomodoro Timer for the Aakasa Toolbox monorepo.

CONTEXT:
- Route: apps/web/app/tools/pomodoro-timer/
- Uses <ToolShell> and TOOL_REGISTRY as established.
- 100% client-side. IMPORTANT TIMING NOTE: browsers throttle JavaScript
  timers (setInterval/setTimeout) in background/inactive tabs, which means
  a naive countdown implemented via repeated setInterval ticks will drift
  or run slow if the user switches away from the tab — a common, easy-to-
  miss bug in browser-based timer tools. Implement the countdown based on
  an actual END TIMESTAMP (calculated once when the timer starts:
  endTime = Date.now() + durationMs) and compute remaining time by
  comparing the CURRENT time against that fixed end timestamp on each
  tick/render, rather than decrementing a counter once per interval tick —
  this way, even if ticks are delayed/throttled while backgrounded, the
  displayed remaining time is always calculated correctly relative to
  actual wall-clock time when the tab becomes active again, rather than
  having silently drifted.
- Use the Web Audio API or a bundled short notification sound for the
  session-end alert (a simple synthesized tone via OscillatorNode, similar
  approach to Morse Code Translator's audio, is sufficient — no need for
  an external audio file asset).
- Design tokens as established. Large, prominent time display — this is
  primarily a glanceable, ambient-use tool.

STEP 1 — Register:
  { slug: 'pomodoro-timer', title: 'Pomodoro Timer',
    shortDescription: 'A simple, customizable Pomodoro focus timer, free.',
    category: 'text-writing', tier: 'free' }

STEP 2 — page.tsx: standard metadata + ToolShell. relatedTools:
['random-picker-wheel', 'word-counter', 'age-calculator'] (loosely related
via general "everyday utility" category — adjust if better fits emerge).
FAQ (3-4 Q&A): what the Pomodoro Technique is (brief — work in focused
intervals with short breaks, traditionally 25 minutes work / 5 minutes
break, with a longer break after a set number of cycles), how this tool
handles browser tab backgrounding (state honestly that the timer stays
accurate even if you switch tabs, per the CONTEXT technique — a genuinely
reassuring thing to state explicitly since it's a common failure point for
browser timers), whether notifications work if the browser is minimized
(mention the Notification API usage if implemented, and that permission
must be granted), and the privacy note.

STEP 3 — PomodoroTimer.tsx:
- Large countdown display (MM:SS), with a visual progress ring/bar showing
  elapsed vs. remaining time for the current session.
- Session type indicator: Focus / Short Break / Long Break, with distinct
  visual treatment (e.g. a color shift) per type.
- Configurable durations: focus length, short break length, long break
  length, and number of focus sessions before a long break (all default
  to the traditional 25/5/15/4 values, fully editable).
- Start/Pause/Reset controls.
- Auto-advance toggle: automatically start the next session (break or
  focus) when the current one ends, vs. requiring manual start for each
  segment — default to manual start with a clear "Start Break" prompt,
  since auto-starting can feel presumptuous, but offer auto-advance as an
  opt-in for users who want a fully hands-off flow.
- Session counter: track and display completed focus sessions in the
  current cycle (e.g. "Session 2 of 4").
- Audio notification on session end (per CONTEXT), with a mute toggle.
- Browser notification (optional, using the Notification API with
  explicit permission request) so users get an alert even if they've
  switched to another tab/application — request permission only when the
  user explicitly enables this option, not automatically on page load.
- Tab title update: change the browser tab's title to show the remaining
  time (e.g. "24:35 - Focus") so the timer is visible even when the tool's
  tab isn't the active one — a small, genuinely useful touch for this
  specific kind of ambient tool.

STEP 4 — Logic separation: apps/web/app/tools/pomodoro-timer/utils/
timerLogic.ts — calculateRemainingTime(endTimestamp: number): number
(the core drift-resistant calculation per CONTEXT), plus
getNextSessionType(currentType, completedSessions, sessionsUntilLongBreak):
SessionType, determining what session comes next in the cycle. Pure,
typed, no `any`.

STEP 5 — Verify: registry entry resolves.

After building, tell me:
1. Confirm the timer uses the end-timestamp-comparison approach (per
   CONTEXT) rather than tick-based decrementing — describe the actual
   implementation and confirm it would remain accurate if the tab were
   backgrounded for an extended period (state how this was verified, e.g.
   by tracing the calculation logic, since actually backgrounding a tab
   for a long test period isn't practical to verify live).
2. Confirm the tab title updates correctly with the live remaining time.
3. Confirm the session-cycle logic (focus → short break → focus → ... →
   long break after N sessions) correctly cycles through the configured
   pattern — test with a short configured cycle (e.g. 2 sessions before
   long break) and confirm the sequence is correct.
```

## Note
**Timer drift from browser tab throttling is the one genuine technical
trap in an otherwise simple tool** — background tabs get their JS timers
throttled by the browser (often to once per second or slower, sometimes
more aggressively), and a countdown that simply decrements a counter once
per interval tick will show incorrect (too-slow) elapsed time if the user
switches away and back. Calculating remaining time from a fixed end
timestamp compared against the current wall-clock time on each render
sidesteps this entirely, since it's self-correcting regardless of how
delayed the actual tick callbacks were.

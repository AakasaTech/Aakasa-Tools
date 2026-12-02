import {
  calculateRemainingTime,
  getNextSessionType,
  getSessionDurationMs,
  type SessionType,
  type TimerSettings,
} from './timerLogic';

/**
 * The timer's state machine as a pure reducer, so the whole session cycle
 * can be exercised without a browser. Every time-dependent action carries
 * the current time in `now` rather than reading the clock itself.
 *
 * While running, the single source of truth for time is `endTimestamp`. When
 * not running, it is `remainingMs`.
 */

export type TimerStatus = 'idle' | 'running' | 'paused';

export interface TimerState {
  sessionType: SessionType;
  status: TimerStatus;
  /** Focus sessions completed in the current cycle (resets after the long break). */
  completedInCycle: number;
  /** Focus sessions completed since the page was opened. */
  totalFocusCompleted: number;
  /** Full length of the current session, fixed when it began (settings edits mid-session don't change it). */
  durationMs: number;
  /** Time left when idle or paused. Ignored while running. */
  remainingMs: number;
  /** Wall-clock time the running session ends at; null unless running. */
  endTimestamp: number | null;
}

export type TimerAction =
  | { type: 'start'; now: number }
  | { type: 'pause'; now: number }
  /** Puts the current session back to its full length, stopped. */
  | { type: 'reset'; settings: TimerSettings }
  /** Jumps to the next session without counting the current one as completed. */
  | { type: 'skip'; settings: TimerSettings }
  /** The running session reached zero. */
  | { type: 'complete'; now: number; settings: TimerSettings; autoAdvance: boolean }
  /** Back to the first focus session of a fresh cycle. */
  | { type: 'restart-cycle'; settings: TimerSettings }
  /** Settings were edited: an untouched, stopped session picks up the new length. */
  | { type: 'settings-changed'; settings: TimerSettings };

export function createInitialState(settings: TimerSettings): TimerState {
  return {
    sessionType: 'focus',
    status: 'idle',
    completedInCycle: 0,
    totalFocusCompleted: 0,
    durationMs: getSessionDurationMs('focus', settings),
    remainingMs: getSessionDurationMs('focus', settings),
    endTimestamp: null,
  };
}

/** Time left right now, whichever way the state currently stores it. */
export function getRemainingMs(state: TimerState, now: number): number {
  return state.status === 'running' && state.endTimestamp !== null ? calculateRemainingTime(state.endTimestamp, now) : state.remainingMs;
}

function idleSession(state: TimerState, sessionType: SessionType, settings: TimerSettings): TimerState {
  return {
    ...state,
    sessionType,
    status: 'idle',
    durationMs: getSessionDurationMs(sessionType, settings),
    remainingMs: getSessionDurationMs(sessionType, settings),
    endTimestamp: null,
  };
}

export function timerReducer(state: TimerState, action: TimerAction): TimerState {
  switch (action.type) {
    case 'start': {
      if (state.status === 'running') return state;
      return { ...state, status: 'running', endTimestamp: action.now + state.remainingMs };
    }

    case 'pause': {
      if (state.status !== 'running' || state.endTimestamp === null) return state;
      return { ...state, status: 'paused', remainingMs: calculateRemainingTime(state.endTimestamp, action.now), endTimestamp: null };
    }

    case 'reset':
      return idleSession(state, state.sessionType, action.settings);

    case 'skip': {
      const next = getNextSessionType(state.sessionType, state.completedInCycle, action.settings.sessionsUntilLongBreak);
      const afterLongBreak = state.sessionType === 'long-break';
      return idleSession({ ...state, completedInCycle: afterLongBreak ? 0 : state.completedInCycle }, next, action.settings);
    }

    case 'complete': {
      if (state.status !== 'running') return state;
      const finished = state.sessionType;
      const completedInCycle = finished === 'focus' ? state.completedInCycle + 1 : state.completedInCycle;
      const next = getNextSessionType(finished, completedInCycle, action.settings.sessionsUntilLongBreak);
      const advanced: TimerState = {
        ...state,
        completedInCycle: finished === 'long-break' ? 0 : completedInCycle,
        totalFocusCompleted: finished === 'focus' ? state.totalFocusCompleted + 1 : state.totalFocusCompleted,
      };
      const stopped = idleSession(advanced, next, action.settings);
      if (!action.autoAdvance) return stopped;

      // Chain from when the old session was due to end so the schedule doesn't
      // slip by however late this was noticed; if even that has already
      // passed, start the new session fresh from now.
      const duration = getSessionDurationMs(next, action.settings);
      const chainedEnd = (state.endTimestamp ?? action.now) + duration;
      return { ...stopped, status: 'running', endTimestamp: chainedEnd > action.now ? chainedEnd : action.now + duration };
    }

    case 'restart-cycle':
      return idleSession({ ...state, completedInCycle: 0 }, 'focus', action.settings);

    case 'settings-changed':
      return state.status === 'idle'
        ? {
            ...state,
            durationMs: getSessionDurationMs(state.sessionType, action.settings),
            remainingMs: getSessionDurationMs(state.sessionType, action.settings),
          }
        : state;

    default:
      return state;
  }
}

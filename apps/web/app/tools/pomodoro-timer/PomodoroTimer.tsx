'use client';

import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { Button, Checkbox } from '@aakasa/ui';
import { primeAudio, playAlertTone } from './utils/alertSound';
import { getNotificationPermission, requestNotificationPermission, showSessionNotification, type NotificationSupport } from './utils/notify';
import {
  DEFAULT_SETTINGS,
  SESSION_LABELS,
  SETTING_LIMITS,
  calculateRemainingTime,
  clampSetting,
  formatClock,
  formatTabTitle,
  getCycleLabel,
  getElapsedFraction,
  getNextSessionType,
  type SessionType,
  type TimerSettings,
} from './utils/timerLogic';
import { createInitialState, getRemainingMs, timerReducer } from './utils/timerMachine';
import { useTicker } from './useTicker';

const TICK_MS = 250;
const STORAGE_KEY = 'aakasa-pomodoro-settings-v1';

interface StoredPreferences {
  settings: TimerSettings;
  autoAdvance: boolean;
  muted: boolean;
  notifications: boolean;
}

const SESSION_STYLES: Record<SessionType, { ring: string; text: string; pill: string; button: string }> = {
  focus: { ring: 'stroke-danger', text: 'text-danger', pill: 'bg-danger/10 text-danger', button: 'bg-danger text-white hover:bg-danger/90' },
  'short-break': {
    ring: 'stroke-success',
    text: 'text-success',
    pill: 'bg-success/10 text-success',
    button: 'bg-success text-white hover:bg-success/90',
  },
  'long-break': { ring: 'stroke-accent', text: 'text-accent', pill: 'bg-accent/10 text-accent', button: 'bg-accent text-white hover:bg-accent/90' },
};

const RING_RADIUS = 130;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

function loadPreferences(): StoredPreferences | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredPreferences> & { settings?: Partial<TimerSettings> };
    const stored: Partial<TimerSettings> = parsed.settings ?? {};
    return {
      settings: {
        focusMinutes: clampSetting('focusMinutes', Number(stored.focusMinutes)),
        shortBreakMinutes: clampSetting('shortBreakMinutes', Number(stored.shortBreakMinutes)),
        longBreakMinutes: clampSetting('longBreakMinutes', Number(stored.longBreakMinutes)),
        sessionsUntilLongBreak: clampSetting('sessionsUntilLongBreak', Number(stored.sessionsUntilLongBreak)),
      },
      autoAdvance: parsed.autoAdvance === true,
      muted: parsed.muted === true,
      notifications: parsed.notifications === true,
    };
  } catch {
    return null;
  }
}

function savePreferences(preferences: StoredPreferences): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
  } catch {
    // Storage unavailable (private mode, blocked) — preferences just won't persist.
  }
}

export function PomodoroTimer() {
  const [settings, setSettings] = useState<TimerSettings>(DEFAULT_SETTINGS);
  const [autoAdvance, setAutoAdvance] = useState(false);
  const [muted, setMuted] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [notificationNote, setNotificationNote] = useState<string | null>(null);
  const [permission, setPermission] = useState<NotificationSupport>('default');
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);
  /** Set when a session ends in manual mode, so the UI (and tab title) can prompt for the next start. */
  const [awaitingStart, setAwaitingStart] = useState<string | null>(null);
  const [, setRenderTick] = useState(0);

  const [state, dispatch] = useReducer(timerReducer, DEFAULT_SETTINGS, createInitialState);

  // Latest values for use inside the ticker callback without re-subscribing it.
  const stateRef = useRef(state);
  stateRef.current = state;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const autoAdvanceRef = useRef(autoAdvance);
  autoAdvanceRef.current = autoAdvance;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const notificationsRef = useRef(notificationsEnabled);
  notificationsRef.current = notificationsEnabled;
  /** The end timestamp whose completion has already been handled, so a late and an early tick can't both fire it. */
  const handledEndRef = useRef<number | null>(null);
  const originalTitleRef = useRef<string | null>(null);

  // Load saved preferences once, after mount (not during render, to keep server and client markup identical).
  useEffect(() => {
    setPermission(getNotificationPermission());
    const saved = loadPreferences();
    if (saved) {
      setSettings(saved.settings);
      setAutoAdvance(saved.autoAdvance);
      setMuted(saved.muted);
      // Only trust a saved "on" if the browser still allows notifications.
      setNotificationsEnabled(saved.notifications && getNotificationPermission() === 'granted');
      dispatch({ type: 'settings-changed', settings: saved.settings });
    }
    setPreferencesLoaded(true);
  }, []);

  useEffect(() => {
    if (!preferencesLoaded) return;
    savePreferences({ settings, autoAdvance, muted, notifications: notificationsEnabled });
  }, [preferencesLoaded, settings, autoAdvance, muted, notificationsEnabled]);

  useEffect(() => {
    dispatch({ type: 'settings-changed', settings });
  }, [settings]);

  /** Looks at the real clock; ends the session if its end time has passed. Safe to call as often as you like. */
  const checkClock = useCallback(() => {
    const current = stateRef.current;
    if (current.status !== 'running' || current.endTimestamp === null) return;

    const now = Date.now();
    if (calculateRemainingTime(current.endTimestamp, now) > 0) {
      setRenderTick((tick) => tick + 1);
      return;
    }
    if (handledEndRef.current === current.endTimestamp) return;
    handledEndRef.current = current.endTimestamp;

    const finished = current.sessionType;
    const completedInCycle = finished === 'focus' ? current.completedInCycle + 1 : current.completedInCycle;
    const next = getNextSessionType(finished, completedInCycle, settingsRef.current.sessionsUntilLongBreak);
    const auto = autoAdvanceRef.current;

    if (!mutedRef.current) {
      void playAlertTone(finished === 'focus' ? 'focus-complete' : 'break-complete');
    }
    if (notificationsRef.current && (document.visibilityState !== 'visible' || !document.hasFocus())) {
      showSessionNotification(
        finished === 'focus' ? 'Focus session complete' : 'Break over',
        auto ? `${SESSION_LABELS[next]} started.` : `Ready when you are: ${SESSION_LABELS[next]}.`
      );
    }

    setAwaitingStart(auto ? null : `${SESSION_LABELS[finished]} complete — ready for ${SESSION_LABELS[next]}`);
    dispatch({ type: 'complete', now, settings: settingsRef.current, autoAdvance: auto });
  }, []);

  useTicker(state.status === 'running', checkClock, TICK_MS);

  // When the tab becomes visible again, re-read the clock immediately rather than waiting for the next tick.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') checkClock();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [checkClock]);

  const now = Date.now();
  const remainingMs = getRemainingMs(state, now);
  const totalMs = state.durationMs;
  const elapsed = state.status === 'idle' ? 0 : getElapsedFraction(remainingMs, totalMs);
  const styles = SESSION_STYLES[state.sessionType];
  const clock = formatClock(remainingMs);

  // Live tab title: "24:35 - Focus" while running, "⏸ 24:35 - Focus" while paused.
  const tabTitle =
    state.status !== 'idle'
      ? formatTabTitle(state.sessionType, remainingMs, state.status === 'paused')
      : awaitingStart
        ? `🔔 ${SESSION_LABELS[state.sessionType]} ready`
        : null;
  useEffect(() => {
    if (originalTitleRef.current === null) originalTitleRef.current = document.title;
    document.title = tabTitle ?? originalTitleRef.current;
  }, [tabTitle]);
  useEffect(
    () => () => {
      if (originalTitleRef.current !== null) document.title = originalTitleRef.current;
    },
    []
  );

  function handlePrimary() {
    if (state.status === 'running') {
      dispatch({ type: 'pause', now: Date.now() });
      return;
    }
    primeAudio();
    setAwaitingStart(null);
    dispatch({ type: 'start', now: Date.now() });
  }

  function handleReset() {
    setAwaitingStart(null);
    handledEndRef.current = null;
    dispatch({ type: 'reset', settings });
  }

  function handleSkip() {
    setAwaitingStart(null);
    dispatch({ type: 'skip', settings });
  }

  function handleRestartCycle() {
    setAwaitingStart(null);
    dispatch({ type: 'restart-cycle', settings });
  }

  function updateSetting(key: keyof TimerSettings, value: number) {
    setSettings((current) => ({ ...current, [key]: value }));
  }

  async function handleNotificationsToggle(checked: boolean) {
    setNotificationNote(null);
    if (!checked) {
      setNotificationsEnabled(false);
      return;
    }
    // Permission is requested here, from the user's own click, and nowhere else.
    const result = await requestNotificationPermission();
    setPermission(result);
    if (result === 'granted') {
      setNotificationsEnabled(true);
    } else {
      setNotificationsEnabled(false);
      setNotificationNote(
        result === 'unsupported'
          ? 'This browser does not support notifications.'
          : 'Notifications are blocked for this site. Allow them in your browser\'s site settings, then tick this again.'
      );
    }
  }

  const primaryLabel =
    state.status === 'running'
      ? 'Pause'
      : state.status === 'paused'
        ? 'Resume'
        : `Start ${SESSION_LABELS[state.sessionType]}`;
  const dots = Array.from({ length: settings.sessionsUntilLongBreak }, (_, index) => index);
  const isPristine = state.status === 'idle' && remainingMs === totalMs;

  return (
    <div className="flex flex-col gap-6">
      <div className="mx-auto flex w-full max-w-md flex-col items-center gap-4">
        <div role="group" aria-label="Current session" className="flex gap-1 rounded-full bg-ink/5 p-1 dark:bg-paper/10">
          {(Object.keys(SESSION_LABELS) as SessionType[]).map((type) => (
            <span
              key={type}
              aria-current={state.sessionType === type ? 'step' : undefined}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                state.sessionType === type ? SESSION_STYLES[type].pill : 'text-ink/40 dark:text-paper/40'
              }`}
            >
              {SESSION_LABELS[type]}
            </span>
          ))}
        </div>

        <div className="relative aspect-square w-full max-w-[340px]">
          <svg viewBox="0 0 300 300" className="h-full w-full -rotate-90" aria-hidden="true">
            <circle cx="150" cy="150" r={RING_RADIUS} fill="none" strokeWidth="14" className="stroke-ink/10 dark:stroke-paper/10" />
            <circle
              data-testid="progress-ring"
              cx="150"
              cy="150"
              r={RING_RADIUS}
              fill="none"
              strokeWidth="14"
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={RING_CIRCUMFERENCE * elapsed}
              className={`${styles.ring} transition-[stroke-dashoffset] duration-300 ease-linear`}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
            <span className={`text-xs font-medium uppercase tracking-widest ${styles.text}`}>{SESSION_LABELS[state.sessionType]}</span>
            <span
              role="timer"
              aria-label={`${clock} remaining in ${SESSION_LABELS[state.sessionType]}`}
              className="font-mono text-6xl font-bold tabular-nums text-ink sm:text-7xl dark:text-paper"
            >
              {clock}
            </span>
            <span className="text-xs text-ink/50 dark:text-paper/50">
              {getCycleLabel(state.sessionType, state.completedInCycle, settings.sessionsUntilLongBreak)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5" aria-hidden="true">
          {dots.map((index) => (
            <span
              key={index}
              className={`h-2.5 w-2.5 rounded-full transition-colors ${
                index < state.completedInCycle || state.sessionType === 'long-break'
                  ? 'bg-danger'
                  : index === state.completedInCycle && state.sessionType === 'focus'
                    ? 'border-2 border-danger'
                    : 'bg-ink/15 dark:bg-paper/20'
              }`}
            />
          ))}
        </div>

        <div role="status" aria-live="polite" className="min-h-[1.25rem] text-center text-sm text-ink/70 dark:text-paper/70">
          {state.status === 'idle' && awaitingStart ? awaitingStart : ''}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={handlePrimary}
            className={`inline-flex h-12 min-w-40 items-center justify-center rounded-md px-6 text-base font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
              state.status === 'running' ? 'bg-ink/10 text-ink hover:bg-ink/15 dark:bg-paper/10 dark:text-paper dark:hover:bg-paper/20' : styles.button
            }`}
          >
            {primaryLabel}
          </button>
          <Button variant="secondary" size="md" onClick={handleReset} disabled={isPristine}>
            Reset
          </Button>
          <Button variant="ghost" size="md" onClick={handleSkip}>
            Skip
          </Button>
        </div>
        <p className="text-xs text-ink/50 dark:text-paper/50">
          {state.totalFocusCompleted} focus {state.totalFocusCompleted === 1 ? 'session' : 'sessions'} completed
          {state.totalFocusCompleted > 0 || state.completedInCycle > 0 ? (
            <>
              {' · '}
              <button type="button" onClick={handleRestartCycle} className="underline hover:text-ink dark:hover:text-paper">
                restart cycle
              </button>
            </>
          ) : null}
        </p>
      </div>

      <div className="flex flex-col gap-4 rounded-md border border-ink/10 p-4 dark:border-paper/10">
        <h2 className="text-sm font-medium text-ink dark:text-paper">Settings</h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <SettingField label="Focus (min)" settingKey="focusMinutes" value={settings.focusMinutes} onCommit={updateSetting} />
          <SettingField label="Short break (min)" settingKey="shortBreakMinutes" value={settings.shortBreakMinutes} onCommit={updateSetting} />
          <SettingField label="Long break (min)" settingKey="longBreakMinutes" value={settings.longBreakMinutes} onCommit={updateSetting} />
          <SettingField label="Sessions before long break" settingKey="sessionsUntilLongBreak" value={settings.sessionsUntilLongBreak} onCommit={updateSetting} />
        </div>
        {state.status !== 'idle' && (
          <p className="text-xs text-ink/50 dark:text-paper/50">Changes to lengths apply from the next session.</p>
        )}

        <div className="flex flex-col gap-2">
          <Checkbox label="Auto-start the next session" checked={autoAdvance} onChange={(event) => setAutoAdvance(event.target.checked)} />
          <p className="-mt-1 pl-6 text-xs text-ink/50 dark:text-paper/50">
            Off by default: when a session ends the timer waits for you to press Start.
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Checkbox label="Mute sound" checked={muted} onChange={(event) => setMuted(event.target.checked)} />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                primeAudio();
                void playAlertTone('focus-complete');
              }}
              disabled={muted}
            >
              Test sound
            </Button>
          </div>
          <Checkbox
            label="Desktop notification when a session ends"
            checked={notificationsEnabled}
            onChange={(event) => void handleNotificationsToggle(event.target.checked)}
            disabled={permission === 'unsupported'}
          />
          {(notificationNote || permission === 'denied' || permission === 'unsupported') && (
            <p className="pl-6 text-xs text-danger">
              {notificationNote ??
                (permission === 'unsupported'
                  ? 'This browser does not support notifications.'
                  : 'Notifications are blocked for this site in your browser settings.')}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

interface SettingFieldProps {
  label: string;
  settingKey: keyof TimerSettings;
  value: number;
  onCommit: (key: keyof TimerSettings, value: number) => void;
}

/** A number field that lets you clear and retype freely, applying each valid value as you type and tidying up on blur. */
function SettingField({ label, settingKey, value, onCommit }: SettingFieldProps) {
  const [draft, setDraft] = useState(String(value));
  const { min, max } = SETTING_LIMITS[settingKey];

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  return (
    <label className="flex flex-col gap-1 text-xs text-ink/60 dark:text-paper/60">
      {label}
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        step={1}
        value={draft}
        onChange={(event) => {
          setDraft(event.target.value);
          const parsed = Number(event.target.value);
          if (event.target.value !== '' && Number.isInteger(parsed) && parsed >= min && parsed <= max) {
            onCommit(settingKey, parsed);
          }
        }}
        onBlur={() => setDraft(String(value))}
        className="h-10 rounded-md border border-ink/10 bg-paper px-3 text-sm text-ink outline-none focus:border-accent dark:border-paper/10 dark:bg-ink dark:text-paper"
      />
    </label>
  );
}

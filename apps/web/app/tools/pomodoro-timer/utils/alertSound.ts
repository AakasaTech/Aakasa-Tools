export type AlertKind = 'focus-complete' | 'break-complete';

let audioContext: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined' || typeof window.AudioContext !== 'function') return null;
  audioContext ??= new window.AudioContext();
  return audioContext;
}

/**
 * Creates and resumes the audio context. Browsers only allow audio to start
 * after a user gesture, so call this from the Start button's click handler;
 * a later session-end tone (which has no gesture of its own) can then play.
 */
export function primeAudio(): void {
  const context = getContext();
  if (context && context.state === 'suspended') {
    void context.resume();
  }
}

/** Rising notes for "time for a break", falling notes for "back to focus". */
const NOTES: Record<AlertKind, readonly number[]> = {
  'focus-complete': [659.25, 783.99, 987.77],
  'break-complete': [783.99, 659.25, 523.25],
};

const NOTE_MS = 220;
const NOTE_GAP_MS = 60;

/**
 * Plays a short three-note chime synthesized with OscillatorNodes — no audio
 * file. Each note has a quick fade in/out so it doesn't click. Resolves once
 * it has finished, or immediately if audio is unavailable.
 */
export function playAlertTone(kind: AlertKind): Promise<void> {
  const context = getContext();
  if (!context) return Promise.resolve();
  if (context.state === 'suspended') {
    void context.resume();
  }

  const start = context.currentTime + 0.02;
  const noteSeconds = NOTE_MS / 1000;
  const stepSeconds = (NOTE_MS + NOTE_GAP_MS) / 1000;

  NOTES[kind].forEach((frequency, index) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const noteStart = start + index * stepSeconds;
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0, noteStart);
    gain.gain.linearRampToValueAtTime(0.25, noteStart + 0.02);
    gain.gain.linearRampToValueAtTime(0, noteStart + noteSeconds);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(noteStart);
    oscillator.stop(noteStart + noteSeconds + 0.02);
  });

  const totalMs = NOTES[kind].length * (NOTE_MS + NOTE_GAP_MS);
  return new Promise((resolve) => setTimeout(resolve, totalMs));
}

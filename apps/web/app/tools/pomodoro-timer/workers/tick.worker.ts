/**
 * A heartbeat that runs off the page's main thread. Browsers heavily throttle
 * timers on background tabs' main thread, but a dedicated worker's timer is
 * not subject to that, so this keeps the tab title and the session-end alert
 * responsive while the tab is hidden. The worker carries no time information:
 * every message just means "re-check the clock", and the page works out the
 * remaining time itself from the end timestamp, so a late tick can never
 * make the timer wrong.
 */

export type TickWorkerRequest = { type: 'start'; intervalMs: number } | { type: 'stop' };

// See format.worker.ts in json-formatter for why this cast is used instead of
// switching the tsconfig "lib" to "webworker".
const ctx = self as unknown as Worker;

let handle: ReturnType<typeof setInterval> | null = null;

ctx.onmessage = (event: MessageEvent<TickWorkerRequest>) => {
  if (handle !== null) {
    clearInterval(handle);
    handle = null;
  }
  if (event.data.type === 'start') {
    handle = setInterval(() => ctx.postMessage('tick'), event.data.intervalMs);
  }
};

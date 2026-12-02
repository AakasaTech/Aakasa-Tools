'use client';

import { useEffect, useRef } from 'react';
import type { TickWorkerRequest } from './workers/tick.worker';

/**
 * Calls `onTick` roughly every `intervalMs` while `active`. Prefers a Web
 * Worker heartbeat (unaffected by background-tab throttling) and falls back
 * to a plain setInterval if a worker can't be created. Either way, ticks
 * only mean "look at the clock again" — see calculateRemainingTime.
 */
export function useTicker(active: boolean, onTick: () => void, intervalMs: number): void {
  const onTickRef = useRef(onTick);
  onTickRef.current = onTick;

  useEffect(() => {
    if (!active) return undefined;

    const fire = () => onTickRef.current();
    let worker: Worker | null = null;
    let intervalId: ReturnType<typeof setInterval> | null = null;

    const startFallback = () => {
      if (intervalId === null) intervalId = setInterval(fire, intervalMs);
    };

    try {
      worker = new Worker(new URL('./workers/tick.worker.ts', import.meta.url));
      worker.onmessage = fire;
      worker.onerror = () => {
        worker?.terminate();
        worker = null;
        startFallback();
      };
      const request: TickWorkerRequest = { type: 'start', intervalMs };
      worker.postMessage(request);
    } catch {
      worker = null;
      startFallback();
    }

    return () => {
      worker?.terminate();
      if (intervalId !== null) clearInterval(intervalId);
    };
  }, [active, intervalMs]);
}

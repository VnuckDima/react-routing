import { useCallback, useEffect, useRef } from "react";

export interface DebouncedCallback<Args extends unknown[]> {
  /** Schedules the callback; repeat calls collapse to the latest args. */
  debounced: (...args: Args) => void;
  /** Runs a pending call right away (and clears its timer); no-op when idle. */
  flush: () => void;
  /** Drops a pending call without running it. */
  cancel: () => void;
}

/**
 * Debounces a callback: repeated calls within `delayMs` collapse into
 * one invocation with the latest arguments, and a pending call is
 * dropped on unmount. The wrapped callback identity is stable, and
 * the latest callback passed in is always the one invoked.
 */
export function useDebouncedCallback<Args extends unknown[]>(
  callback: (...args: Args) => void,
  delayMs: number,
): DebouncedCallback<Args> {
  const callbackRef = useRef(callback);
  useEffect(() => {
    callbackRef.current = callback;
  });

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingArgsRef = useRef<Args | null>(null);

  const flush = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (pendingArgsRef.current) {
      const args = pendingArgsRef.current;
      pendingArgsRef.current = null;
      callbackRef.current(...args);
    }
  }, []);

  const cancel = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    pendingArgsRef.current = null;
  }, []);

  const debounced = useCallback(
    (...args: Args) => {
      pendingArgsRef.current = args;
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        pendingArgsRef.current = null;
        callbackRef.current(...args);
      }, delayMs);
    },
    [delayMs],
  );

  useEffect(
    () => () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    },
    [],
  );

  return { debounced, flush, cancel };
}

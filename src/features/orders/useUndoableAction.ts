import { useCallback, useEffect, useRef, useState } from 'react';

export const UNDO_WINDOW_MS = 5000;

interface PendingEntry {
  expectedState: string;
  deadlineMs: number;
  timer: ReturnType<typeof setTimeout>;
}

/**
 * Delays a "no way back" order action (ready, dispatch, handed over) by a fixed window so staff can
 * undo a mis-tap. Undo means the call is never made: no state change, no guest message. Several
 * orders can be pending independently. The window is skipped — the call fires at once — when the tab
 * is hidden, the page is about to unload, or this hook unmounts, so navigating away never drops a
 * confirmed action.
 */
export function useUndoableAction<T extends { id: string; state: string }>(
  run: (order: T) => Promise<boolean>,
  orders: readonly T[],
) {
  const [pendingIds, setPendingIds] = useState<ReadonlySet<string>>(() => new Set());
  const entriesRef = useRef<Map<string, PendingEntry>>(new Map());
  // Latest values are read through refs so listeners and timers registered once never go stale.
  const ordersRef = useRef(orders);
  const runRef = useRef(run);
  useEffect(() => {
    ordersRef.current = orders;
    runRef.current = run;
  });

  const settle = useCallback((id: string) => {
    entriesRef.current.delete(id);
    setPendingIds((s) => {
      if (!s.has(id)) return s;
      const next = new Set(s);
      next.delete(id);
      return next;
    });
  }, []);

  const fire = useCallback(
    (id: string) => {
      const entry = entriesRef.current.get(id);
      if (!entry) return;
      clearTimeout(entry.timer);
      settle(id);
      const current = ordersRef.current.find((o) => o.id === id);
      // Gone from the live queue, or another device already moved it on: nothing to send.
      if (!current || current.state !== entry.expectedState) return;
      void runRef.current(current);
    },
    [settle],
  );

  const flushAll = useCallback(() => {
    for (const id of [...entriesRef.current.keys()]) fire(id);
  }, [fire]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) flushAll();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', flushAll);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', flushAll);
      flushAll();
    };
  }, [flushAll]);

  const start = useCallback(
    (order: T) => {
      if (entriesRef.current.has(order.id)) return;
      const deadlineMs = Date.now() + UNDO_WINDOW_MS;
      const timer = setTimeout(() => fire(order.id), UNDO_WINDOW_MS);
      entriesRef.current.set(order.id, { expectedState: order.state, deadlineMs, timer });
      setPendingIds((s) => new Set(s).add(order.id));
    },
    [fire],
  );

  const undo = useCallback(
    (id: string) => {
      const entry = entriesRef.current.get(id);
      if (!entry) return;
      clearTimeout(entry.timer);
      settle(id);
    },
    [settle],
  );

  const isPending = useCallback((id: string) => pendingIds.has(id), [pendingIds]);
  const secondsLeft = useCallback((id: string, nowMs: number) => {
    const entry = entriesRef.current.get(id);
    return entry ? Math.max(0, Math.ceil((entry.deadlineMs - nowMs) / 1000)) : 0;
  }, []);

  return { start, undo, isPending, secondsLeft };
}

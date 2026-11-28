// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, renderHook } from '@testing-library/react';
import { UNDO_WINDOW_MS, useUndoableAction } from './useUndoableAction';

interface O {
  id: string;
  state: string;
}

const a: O = { id: 'a', state: 'ACCEPTED' };
const b: O = { id: 'b', state: 'READY' };

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  Object.defineProperty(document, 'hidden', { value: false, configurable: true });
});

function setup(initial: O[] = [a, b]) {
  const run = vi.fn().mockResolvedValue(true);
  const hook = renderHook(({ orders }) => useUndoableAction<O>(run, orders), { initialProps: { orders: initial } });
  return { run, ...hook };
}

describe('useUndoableAction', () => {
  it('does not call run before the window ends, then calls it with the current order', () => {
    const { run, result } = setup();
    act(() => result.current.start(a));
    expect(result.current.isPending('a')).toBe(true);
    act(() => void vi.advanceTimersByTime(UNDO_WINDOW_MS - 1));
    expect(run).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(1));
    expect(run).toHaveBeenCalledTimes(1);
    expect(run).toHaveBeenCalledWith(a);
    expect(result.current.isPending('a')).toBe(false);
  });

  it('starting twice for the same id is a no-op and does not reset the timer', () => {
    const { run, result } = setup();
    act(() => result.current.start(a));
    act(() => void vi.advanceTimersByTime(3000));
    act(() => result.current.start(a));
    act(() => void vi.advanceTimersByTime(2000));
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('undo prevents the call and clears pending', () => {
    const { run, result } = setup();
    act(() => result.current.start(a));
    act(() => result.current.undo('a'));
    expect(result.current.isPending('a')).toBe(false);
    act(() => void vi.advanceTimersByTime(UNDO_WINDOW_MS * 2));
    expect(run).not.toHaveBeenCalled();
  });

  it('reports the seconds left', () => {
    const { result } = setup();
    act(() => result.current.start(a));
    expect(result.current.secondsLeft('a', Date.now())).toBe(5);
    expect(result.current.secondsLeft('a', Date.now() + 1500)).toBe(4);
    expect(result.current.secondsLeft('zzz', Date.now())).toBe(0);
  });

  it('drops the action when the order left the queue', () => {
    const { run, result, rerender } = setup();
    act(() => result.current.start(a));
    rerender({ orders: [b] });
    act(() => void vi.advanceTimersByTime(UNDO_WINDOW_MS));
    expect(run).not.toHaveBeenCalled();
    expect(result.current.isPending('a')).toBe(false);
  });

  it('drops the action when the order state changed meanwhile', () => {
    const { run, result, rerender } = setup();
    act(() => result.current.start(a));
    rerender({ orders: [{ id: 'a', state: 'READY' }, b] });
    act(() => void vi.advanceTimersByTime(UNDO_WINDOW_MS));
    expect(run).not.toHaveBeenCalled();
  });

  it('flushes at once when the tab is hidden', () => {
    const { run, result } = setup();
    act(() => result.current.start(a));
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    act(() => void document.dispatchEvent(new Event('visibilitychange')));
    expect(run).toHaveBeenCalledWith(a);
    expect(result.current.isPending('a')).toBe(false);
    act(() => void vi.advanceTimersByTime(UNDO_WINDOW_MS));
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('flushes on pagehide', () => {
    const { run, result } = setup();
    act(() => result.current.start(a));
    act(() => void window.dispatchEvent(new Event('pagehide')));
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('flushes pending entries on unmount', () => {
    const { run, result, unmount } = setup();
    act(() => {
      result.current.start(a);
      result.current.start(b);
    });
    unmount();
    expect(run).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(UNDO_WINDOW_MS);
    expect(run).toHaveBeenCalledTimes(2);
  });

  it('keeps several ids independent', () => {
    const { run, result } = setup();
    act(() => result.current.start(a));
    act(() => void vi.advanceTimersByTime(2000));
    act(() => result.current.start(b));
    act(() => result.current.undo('a'));
    expect(result.current.isPending('b')).toBe(true);
    act(() => void vi.advanceTimersByTime(5000));
    expect(run).toHaveBeenCalledTimes(1);
    expect(run).toHaveBeenCalledWith(b);
  });

  it('uses the latest run function without re-registering', () => {
    const first = vi.fn().mockResolvedValue(true);
    const second = vi.fn().mockResolvedValue(true);
    const { result, rerender } = renderHook(({ run }) => useUndoableAction<O>(run, [a]), { initialProps: { run: first } });
    act(() => result.current.start(a));
    rerender({ run: second });
    act(() => void vi.advanceTimersByTime(UNDO_WINDOW_MS));
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
  });
});

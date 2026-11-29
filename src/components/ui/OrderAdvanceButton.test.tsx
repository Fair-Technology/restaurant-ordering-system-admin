// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { OrderAdvanceButton } from './OrderAdvanceButton';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => ({ 'orders.live.undoHint': 'Action pending — tap to undo', 'orders.live.actionSent': 'Sent', 'orders.live.pending.markReady': 'Marking as ready…' })[key] ?? key,
  }),
}));

const base = {
  working: false,
  nextLabel: 'Ready',
  undoLabel: 'Undo',
  idleClassName: 'idle',
  shapeClassName: 'shape',
};

function setup(pending: boolean) {
  const onStart = vi.fn();
  const onUndo = vi.fn();
  const ui = (p: boolean) => <OrderAdvanceButton {...base} pending={p} onStart={onStart} onUndo={onUndo} />;
  const view = render(ui(pending));
  return { onStart, onUndo, rerender: (p: boolean) => view.rerender(ui(p)) };
}

describe('OrderAdvanceButton', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('renders the idle button and starts on click', () => {
    const { onStart } = setup(false);
    fireEvent.click(screen.getByRole('button', { name: 'Ready' }));
    expect(onStart).toHaveBeenCalledTimes(1);
  });

  it('pending: the accessible name is exactly the undo label, hint is a description', () => {
    setup(true);
    const button = screen.getByRole('button', { name: 'Undo' });
    expect(button.textContent).toContain('Undo');
    expect(document.getElementById(button.getAttribute('aria-describedby') ?? '')?.textContent).toBe('Action pending — tap to undo');
    expect(screen.queryByRole('button', { name: 'Ready' })).toBeNull();
  });

  it('pending: pendingLabel is folded into the single description', () => {
    render(<OrderAdvanceButton {...base} pending pendingLabel="Marking as ready…" onStart={vi.fn()} onUndo={vi.fn()} />);
    const button = screen.getByRole('button', { name: 'Undo' });
    expect(document.getElementById(button.getAttribute('aria-describedby') ?? '')?.textContent).toBe(
      'Marking as ready… Action pending — tap to undo',
    );
  });

  it('swallows taps in the first 600ms and undoes afterwards', () => {
    const { onUndo, onStart } = setup(true);
    const button = screen.getByRole('button', { name: 'Undo' });
    fireEvent.click(button);
    act(() => void vi.advanceTimersByTime(599));
    fireEvent.click(button);
    expect(onUndo).not.toHaveBeenCalled();
    act(() => void vi.advanceTimersByTime(1));
    fireEvent.click(button);
    expect(onUndo).toHaveBeenCalledTimes(1);
    expect(onStart).not.toHaveBeenCalled();
  });

  it('flashes "Sent" for 550ms when the window elapses without an undo', () => {
    const { rerender } = setup(true);
    act(() => void vi.advanceTimersByTime(5000));
    rerender(false);
    expect(screen.getByText('Sent')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Ready' })).toBeNull();
    act(() => void vi.advanceTimersByTime(549));
    expect(screen.getByText('Sent')).toBeTruthy();
    act(() => void vi.advanceTimersByTime(1));
    expect(screen.queryByText('Sent')).toBeNull();
    expect(screen.getByRole('button', { name: 'Ready' })).toBeTruthy();
  });

  it('does not flash after an explicit undo', () => {
    const { rerender } = setup(true);
    act(() => void vi.advanceTimersByTime(700));
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    rerender(false);
    expect(screen.queryByText('Sent')).toBeNull();
    expect(screen.getByRole('button', { name: 'Ready' })).toBeTruthy();
  });
});

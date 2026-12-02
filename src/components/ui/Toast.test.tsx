// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ToastContainer } from './Toast';

afterEach(cleanup);

describe('ToastContainer', () => {
  it('exposes a success toast as role=status with its message', () => {
    render(<ToastContainer toasts={[{ id: '1', message: 'Login deleted', type: 'success' }]} />);
    const el = screen.getByRole('status');
    expect(el.textContent).toContain('Login deleted');
    expect(el.getAttribute('aria-live')).toBe('polite');
  });

  it('exposes an error toast as role=alert with its message', () => {
    render(<ToastContainer toasts={[{ id: '1', message: 'Something broke', type: 'error' }]} />);
    const el = screen.getByRole('alert');
    expect(el.textContent).toContain('Something broke');
    expect(el.getAttribute('aria-live')).toBe('assertive');
  });

  it('calls onDismiss with the toast id when dismiss is clicked', () => {
    const onDismiss = vi.fn();
    render(<ToastContainer toasts={[{ id: 'abc', message: 'Hi', type: 'success' }]} onDismiss={onDismiss} />);
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(onDismiss).toHaveBeenCalledWith('abc');
  });
});

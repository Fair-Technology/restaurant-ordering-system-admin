// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ToastContext } from '../../contexts/ToastContext';
import type { IntakeOrder } from '../../services/ordersApi';
import { CancelOrderPanel } from './CancelOrderPanel';

// Resolve keys against the real English bundle so the test also proves the i18n key exists.
const en = JSON.parse(readFileSync('public/locales/en/common.json', 'utf-8')) as Record<string, unknown>;
const lookup = (key: string): string => {
  const value = key.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], en);
  return typeof value === 'string' ? value : key;
};

const cancelMock = vi.fn();

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, vars?: Record<string, unknown>) =>
      lookup(key).replace(/\{\{(\w+)\}\}/g, (_m, name: string) => String(vars?.[name] ?? '')),
    i18n: { language: 'en' },
  }),
}));
vi.mock('../../services/ordersApi', async () => {
  const { useState } = await import('react');
  return {
    // Mirrors RTK: the trigger flips isLoading to true while the request is in flight.
    useCancelOrderMutation: () => {
      const [isLoading, setLoading] = useState(false);
      return [
        (arg: unknown) => {
          setLoading(true);
          return cancelMock(arg);
        },
        { isLoading },
      ];
    },
  };
});

beforeEach(() => cancelMock.mockReset());
afterEach(cleanup);

const order = {
  id: 'o1',
  orderRef: 'A1',
  currency: 'EUR',
  subtotalCents: 1000,
  totalCents: 1250,
  refundedCents: 200,
  refunds: [],
  items: [],
} as unknown as IntakeOrder;

const toast = { success: vi.fn(), error: vi.fn() };

function renderPanel() {
  render(
    <ToastContext.Provider value={toast}>
      <CancelOrderPanel shopId="s1" order={order} />
    </ToastContext.Provider>,
  );
}

describe('CancelOrderPanel', () => {
  it('shows the idle button', () => {
    renderPanel();
    expect(screen.getByRole('button', { name: 'Cancel order' })).not.toBeNull();
    expect(screen.queryByRole('group')).toBeNull();
  });

  it('shows the four reason chips after clicking', () => {
    renderPanel();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel order' }));
    const group = screen.getByRole('group', { name: 'Why are you cancelling?' });
    expect(group.querySelectorAll('button[aria-pressed]').length).toBe(4);
  });

  it('shows the confirm step with the refundable amount once a reason is picked', () => {
    renderPanel();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel order' }));
    fireEvent.click(screen.getByRole('button', { name: lookup('orders.rejectReason.too_busy') }));
    // 12.50 charged - 2.00 refunded
    expect(screen.getByText(/Cancel order A1 and refund €10\.50 to the customer/)).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Cancel & refund €10.50' })).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Back' })).not.toBeNull();
  });

  it('calls the mutation with shopId, orderId and reason, then closes', async () => {
    cancelMock.mockReturnValue({ unwrap: () => Promise.resolve({}) });
    renderPanel();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel order' }));
    fireEvent.click(screen.getByRole('button', { name: lookup('orders.rejectReason.closing_soon') }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel & refund €10.50' }));
    await waitFor(() => expect(screen.queryByRole('group')).toBeNull());
    expect(cancelMock).toHaveBeenCalledWith({ shopId: 's1', orderId: 'o1', reason: 'closing_soon' });
    expect(toast.success).toHaveBeenCalledWith('Order cancelled and €10.50 refunded.');
  });

  it('keeps the panel open at the confirm step and shows an inline error on failure', async () => {
    cancelMock.mockReturnValue({ unwrap: () => Promise.reject(new Error('boom')) });
    renderPanel();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel order' }));
    fireEvent.click(screen.getByRole('button', { name: lookup('orders.rejectReason.other') }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel & refund €10.50' }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toMatch(/The cancellation didn't go through/));
    expect(screen.getByRole('button', { name: 'Cancel & refund €10.50' })).not.toBeNull();
    expect(toast.error).toHaveBeenCalled();
  });

  it('calls the mutation once when the confirm button is clicked twice rapidly', () => {
    cancelMock.mockReturnValue({ unwrap: () => new Promise(() => {}) });
    renderPanel();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel order' }));
    fireEvent.click(screen.getByRole('button', { name: lookup('orders.rejectReason.too_busy') }));
    const confirm = screen.getByRole('button', { name: 'Cancel & refund €10.50' });
    fireEvent.click(confirm);
    fireEvent.click(confirm);
    expect(cancelMock).toHaveBeenCalledTimes(1);
  });
});

// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ToastContext } from '../../contexts/ToastContext';
import type { IntakeOrder } from '../../services/ordersApi';
import { OrderHistoryList } from './OrderHistoryList';

const en = JSON.parse(readFileSync('public/locales/en/common.json', 'utf-8')) as Record<string, unknown>;
const lookup = (key: string): string => {
  const v = key.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], en);
  return typeof v === 'string' ? v : key;
};

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, vars?: Record<string, unknown>) =>
      lookup(key).replace(/\{\{(\w+)\}\}/g, (_m, name: string) => String(vars?.[name] ?? '')),
    i18n: { language: 'en' },
  }),
}));

let orders: IntakeOrder[] = [];
vi.mock('../../services/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../services/api')>()),
  useGetOrdersByShopQuery: () => ({ data: { orders, total: orders.length }, isLoading: false, isError: false }),
  useGetShopByIdQuery: () => ({ data: { callerPermissions: [], countryCode: 'DE', timezone: 'UTC' } }),
  useLazyGetOrderDocumentQuery: () => [vi.fn()],
}));
vi.mock('./RefundPanel', () => ({ RefundPanel: () => null }));

afterEach(cleanup);

const order = (refund: Record<string, unknown>) =>
  ({
    id: 'o1',
    orderRef: 'A1',
    state: 'CANCELLED',
    mode: 'collection',
    currency: 'EUR',
    subtotalCents: 1000,
    totalCents: 1000,
    refundedCents: 500,
    paymentStatus: 'partially_refunded',
    items: [],
    documents: [],
    createdAt: '2026-11-28T10:00:00.000Z',
    refunds: [{ amountCents: 500, reason: 'too_busy', at: '2026-11-28T10:00:00.000Z', lines: [], ...refund }],
  }) as unknown as IntakeOrder;

describe('OrderHistoryList refund reason', () => {
  it.each([
    ['reasonCode set', { reasonCode: 'too_busy' }],
    ['legacy reason code, no reasonCode', {}],
  ])('shows the translated reason (%s)', (_name, extra) => {
    orders = [order(extra)];
    render(
      <ToastContext.Provider value={{ success: () => {}, error: () => {} }}>
        <OrderHistoryList shopId="s1" />
      </ToastContext.Provider>,
    );
    fireEvent.click(screen.getByText(/A1/));
    expect(screen.getByText(/Too busy/)).not.toBeNull();
    expect(screen.queryByText(/too_busy/)).toBeNull();
  });
});

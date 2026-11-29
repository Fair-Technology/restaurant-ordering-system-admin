// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, within } from '@testing-library/react';
import en from '../../../public/locales/en/common.json';
import { LoyaltyVouchersCard } from './LoyaltyVouchersCard';

function translate(key: string, opts?: Record<string, unknown>): string {
  const lookup = (k: string) => k.split('.').reduce<unknown>((o, p) => (o as Record<string, unknown> | undefined)?.[p], en);
  const value = lookup(key);
  if (typeof value !== 'string') return key;
  return value.replace(/\{\{(\w+)\}\}/g, (_, name: string) => String(opts?.[name] ?? ''));
}

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: translate, i18n: { language: 'en' } }),
}));
vi.mock('../../services/promotionsApi', () => ({
  useGetLoyaltyVouchersQuery: () => ({
    isLoading: false,
    data: {
      total: 1,
      pageSize: 20,
      vouchers: [
        { code: 'LV-ABC123', amountCents: 500, issuedAt: '2026-03-05T10:00:00Z', expiresOn: '2099-12-31', used: true, orderRef: 'ORD-77' },
      ],
    },
  }),
}));

const renderCard = () =>
  render(<LoyaltyVouchersCard shopId="s1" shop={{ currency: 'EUR', timezone: 'Europe/Berlin', countryCode: 'DE' } as never} loyaltyEnabled />);

afterEach(cleanup);

describe('LoyaltyVouchersCard', () => {
  it('stacks code + status on top and labelled rows below', () => {
    const { getByTestId } = renderCard();
    const mobile = getByTestId('loyalty-vouchers-mobile');
    const top = mobile.firstElementChild!.firstElementChild as HTMLElement;
    expect(within(top).getByText('LV-ABC123')).toBeTruthy();
    expect(within(top).getByText('used')).toBeTruthy();
    const m = within(mobile);
    for (const label of ['Value', 'Issued', 'Valid until', 'Order']) expect(m.getByText(label)).toBeTruthy();
    expect(m.getByText(/5[.,]00/)).toBeTruthy();
    expect(m.getByText(/2026|05\.03|3\/5/)).toBeTruthy();
    expect(m.getByText('ORD-77')).toBeTruthy();
  });

  it('keeps the desktop table', () => {
    const { getByTestId } = renderCard();
    const table = getByTestId('loyalty-vouchers-table');
    expect(table.tagName).toBe('TABLE');
    expect(within(table).getByText('LV-ABC123')).toBeTruthy();
  });
});

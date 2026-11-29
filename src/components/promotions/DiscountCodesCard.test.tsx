// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, within } from '@testing-library/react';
import en from '../../../public/locales/en/common.json';
import { DiscountCodesCard } from './DiscountCodesCard';

function translate(key: string, opts?: Record<string, unknown>): string {
  const lookup = (k: string) => k.split('.').reduce<unknown>((o, p) => (o as Record<string, unknown> | undefined)?.[p], en);
  let value = lookup(key);
  if (value === undefined && typeof opts?.count === 'number') value = lookup(`${key}_${opts.count === 1 ? 'one' : 'other'}`);
  if (typeof value !== 'string') return key;
  return value.replace(/\{\{(\w+)\}\}/g, (_, name: string) => String(opts?.[name] ?? ''));
}

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: translate, i18n: { language: 'en' } }),
}));
vi.mock('../../contexts/ToastContext', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn() }) }));
vi.mock('../../services/promotionsApi', () => ({
  useCreateDiscountCodeMutation: () => [vi.fn(), { isLoading: false }],
  useSetDiscountCodeActiveMutation: () => [vi.fn(), { isLoading: false, originalArgs: undefined }],
}));

const code = {
  id: 'c1',
  code: 'SUMMER10',
  kind: 'percent' as const,
  percent: 10,
  amountCents: null,
  minSubtotalCents: 2000,
  validFrom: null,
  validUntil: '2099-12-31',
  totalLimit: 100,
  perEmailLimit: 3,
  active: true,
  createdAt: '2026-01-01T00:00:00Z',
  uses: 7,
};

const renderCard = () =>
  render(
    <DiscountCodesCard
      shopId="s1"
      shop={{ currency: 'EUR', timezone: 'Europe/Berlin' } as never}
      data={{ codes: [code], loyalty: {} as never }}
      showForm={false}
      onOpenForm={() => {}}
      onCloseForm={() => {}}
    />,
  );

afterEach(cleanup);

describe('DiscountCodesCard', () => {
  it('stacks every field in the mobile block', () => {
    const { getByTestId } = renderCard();
    const mobile = within(getByTestId('discount-codes-mobile'));
    expect(mobile.getByText('SUMMER10')).toBeTruthy();
    expect(mobile.getByRole('switch', { name: 'Switch off SUMMER10' })).toBeTruthy();
    expect(mobile.getByText('Discount')).toBeTruthy();
    expect(mobile.getByText('10 %')).toBeTruthy();
    expect(mobile.getByText('Min. order')).toBeTruthy();
    expect(mobile.getByText(/20[.,]00/)).toBeTruthy();
    expect(mobile.getByText('Valid')).toBeTruthy();
    expect(mobile.getByText(/2099-12-31/)).toBeTruthy();
    expect(mobile.getByText('Uses')).toBeTruthy();
    expect(mobile.getByText('7 of 100')).toBeTruthy();
    expect(mobile.getByText('Per customer')).toBeTruthy();
    expect(mobile.getByText('3')).toBeTruthy();
    expect(mobile.getByText('Status')).toBeTruthy();
    expect(mobile.getByText(translate('promotions.status.active'))).toBeTruthy();
  });

  it('keeps the desktop table', () => {
    const { getByTestId } = renderCard();
    const table = getByTestId('discount-codes-table');
    expect(table.tagName).toBe('TABLE');
    expect(within(table).getByText('SUMMER10')).toBeTruthy();
  });
});

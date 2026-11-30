// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, waitFor, within } from '@testing-library/react';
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
const m = vi.hoisted(() => ({
  toast: { success: vi.fn(), error: vi.fn() },
  del: vi.fn(),
  refetch: vi.fn(),
}));
vi.mock('../../contexts/ToastContext', () => ({ useToast: () => m.toast }));
vi.mock('../../services/promotionsApi', () => ({
  useCreateDiscountCodeMutation: () => [vi.fn(), { isLoading: false }],
  useSetDiscountCodeActiveMutation: () => [vi.fn(), { isLoading: false, originalArgs: undefined }],
  useDeleteDiscountCodeMutation: () => [(...a: unknown[]) => ({ unwrap: () => m.del(...a) }), { isLoading: false }],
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
const fresh = { ...code, id: 'c2', code: 'FRESH', uses: 0 };

const renderCard = (codes: (typeof code)[] = [code, fresh]) =>
  render(
    <DiscountCodesCard
      shopId="s1"
      shop={{ currency: 'EUR', timezone: 'Europe/Berlin' } as never}
      data={{ codes, loyalty: {} as never }}
      showForm={false}
      onOpenForm={() => {}}
      onCloseForm={() => {}}
      onRefetch={m.refetch}
    />,
  );

beforeEach(() => {
  m.toast.success.mockReset();
  m.toast.error.mockReset();
  m.refetch.mockReset();
  m.del.mockReset().mockResolvedValue({});
  vi.spyOn(window, 'confirm').mockReturnValue(true);
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('DiscountCodesCard', () => {
  it('stacks every field in the mobile block', () => {
    const { getByTestId } = renderCard([code]);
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

  it('offers delete only for unused codes; used codes get a disabled reason', () => {
    const { getByTestId } = renderCard();
    const table = within(getByTestId('discount-codes-table'));
    expect(table.getByRole('button', { name: 'Delete FRESH' })).toBeTruthy();
    expect(table.queryByRole('button', { name: 'Delete SUMMER10' })).toBeNull();
    const used = table.getByRole('button', { name: "Used codes can't be deleted." }) as HTMLButtonElement;
    expect(used.disabled).toBe(true);
    expect(used.title).toBe("Used codes can't be deleted.");
  });

  it('does nothing when the confirmation is declined', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    const { getByTestId } = renderCard();
    fireEvent.click(within(getByTestId('discount-codes-table')).getByRole('button', { name: 'Delete FRESH' }));
    expect(m.del).not.toHaveBeenCalled();
  });

  it('deletes after confirmation and toasts success', async () => {
    const { getByTestId } = renderCard();
    fireEvent.click(within(getByTestId('discount-codes-table')).getByRole('button', { name: 'Delete FRESH' }));
    await waitFor(() => expect(m.toast.success).toHaveBeenCalledWith('Code deleted.'));
    expect(m.del).toHaveBeenCalledWith({ shopId: 's1', codeId: 'c2' });
  });

  it('shows the specific error and refetches when the code was just used', async () => {
    m.del.mockRejectedValue({ status: 409, data: { error: 'x', errorCode: 'DISCOUNT_CODE_USED' } });
    const { getByTestId } = renderCard();
    fireEvent.click(within(getByTestId('discount-codes-table')).getByRole('button', { name: 'Delete FRESH' }));
    await waitFor(() => expect(m.toast.error).toHaveBeenCalledWith('That code was just used and can no longer be deleted.'));
    expect(m.refetch).toHaveBeenCalled();
  });
});

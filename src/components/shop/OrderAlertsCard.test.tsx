// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { OrderAlertsCard } from './OrderAlertsCard';
import en from '../../../public/locales/en/common.json';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) => {
      const v = key.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown>)?.[k], en);
      return typeof v === 'string' ? v.replace(/\{\{(\w+)\}\}/g, (_, k) => String(opts?.[k])) : key;
    },
    i18n: { language: 'en' },
  }),
}));
vi.mock('../../services/ordersApi', () => ({
  useUpdateOrderSettingsMutation: () => [vi.fn(() => ({ unwrap: () => Promise.resolve({}) })), { isLoading: false }],
}));

afterEach(cleanup);

const shop = { id: 's1', orderSettings: { autoRejectMinutes: 10, alertEmail: 'a@b.de' } };
const renderCard = (onDirtyChange = vi.fn()) => {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  render(<OrderAlertsCard shop={shop as any} onRefetch={vi.fn()} onDirtyChange={onDirtyChange} />);
  return onDirtyChange;
};

describe('OrderAlertsCard unsaved state', () => {
  it('is clean until a field differs from the saved value, and clean again when typed back', () => {
    const onDirtyChange = renderCard();
    expect(onDirtyChange).toHaveBeenLastCalledWith(false);
    const minutes = screen.getByLabelText(en.shops.orderAlertsMinutes);
    fireEvent.change(minutes, { target: { value: '15' } });
    expect(onDirtyChange).toHaveBeenLastCalledWith(true);
    expect(screen.getByText('Not saved yet')).toBeTruthy();
    fireEvent.change(minutes, { target: { value: '10' } });
    expect(onDirtyChange).toHaveBeenLastCalledWith(false);
    expect(screen.queryByText('Not saved yet')).toBeNull();
  });

  it('treats a whitespace-only email change as unchanged, but a real one as dirty', () => {
    const onDirtyChange = renderCard();
    const email = screen.getByLabelText(en.shops.orderAlertsEmail);
    fireEvent.change(email, { target: { value: ' a@b.de ' } });
    expect(onDirtyChange).toHaveBeenLastCalledWith(false);
    fireEvent.change(email, { target: { value: 'c@d.de' } });
    expect(onDirtyChange).toHaveBeenLastCalledWith(true);
  });

  it('clears the unsaved state after a successful save', async () => {
    const onDirtyChange = renderCard();
    fireEvent.change(screen.getByLabelText(en.shops.orderAlertsMinutes), { target: { value: '15' } });
    expect(onDirtyChange).toHaveBeenLastCalledWith(true);
    fireEvent.click(screen.getByRole('button', { name: en.shops.orderAlertsSave }));
    // Save drops the drafts; the (mock) server value is unchanged, so the card reads as clean again.
    await waitFor(() => expect(onDirtyChange).toHaveBeenLastCalledWith(false));
    expect(screen.queryByText('Not saved yet')).toBeNull();
  });

  it('reports clean when it unmounts', () => {
    const onDirtyChange = renderCard();
    fireEvent.change(screen.getByLabelText(en.shops.orderAlertsMinutes), { target: { value: '15' } });
    cleanup();
    expect(onDirtyChange).toHaveBeenLastCalledWith(false);
  });
});

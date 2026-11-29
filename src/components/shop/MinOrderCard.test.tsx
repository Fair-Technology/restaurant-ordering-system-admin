// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MinOrderCard } from './MinOrderCard';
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
vi.mock('../../services/api', () => ({
  useUpdateShopMutation: () => [vi.fn(), { isLoading: false }],
}));

afterEach(cleanup);

describe('MinOrderCard', () => {
  it('shows the currency symbol in the field label', () => {
    const shop = { id: 's1', countryCode: 'DE', currency: 'EUR', minOrderAmountCents: 500 };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    render(<MinOrderCard shop={shop as any} onRefetch={vi.fn()} onDirtyChange={vi.fn()} />);
    expect(screen.getByLabelText('Minimum order (€)').tagName).toBe('INPUT');
  });

  it('reports unsaved changes, and clears them when typed back or once the saved value arrives', () => {
    const shop = { id: 's1', countryCode: 'DE', currency: 'EUR', minOrderAmountCents: 500 };
    const onDirtyChange = vi.fn();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const ui = (s: any) => <MinOrderCard shop={s} onRefetch={vi.fn()} onDirtyChange={onDirtyChange} />;
    const { rerender } = render(ui(shop));
    expect(onDirtyChange).toHaveBeenLastCalledWith(false);
    expect(screen.queryByText('Not saved yet')).toBeNull();

    const input = screen.getByLabelText('Minimum order (€)');
    fireEvent.keyDown(input, { key: 'Backspace' }); // 5.00 -> 0.50
    expect(onDirtyChange).toHaveBeenLastCalledWith(true);
    expect(screen.getByText('Not saved yet')).toBeTruthy();

    fireEvent.keyDown(input, { key: '0' }); // back to 5.00
    expect(onDirtyChange).toHaveBeenLastCalledWith(false);
    expect(screen.queryByText('Not saved yet')).toBeNull();

    fireEvent.keyDown(input, { key: 'Backspace' });
    expect(onDirtyChange).toHaveBeenLastCalledWith(true);
    // Saving refetches the shop; the server value now matches the draft.
    rerender(ui({ ...shop, minOrderAmountCents: 50 }));
    expect(onDirtyChange).toHaveBeenLastCalledWith(false);
    expect(screen.queryByText('Not saved yet')).toBeNull();
  });
});

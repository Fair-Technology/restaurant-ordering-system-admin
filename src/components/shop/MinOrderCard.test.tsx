// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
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
    render(<MinOrderCard shop={shop as any} onRefetch={vi.fn()} />);
    expect(screen.getByLabelText('Minimum order (€)').tagName).toBe('INPUT');
  });
});

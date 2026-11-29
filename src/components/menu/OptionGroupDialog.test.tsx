// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ShopOptionGroupDto } from '../../services/api';
import { OptionGroupDialog } from './OptionGroupDialog';

const bundle = JSON.parse(readFileSync('public/locales/en/common.json', 'utf-8')) as Record<string, unknown>;
const lookup = (key: string): string => {
  const v = key.split('.').reduce<unknown>((o, p) => (o as Record<string, unknown> | undefined)?.[p], bundle);
  return typeof v === 'string' ? v : key;
};
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => lookup(key), i18n: { language: 'en' } }),
}));
vi.mock('../../contexts/ToastContext', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn() }) }));
vi.mock('../../services/api', async (orig) => ({
  ...(await orig<typeof import('../../services/api')>()),
  useCreateOptionGroupMutation: () => [vi.fn(), { isLoading: false }],
  useUpdateOptionGroupMutation: () => [vi.fn(), { isLoading: false }],
}));

afterEach(cleanup);

const group = {
  id: 'g1', shopId: 's1', kind: 'variant', name: 'Size', nameTranslations: {}, minSelectable: 1, maxSelectable: 1,
  options: [
    { id: 'o1', name: 'Small', priceDelta: -100, isAvailable: true },
    { id: 'o2', name: 'Large', priceDelta: 200, isAvailable: true },
  ],
  createdAt: '', updatedAt: '',
} as unknown as ShopOptionGroupDto;

describe('OptionGroupDialog per-row price errors', () => {
  it('shows the error only under the offending row, linked to its input, and focuses it', () => {
    render(<OptionGroupDialog shopId="s1" group={group} currency="EUR" onClose={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: lookup('optionGroups.save') }));

    const errors = screen.getAllByText(lookup('optionGroups.priceInvalid'));
    expect(errors).toHaveLength(1);
    const prices = screen.getAllByLabelText(new RegExp(`^${lookup('optionGroups.extraCharge')}`));
    expect(prices).toHaveLength(2);
    expect(prices[0].getAttribute('aria-describedby')).toBe(errors[0].id);
    expect(prices[0].getAttribute('aria-invalid')).toBe('true');
    expect(prices[1].getAttribute('aria-describedby')).toBeNull();
    expect(prices[1].hasAttribute('aria-invalid')).toBe(false);
    expect(document.activeElement).toBe(prices[0]);
  });

  it('labels the per-row name field visibly with a kind-aware placeholder', () => {
    render(<OptionGroupDialog shopId="s1" group={group} currency="EUR" onClose={() => {}} />);
    expect(screen.getAllByLabelText(lookup('optionGroups.name'))).toHaveLength(3);
    expect(screen.getAllByPlaceholderText(lookup('optionGroups.optionNamePlaceholderVariant'))).toHaveLength(2);
  });

  it('uses one label style for Name and Extra charge, and exclusive invalid/normal classes', () => {
    render(<OptionGroupDialog shopId="s1" group={group} currency="EUR" onClose={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: lookup('optionGroups.save') }));
    const name = screen.getAllByLabelText(lookup('optionGroups.name'))[1].closest('div')!.querySelector('label')!;
    const prices = screen.getAllByLabelText(new RegExp(`^${lookup('optionGroups.extraCharge')}`));
    const priceLabel = prices[0].closest('div')!.querySelector('label')!;
    expect(priceLabel.className).toBe(name.className);

    const grey = ['border-gray-200', 'focus:border-gray-400', 'focus:ring-gray-900/20'];
    const red = ['border-[#b42318]', 'focus:border-[#b42318]', 'focus:ring-[#b42318]/30'];
    const bad = prices[0].className.split(' ');
    const ok = prices[1].className.split(' ');
    red.forEach((c) => expect(bad).toContain(c));
    grey.forEach((c) => expect(bad).not.toContain(c));
    grey.forEach((c) => expect(ok).toContain(c));
    red.forEach((c) => expect(ok).not.toContain(c));
  });
});

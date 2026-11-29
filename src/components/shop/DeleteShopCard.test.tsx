// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import i18n from 'i18next';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import { DeleteShopCard } from './DeleteShopCard';
import en from '../../../public/locales/en/common.json';

const mocks = vi.hoisted(() => ({ data: undefined as { supportEmail: string } | undefined }));

vi.mock('../../contexts/ToastContext', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn() }) }));
vi.mock('../../services/api', () => ({
  useDeleteShopMutation: () => [vi.fn(), { isLoading: false }],
  useGetPlatformSupportEmailQuery: () => ({ data: mocks.data }),
}));

beforeAll(async () => {
  await i18n.use(initReactI18next).init({
    lng: 'en',
    resources: { en: { translation: en } },
    interpolation: { escapeValue: false },
  });
});
afterEach(cleanup);

const setup = (supportEmail: string | undefined) => {
  mocks.data = supportEmail === undefined ? undefined : { supportEmail };
  render(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter>
        <DeleteShopCard shopId="s1" shopName="Pasta Place" callerRole="owner" />
      </MemoryRouter>
    </I18nextProvider>,
  );
  const card = screen.getByText(/The shop disappears/).closest('p')!;
  fireEvent.click(screen.getByRole('button', { name: en.shops.deleteShop.open }));
  const dialog = screen.getByRole('dialog');
  return { card, dialog };
};

describe('DeleteShopCard support text', () => {
  it.each([['empty', ''], ['still loading', undefined]])('keeps today\'s wording with no link when the email is %s', (_n, value) => {
    const { card, dialog } = setup(value);
    const dialogText = dialog.querySelector('p')!;
    for (const p of [card, dialogText]) {
      expect(p.textContent).toBe(en.shops.deleteShop.explain);
      expect(p.querySelector('a')).toBeNull();
    }
  });

  it('shows a mailto link in both the card and the dialog when an email is set', () => {
    const { card, dialog } = setup('help@example.com');
    const dialogText = dialog.querySelector('p')!;
    for (const p of [card, dialogText]) {
      expect(p.textContent).toBe(`${en.shops.deleteShop.explainWithEmailPrefix}help@example.com.`);
      const link = within(p).getByRole('link', { name: /help@example\.com/ });
      expect(link.getAttribute('href')).toBe('mailto:help@example.com');
    }
  });
});

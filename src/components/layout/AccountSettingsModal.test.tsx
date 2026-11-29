// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import i18n from 'i18next';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import type { AccountInfo } from '@azure/msal-browser';
import { AccountSettingsModal } from './AccountSettingsModal';

const mocks = vi.hoisted(() => ({
  trigger: vi.fn(),
  toastError: vi.fn(),
  isLoading: false,
}));

vi.mock('../../services/api', () => ({
  useUpdateMyLanguageMutation: () => [mocks.trigger, { isLoading: mocks.isLoading }],
}));
vi.mock('@azure/msal-react', () => ({ useMsal: () => ({ instance: { logoutRedirect: vi.fn() } }) }));
vi.mock('../../contexts/ToastContext', () => ({ useToast: () => ({ error: mocks.toastError }) }));

const user = { name: 'Ada', username: 'ada@example.com' } as AccountInfo;

/** A save we resolve/reject by hand, and which flips the mocked isLoading like RTK Query does. */
function deferredSave() {
  let resolve!: () => void;
  let reject!: () => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  mocks.trigger.mockImplementation(() => ({ unwrap: () => promise }));
  return { resolve, reject };
}

beforeEach(async () => {
  mocks.trigger.mockReset();
  mocks.toastError.mockReset();
  mocks.isLoading = false;
  await i18n.use(initReactI18next).init({
    lng: 'en',
    fallbackLng: 'en',
    resources: { en: { translation: {} }, de: { translation: {} } },
  });
});

afterEach(cleanup);

function mount(onClose = vi.fn()) {
  const view = render(
    <I18nextProvider i18n={i18n}>
      <AccountSettingsModal user={user} onClose={onClose} />
    </I18nextProvider>,
  );
  return { onClose, ...view };
}

const en = () => screen.getByRole('button', { name: 'English' });
const de = () => screen.getByRole('button', { name: 'Deutsch' });

describe('AccountSettingsModal language', () => {
  it('shows the spinner only on the clicked button; the other is merely disabled', async () => {
    deferredSave();
    const onClose = vi.fn();
    const { rerender } = mount(onClose);
    fireEvent.click(de());
    mocks.isLoading = true;
    rerender(
      <I18nextProvider i18n={i18n}>
        <AccountSettingsModal user={user} onClose={onClose} />
      </I18nextProvider>,
    );
    await act(async () => {
      await new Promise((r) => setTimeout(r, 200));
    });
    expect(de().getAttribute('aria-busy')).toBe('true');
    expect(de().querySelector('[data-pending-spinner]')).not.toBeNull();
    expect(en().hasAttribute('disabled')).toBe(true);
    expect(en().hasAttribute('aria-busy')).toBe(false);
    expect(en().querySelector('[data-pending-spinner]')).toBeNull();
  });

  it('closes the window once the save succeeds', async () => {
    const save = deferredSave();
    const { onClose } = mount();
    fireEvent.click(de());
    expect(onClose).not.toHaveBeenCalled();
    await act(async () => save.resolve());
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('clicking the already-selected language just closes, without saving', () => {
    const { onClose } = mount();
    fireEvent.click(en());
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(mocks.trigger).not.toHaveBeenCalled();
  });

  it('on failure keeps the window open, toasts, and reverts the UI language', async () => {
    const save = deferredSave();
    const { onClose } = mount();
    fireEvent.click(de());
    expect(i18n.language).toBe('de');
    await act(async () => save.reject());
    expect(onClose).not.toHaveBeenCalled();
    expect(mocks.toastError).toHaveBeenCalledTimes(1);
    expect(i18n.language).toBe('en');
  });

  it('moves focus into the dialog when a save starts', () => {
    deferredSave();
    mount();
    de().focus();
    fireEvent.click(de());
    expect(document.activeElement).toBe(screen.getByRole('dialog'));
  });
});

describe('AccountSettingsModal dismissal', () => {
  it('Escape closes', () => {
    const { onClose } = mount();
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('clicking the backdrop or the area around the dialog closes; clicking inside does not', () => {
    const { onClose } = mount();
    fireEvent.click(screen.getByRole('dialog'));
    fireEvent.click(screen.getByText('Ada'));
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('account-backdrop'));
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByTestId('account-wrapper'));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});

// @vitest-environment jsdom
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import i18n from 'i18next';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import { ShopStatusCard } from './ShopStatusCard';
import type { GetShopResultDto } from '../../services/api';
import en from '../../../public/locales/en/common.json';

const MESSAGE = "You can't switch the shop on yet: the checklist isn't complete.";

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  updateShop: vi.fn(),
  fetchGoLiveStatus: vi.fn(),
  orderLimit: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock('react-router-dom', async (orig) => ({
  ...(await orig<typeof import('react-router-dom')>()),
  useNavigate: () => mocks.navigate,
}));
vi.mock('../../contexts/ToastContext', () => ({ useToast: () => ({ success: vi.fn(), error: mocks.toastError }) }));
vi.mock('../../features/orders/useNow', () => ({ useNow: () => Date.now() }));
vi.mock('../../services/api', () => ({
  useUpdateShopMutation: () => [mocks.updateShop, { isLoading: false }],
  useLazyGetGoLiveStatusQuery: () => [mocks.fetchGoLiveStatus, { isFetching: false }],
}));

vi.mock('../../services/subscriptionApi', () => ({
  useGetOrderLimitQuery: () => ({ data: mocks.orderLimit() }),
}));

beforeAll(async () => {
  await i18n.use(initReactI18next).init({
    lng: 'en',
    resources: { en: { translation: en } },
    interpolation: { escapeValue: false },
  });
});

const shop = { id: 's1', name: 'Shop', isPaused: true, callerPermissions: ['manage_shop'] } as unknown as GetShopResultDto;

const setup = (allMet: boolean) => {
  mocks.fetchGoLiveStatus.mockReturnValue({ unwrap: () => Promise.resolve({ allMet, criteria: [] }) });
  mocks.updateShop.mockReturnValue({ unwrap: () => Promise.resolve({}) });
  render(
    <I18nextProvider i18n={i18n}>
      <MemoryRouter>
        <ShopStatusCard shop={shop} onRefetch={() => {}} />
      </MemoryRouter>
    </I18nextProvider>,
  );
  return screen.getByRole('switch', { name: 'Shop online' });
};

describe('ShopStatusCard online switch', () => {
  beforeEach(() => {
    mocks.navigate.mockReset();
    mocks.updateShop.mockReset();
    mocks.fetchGoLiveStatus.mockReset();
    mocks.orderLimit.mockReset();
  });
  afterEach(cleanup);

  it('with open items shows the tooltip, no navigation and no update', async () => {
    const sw = setup(false);
    fireEvent.click(sw);
    const tip = await screen.findByRole('status');
    expect(tip.textContent).toBe(`${MESSAGE}Checklist`);
    expect(within(tip).getByRole('link', { name: 'Checklist' }).getAttribute('href')).toBe('/shops/s1/go-live');
    expect(sw.getAttribute('aria-describedby')).toBe(`shop-online-help ${tip.id}`);
    expect(mocks.navigate).not.toHaveBeenCalled();
    expect(mocks.updateShop).not.toHaveBeenCalled();
  });

  it('closes on Escape and on an outside pointerdown', async () => {
    const sw = setup(false);
    fireEvent.click(sw);
    await screen.findByRole('status');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('status')).toBeNull();
    expect(sw.getAttribute('aria-describedby')).toBe('shop-online-help');

    fireEvent.click(sw);
    await screen.findByRole('status');
    fireEvent.pointerDown(sw);
    expect(screen.getByRole('status')).toBeTruthy();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('with nothing open fetches the checklist then saves isPaused: false', async () => {
    fireEvent.click(setup(true));
    await waitFor(() => expect(mocks.updateShop).toHaveBeenCalledWith({ shopId: 's1', body: { isPaused: false } }));
    expect(mocks.fetchGoLiveStatus).toHaveBeenCalledWith({ shopId: 's1' });
    expect(screen.queryByRole('status')).toBeNull();
    expect(mocks.navigate).not.toHaveBeenCalled();
  });
});

describe('ShopStatusCard monthly order limit', () => {
  const onlineShop = (permissions: string[]) =>
    ({ id: 's1', name: 'Shop', isPaused: false, ordersPaused: false, callerPermissions: permissions }) as unknown as GetShopResultDto;
  const renderCard = (s: GetShopResultDto) =>
    render(
      <I18nextProvider i18n={i18n}>
        <MemoryRouter>
          <ShopStatusCard shop={s} onRefetch={() => {}} />
        </MemoryRouter>
      </I18nextProvider>,
    );
  const reached = { periodKey: '2026-11', acceptedOrderCount: 50, limit: 50, warningLevel: 100, limitReached: true };

  beforeEach(() => mocks.orderLimit.mockReset());
  afterEach(cleanup);

  it('locks the switch and explains the limit, with an Upgrade link for billing managers', () => {
    mocks.orderLimit.mockReturnValue(reached);
    renderCard(onlineShop(['manage_billing']));
    const sw = screen.getByRole('switch', { name: 'Paused: monthly limit reached' }) as HTMLButtonElement;
    expect(sw.disabled).toBe(true);
    expect(sw.getAttribute('aria-checked')).toBe('false');
    expect(screen.getByText('Accepting orders resumes on 1 December 2026.')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Upgrade' }).getAttribute('href')).toBe('/shops/s1/subscription');
    expect(screen.queryByText('Ask the owner to upgrade.')).toBeNull();
  });

  it('shows Ask the owner without a link when billing is not permitted', () => {
    mocks.orderLimit.mockReturnValue(reached);
    renderCard(onlineShop(['manage_shop']));
    expect(screen.getByText('Ask the owner to upgrade.')).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Upgrade' })).toBeNull();
  });

  it.each([[{ ...reached, limitReached: false }], [undefined]])('is unchanged when the limit is not reached (%#)', (data) => {
    mocks.orderLimit.mockReturnValue(data);
    renderCard(onlineShop(['manage_billing']));
    const sw = screen.getByRole('switch', { name: 'Accepting orders' }) as HTMLButtonElement;
    expect(sw.disabled).toBe(false);
    expect(sw.getAttribute('aria-checked')).toBe('true');
    expect(screen.queryByText('Paused: monthly limit reached')).toBeNull();
    expect(screen.queryByRole('link', { name: 'Upgrade' })).toBeNull();
  });

  it('does not show the limit message when the shop is offline', () => {
    mocks.orderLimit.mockReturnValue(reached);
    renderCard({ ...onlineShop(['manage_billing']), isPaused: true } as GetShopResultDto);
    expect(screen.queryByText('Paused: monthly limit reached')).toBeNull();
  });
});

describe('ShopStatusCard legal overdue', () => {
  const overdue = { offlineReason: 'legal_overdue', items: [{ document: 'dpa', name: 'DPA', appliesFrom: '2026-11-01', blocking: true }] };
  const renderCard = (extra: Record<string, unknown>) =>
    render(
      <I18nextProvider i18n={i18n}>
        <MemoryRouter>
          <ShopStatusCard
            shop={{ id: 's1', name: 'Shop', isPaused: true, callerPermissions: ['manage_shop'], ...extra } as unknown as GetShopResultDto}
            onRefetch={() => {}}
          />
        </MemoryRouter>
      </I18nextProvider>,
    );

  beforeEach(() => {
    mocks.orderLimit.mockReset();
    mocks.updateShop.mockReset();
    mocks.toastError.mockReset();
  });
  afterEach(cleanup);

  it('disables the switch and links the explanation to Legal for the owner', () => {
    renderCard({ callerRole: 'owner', legalWarning: overdue });
    expect((screen.getByRole('switch', { name: 'Shop online' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByRole('link', { name: en.nav.offlineLegalOverdue }).getAttribute('href')).toBe('/shops/s1/legal');
  });

  it.each(['manager', 'staff'])('shows plain text without a link for %s', (callerRole) => {
    renderCard({ callerRole, legalWarning: overdue });
    expect(screen.getByText(en.nav.offlineLegalOverdue)).toBeTruthy();
    expect(screen.queryByRole('link', { name: en.nav.offlineLegalOverdue })).toBeNull();
  });

  it('the superadmin message wins when both apply', () => {
    renderCard({ callerRole: 'owner', offlineBySuperadmin: true, legalWarning: overdue });
    expect(screen.getByText(en.nav.offlineBySuperadmin)).toBeTruthy();
    expect(screen.queryByText(en.nav.offlineLegalOverdue)).toBeNull();
  });

  it('shows the dedicated toast when the server refuses with SHOP_LEGAL_OVERDUE', async () => {
    mocks.fetchGoLiveStatus.mockReturnValue({ unwrap: () => Promise.resolve({ allMet: true, criteria: [] }) });
    mocks.updateShop.mockReturnValue({ unwrap: () => Promise.reject({ status: 409, data: { code: 'SHOP_LEGAL_OVERDUE' } }) });
    renderCard({ callerRole: 'owner' });
    fireEvent.click(screen.getByRole('switch', { name: 'Shop online' }));
    await waitFor(() => expect(mocks.toastError).toHaveBeenCalledWith(en.nav.offlineLegalOverdueToast));
  });
});

// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { SubscriptionPage } from './SubscriptionPage';
import en from '../../public/locales/en/common.json';
import * as api from '../services/api';
import * as subApi from '../services/subscriptionApi';
import type { Plan } from '../services/api';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) => {
      const v = key.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown>)?.[k], en);
      return typeof v === 'string' ? v.replace(/\{\{(\w+)\}\}/g, (_, k) => String(opts?.[k])) : key;
    },
    i18n: { language: 'en' },
  }),
}));
vi.mock('react-redux', () => ({ useDispatch: () => vi.fn() }));
vi.mock('../features/layout/usePageTitle', () => ({ usePageTitle: vi.fn() }));
vi.mock('../services/api', () => ({
  useGetShopByIdQuery: vi.fn(),
  useGetShopSubscriptionQuery: vi.fn(),
  useGetPlansQuery: vi.fn(),
  useGetPlanPricingQuery: () => ({ data: [] }),
  useCreateSubscriptionCheckoutMutation: vi.fn(),
  useCancelShopSubscriptionMutation: vi.fn(),
  useResumeShopSubscriptionMutation: vi.fn(),
  useListStaffQuery: vi.fn(),
}));
vi.mock('../services/subscriptionApi', () => ({
  useGetOrderLimitQuery: vi.fn(),
  useConfirmSubscriptionCheckoutMutation: vi.fn(),
  useCancelScheduledChangeMutation: vi.fn(),
  useCreateBillingPortalSessionMutation: vi.fn(),
  useRetrySubscriptionPaymentMutation: vi.fn(),
}));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
beforeEach(() => vi.clearAllMocks());

const mkPlan = (id: string, sortOrder: number, orders: number, isDefault = false): Plan =>
  ({
    id, name: `Plan ${id}`, internalKey: id, isDefault, isVisible: true, sortOrder,
    limits: [{ key: 'ORDERS_PER_MONTH', value: orders }, { key: 'STAFF_ACCOUNTS', value: 7 }],
    createdAt: '', updatedAt: '',
  }) as Plan;

type PortalUnwrap = () => Promise<{ url: string }>;

function setup(
  billingCustomerId: string | null = 'cus_1',
  status = 'active',
  portalUnwrap: PortalUnwrap = () => new Promise<{ url: string }>(() => {}),
) {
  const plans = [mkPlan('free', 0, 30, true), mkPlan('pro', 1, 300)];
  const cancel = vi.fn(() => ({ unwrap: () => Promise.resolve({}) }));
  const portal = vi.fn(() => ({ unwrap: portalUnwrap }));
  const m = (fn: unknown, value: unknown) => vi.mocked(fn as () => unknown).mockReturnValue(value);
  m(api.useGetShopByIdQuery, { data: { currency: 'EUR', countryCode: 'DE', callerPermissions: ['manage_billing'] }, isLoading: false });
  m(api.useGetShopSubscriptionQuery, {
    data: {
      subscription: { status, planId: 'pro', billingInterval: 'monthly', currentPeriodEnd: '2030-01-15T00:00:00Z', billingCustomerId },
      plan: plans[1],
      entitlements: {},
    },
    isLoading: false,
  });
  m(api.useGetPlansQuery, { data: { plans }, isLoading: false });
  m(api.useListStaffQuery, { data: undefined });
  m(subApi.useGetOrderLimitQuery, { data: undefined });
  for (const fn of [
    api.useCreateSubscriptionCheckoutMutation, api.useResumeShopSubscriptionMutation,
    subApi.useConfirmSubscriptionCheckoutMutation, subApi.useCancelScheduledChangeMutation,
    subApi.useRetrySubscriptionPaymentMutation,
  ]) m(fn, [vi.fn(), { isLoading: false }]);
  m(api.useCancelShopSubscriptionMutation, [cancel, { isLoading: false }]);
  m(subApi.useCreateBillingPortalSessionMutation, [portal, { isLoading: false }]);
  render(
    <MemoryRouter initialEntries={['/shops/s1/subscription']}>
      <Routes><Route path="/shops/:shopId/subscription" element={<SubscriptionPage />} /></Routes>
    </MemoryRouter>,
  );
  return { cancel, portal };
}

describe('downgrade confirm dialog', () => {
  it('opens the dialog without cancelling, naming the plan, end date and limit', () => {
    const { cancel } = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Downgrade to Plan free' }));
    expect(cancel).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText('Confirm switch to Plan free')).toBeTruthy();
    expect(screen.getByText(/stays active until .*2030.*30 orders per month/)).toBeTruthy();
  });

  it('confirm calls the cancel mutation and closes the dialog', () => {
    const { cancel } = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Downgrade to Plan free' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirm switch' }));
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('cancel button, backdrop and Escape close without calling the mutation', () => {
    const { cancel } = setup();
    const open = () => fireEvent.click(screen.getByRole('button', { name: 'Downgrade to Plan free' }));
    open();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    open();
    fireEvent.click(screen.getByTestId('downgrade-confirm-backdrop'));
    expect(screen.queryByRole('dialog')).toBeNull();
    open();
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(cancel).not.toHaveBeenCalled();
  });
});

describe('manage billing link', () => {
  const mkWindow = () => ({ location: { href: '' }, close: vi.fn() });
  const stubOpen = (win = mkWindow()) => {
    const openSpy = vi.fn(() => win);
    vi.stubGlobal('open', openSpy);
    return { openSpy, win };
  };

  it('shows when a billing customer exists and opens a blank tab synchronously on click', () => {
    const { openSpy } = stubOpen();
    const { portal } = setup('cus_1');
    fireEvent.click(screen.getByRole('button', { name: en.subscription.managePortal }));
    expect(openSpy).toHaveBeenCalledWith('', '_blank', 'noopener');
    expect(portal).toHaveBeenCalledWith({ shopId: 's1' });
  });

  it('points the opened tab at the portal url without navigating the admin page', async () => {
    const { openSpy, win } = stubOpen();
    const hrefBefore = window.location.href;
    setup('cus_1', 'active', () => Promise.resolve({ url: 'https://portal.example/session' }));
    fireEvent.click(screen.getByRole('button', { name: en.subscription.managePortal }));
    expect(openSpy).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(win.location.href).toBe('https://portal.example/session'));
    expect(window.location.href).toBe(hrefBefore);
    expect(win.close).not.toHaveBeenCalled();
  });

  it('closes the blank tab and shows the error when the session request fails', async () => {
    const { win } = stubOpen();
    setup('cus_1', 'active', () => Promise.reject(new Error('x')));
    fireEvent.click(screen.getByRole('button', { name: en.subscription.managePortal }));
    await waitFor(() => expect(win.close).toHaveBeenCalledTimes(1));
    expect(await screen.findByText(en.subscription.upgradeError)).toBeTruthy();
    expect(win.location.href).toBe('');
  });

  it('is absent without a billing customer', () => {
    setup(null);
    expect(screen.queryByRole('button', { name: en.subscription.managePortal })).toBeNull();
  });

  it.each(['active', 'past_due', 'canceled', 'expired'])('visibility for status %s', (status) => {
    setup('cus_1', status);
    expect(screen.getByRole('button', { name: en.subscription.managePortal })).toBeTruthy();
    cleanup();
    setup(null, status);
    expect(screen.queryByRole('button', { name: en.subscription.managePortal })).toBeNull();
  });
});

// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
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

afterEach(cleanup);

const mkPlan = (id: string, sortOrder: number, orders: number, staff: number, isDefault = false): Plan => ({
  id, name: `Plan ${id}`, internalKey: id, isDefault, isVisible: true, sortOrder,
  limits: [{ key: 'ORDERS_PER_MONTH', value: orders }, { key: 'STAFF_ACCOUNTS', value: staff }],
  createdAt: '', updatedAt: '',
}) as Plan;

const mutation = () => [vi.fn(), { isLoading: false }];

function setup(plans: Plan[]) {
  const m = (fn: unknown, value: unknown) => vi.mocked(fn as () => unknown).mockReturnValue(value);
  m(api.useGetShopByIdQuery, { data: { currency: 'EUR', countryCode: 'DE', callerPermissions: ['manage_billing'] }, isLoading: false });
  m(api.useGetShopSubscriptionQuery, {
    data: { subscription: { status: 'active', planId: plans[0].id, billingInterval: null }, plan: plans[0], entitlements: {} },
    isLoading: false,
  });
  m(api.useGetPlansQuery, { data: { plans }, isLoading: false });
  m(api.useListStaffQuery, { data: undefined });
  m(subApi.useGetOrderLimitQuery, { data: undefined });
  for (const fn of [
    api.useCreateSubscriptionCheckoutMutation, api.useCancelShopSubscriptionMutation, api.useResumeShopSubscriptionMutation,
    subApi.useConfirmSubscriptionCheckoutMutation, subApi.useCancelScheduledChangeMutation,
    subApi.useCreateBillingPortalSessionMutation, subApi.useRetrySubscriptionPaymentMutation,
  ]) m(fn, mutation());
  return render(
    <MemoryRouter initialEntries={['/shops/s1/subscription']}>
      <Routes><Route path="/shops/:shopId/subscription" element={<SubscriptionPage />} /></Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => vi.clearAllMocks());

describe('SubscriptionPage shared features block', () => {
  it('shows "Every plan includes:" once, with the derived staff line, when staff caps match', () => {
    setup([mkPlan('a', 0, 30, 7, true), mkPlan('b', 1, 300, 7), mkPlan('c', 2, -1, 7)]);
    const headings = screen.getAllByText('Every plan includes:');
    expect(headings).toHaveLength(1);
    const block = headings[0].parentElement as HTMLElement;
    expect(within(block).getByText('7 staff accounts')).toBeTruthy();
    expect(within(block).getByText('Custom branding & colours')).toBeTruthy();
    // staff line appears only in the shared block, not on cards
    expect(screen.getAllByText('7 staff accounts')).toHaveLength(1);
    expect(screen.getAllByText('Custom branding & colours')).toHaveLength(1);
    // orders per month stays per card
    expect(screen.getByText('30 orders per month')).toBeTruthy();
    expect(screen.getByText('300 orders per month')).toBeTruthy();
    expect(screen.getByText('Unlimited orders per month')).toBeTruthy();
  });

  it('omits the staff bullet from the shared block and shows each plan its own cap when they diverge', () => {
    setup([mkPlan('a', 0, 30, 2, true), mkPlan('b', 1, 300, 5), mkPlan('c', 2, -1, -1)]);
    const block = screen.getByText('Every plan includes:').parentElement as HTMLElement;
    expect(within(block).queryByText(/staff accounts/i)).toBeNull();
    expect(within(block).getByText('Custom branding & colours')).toBeTruthy();
    expect(screen.getByText('2 staff accounts')).toBeTruthy();
    expect(screen.getByText('5 staff accounts')).toBeTruthy();
    expect(screen.getByText('Unlimited staff accounts')).toBeTruthy();
  });
});

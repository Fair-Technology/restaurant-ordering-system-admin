// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { PlanCard } from './SubscriptionPage';
import en from '../../public/locales/en/common.json';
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

const mkPlan = (over: Partial<Plan>): Plan => ({
  id: 'p', name: 'Plan', internalKey: 'k', isDefault: false, isVisible: true, sortOrder: 0,
  limits: [], createdAt: '', updatedAt: '', ...over,
});

function renderCard(plan: Plan) {
  return render(
    <PlanCard
      plan={plan} index={0} currency="EUR" countryCode="DE" interval="monthly"
      isCurrentPlan={false} action="upgrade" isCancelPending={false} isOwner
      onChoose={vi.fn()} isBusy={false}
    />,
  );
}

const REMOVED = ['Advanced analytics & reports', 'Multiple staff accounts', 'Priority support'];
const paidLimits = [{ key: 'ORDERS_PER_MONTH', value: -1 }, { key: 'STAFF_ACCOUNTS', value: 5 }];

function staticBullets(): string[] {
  return screen.getAllByRole('listitem').map((li) => li.textContent ?? '').filter((x) => !/orders per month|staff accounts/i.test(x));
}

describe('PlanCard feature list', () => {
  it('shows identical static bullets on free and paid cards, with branding on both', () => {
    renderCard(mkPlan({ isDefault: true }));
    const free = staticBullets();
    cleanup();
    renderCard(mkPlan({ limits: paidLimits }));
    const paid = staticBullets();
    expect(paid).toEqual(free);
    expect(paid).toContain('Custom branding & colours');
    for (const r of REMOVED) expect(screen.queryByText(r)).toBeNull();
  });

  it('does not show removed bullets on the free card', () => {
    renderCard(mkPlan({ isDefault: true }));
    for (const r of REMOVED) expect(screen.queryByText(r)).toBeNull();
    expect(screen.getByText('Custom branding & colours')).toBeTruthy();
  });

  it('capitalises the unlimited orders line', () => {
    renderCard(mkPlan({ limits: paidLimits }));
    expect(screen.getByText('Unlimited orders per month')).toBeTruthy();
    expect(screen.getByText('5 staff accounts')).toBeTruthy();
  });

  it('renders finite limits numerically', () => {
    renderCard(mkPlan({ limits: [{ key: 'ORDERS_PER_MONTH', value: 300 }] }));
    expect(screen.getByText('300 orders per month')).toBeTruthy();
  });
});

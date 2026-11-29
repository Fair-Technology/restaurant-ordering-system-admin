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

function renderCard(plan: Plan, extra: { showStaffCap?: boolean } = {}) {
  return render(
    <PlanCard
      plan={plan} index={0} currency="EUR" countryCode="DE" interval="monthly"
      isCurrentPlan={false} action="upgrade" isCancelPending={false} isOwner
      onChoose={vi.fn()} isBusy={false} {...extra}
    />,
  );
}

const REMOVED = ['Advanced analytics & reports', 'Multiple staff accounts', 'Priority support'];
const STATIC = [
  'Custom branding & colours',
  'Email notifications',
];
const paidLimits = [{ key: 'ORDERS_PER_MONTH', value: -1 }, { key: 'STAFF_ACCOUNTS', value: 5 }];

describe('PlanCard content', () => {
  it('no longer renders the static feature checklist or a staff bullet by default', () => {
    renderCard(mkPlan({ limits: paidLimits }));
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
    for (const f of [...STATIC, ...REMOVED]) expect(screen.queryByText(f)).toBeNull();
    expect(screen.queryByText(/staff accounts/i)).toBeNull();
  });

  it('does not render the static checklist on the free card either', () => {
    renderCard(mkPlan({ isDefault: true }));
    expect(screen.queryByText('Custom branding & colours')).toBeNull();
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
  });

  it('shows the capitalised unlimited orders line', () => {
    renderCard(mkPlan({ limits: paidLimits }));
    expect(screen.getByText('Unlimited orders per month')).toBeTruthy();
  });

  it('renders finite orders numerically', () => {
    renderCard(mkPlan({ limits: [{ key: 'ORDERS_PER_MONTH', value: 300 }] }));
    expect(screen.getByText('300 orders per month')).toBeTruthy();
  });

  it('shows its own staff cap when told to (plans diverge)', () => {
    renderCard(mkPlan({ limits: paidLimits }), { showStaffCap: true });
    expect(screen.getByText('5 staff accounts')).toBeTruthy();
    expect(screen.getByText('Unlimited orders per month')).toBeTruthy();
  });
});

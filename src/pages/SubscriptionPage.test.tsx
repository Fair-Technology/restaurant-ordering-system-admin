// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { OrdersRefundNote, PlanCard } from './SubscriptionPage';
import type { Plan } from '../services/api';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: { plan?: string; date?: string }) =>
      opts?.plan ? `${key}:${opts.plan}` : opts?.date ? `${key}:${opts.date}` : key,
    i18n: { language: 'en' },
  }),
}));

const pricing = vi.hoisted(() => ({ data: [] as unknown[] }));
vi.mock('../services/api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../services/api')>()),
  useGetPlanPricingQuery: () => ({ data: pricing.data }),
}));

const plan = {
  id: 'p1',
  name: 'Pro',
  internalKey: 'pro',
  isDefault: false,
  isVisible: true,
  sortOrder: 2,
  limits: [],
  createdAt: '',
  updatedAt: '',
} as Plan;

const renderScheduled = (
  action: 'downgrade' | 'cancel_to_free',
  scheduledTargetDate: string | null,
  isCancelPending = false,
) =>
  render(
    <PlanCard
      plan={plan}
      index={1}
      currency="EUR"
      countryCode="DE"
      interval="monthly"
      isCurrentPlan={false}
      scheduledTargetDate={scheduledTargetDate}
      action={action}
      isCancelPending={isCancelPending}
      isOwner
      onChoose={vi.fn()}
      isBusy={false}
    />,
  );

const renderCard = () =>
  render(
    <PlanCard
      plan={plan}
      index={1}
      currency="EUR"
      countryCode="DE"
      interval="monthly"
      isCurrentPlan={false}
      action="upgrade"
      isCancelPending={false}
      isOwner
      onChoose={vi.fn()}
      isBusy={false}
    />,
  );

afterEach(cleanup);

describe('PlanCard CTA', () => {
  it('shows a not-available message and no button when no price matches the currency', () => {
    pricing.data = [{ currency: 'USD', monthlyAmountCents: 1000, yearlyAmountCents: 10000 }];
    renderCard();
    expect(screen.getByText('subscription.notAvailableInCurrency')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('shows no button when the matched price amount is 0', () => {
    pricing.data = [{ currency: 'EUR', monthlyAmountCents: 0, yearlyAmountCents: 0 }];
    renderCard();
    expect(screen.getByText('subscription.notAvailableInCurrency')).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('still renders the clickable upgrade button when a price exists', () => {
    pricing.data = [{ currency: 'EUR', monthlyAmountCents: 1000, yearlyAmountCents: 10000 }];
    renderCard();
    expect(screen.getByRole('button', { name: 'subscription.upgradeTo:Pro' })).toBeTruthy();
    expect(screen.queryByText('subscription.notAvailableInCurrency')).toBeNull();
  });
});

describe('PlanCard scheduled target', () => {
  it.each([
    ['downgrade', false],
    ['cancel_to_free', true],
  ] as const)('shows badge + disabled date button and no CTA for %s', (action, cancelPending) => {
    pricing.data = [{ currency: 'EUR', monthlyAmountCents: 1000, yearlyAmountCents: 10000 }];
    renderScheduled(action, '2027-01-02', cancelPending);
    expect(screen.getByText('subscription.scheduledTargetBadge')).toBeTruthy();
    expect(screen.getByText(/^subscription\.scheduledTargetButton:/)).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('renders the normal downgrade CTA when not the scheduled target', () => {
    pricing.data = [{ currency: 'EUR', monthlyAmountCents: 1000, yearlyAmountCents: 10000 }];
    renderScheduled('downgrade', null);
    expect(screen.getByRole('button', { name: 'subscription.downgradeTo:Pro' })).toBeTruthy();
    expect(screen.queryByText('subscription.scheduledTargetBadge')).toBeNull();
  });

  it('renders the normal cancel-to-free CTA when not the scheduled target', () => {
    pricing.data = [{ currency: 'EUR', monthlyAmountCents: 1000, yearlyAmountCents: 10000 }];
    renderScheduled('cancel_to_free', null);
    expect(screen.getByRole('button', { name: 'subscription.downgradeTo:Pro' })).toBeTruthy();
    expect(screen.queryByText(/scheduledTargetButton/)).toBeNull();
  });
});

describe('OrdersRefundNote', () => {
  it('renders the refund note text', () => {
    render(<OrdersRefundNote text="Accepted orders count, even if they are refunded later." />);
    expect(screen.getByText('Accepted orders count, even if they are refunded later.')).toBeTruthy();
  });
});

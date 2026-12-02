import { useEffect, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { useDispatch } from 'react-redux';
import { CheckCircle2 } from 'lucide-react';
import {
  useGetShopByIdQuery,
  useGetShopSubscriptionQuery,
  useGetPlansQuery,
  useGetPlanPricingQuery,
  useCreateSubscriptionCheckoutMutation,
  useCancelShopSubscriptionMutation,
  useResumeShopSubscriptionMutation,
  useListStaffQuery,
} from '../services/api';
import type { Plan } from '../services/api';
import {
  useGetOrderLimitQuery,
  useConfirmSubscriptionCheckoutMutation,
  useCancelScheduledChangeMutation,
  useCreateBillingPortalSessionMutation,
  useRetrySubscriptionPaymentMutation,
} from '../services/subscriptionApi';
import { planActionFor, staffCapOf, uniformLimitValue } from '../features/subscription/planAction';
import type { BillingInterval, PlanAction } from '../features/subscription/planAction';
import { currentPlanIdOf, isFreePlan } from '../features/subscription/planDisplay';
import { baseApi } from '../services/baseApi';
import { MySpinner } from '../components/ui/MySpinner';
import { PendingButton } from '../components/ui/PendingButton';
import { MyButton } from '../components/ui/MyButton';
import { useModalA11y } from '../hooks/useModalA11y';
import { PageHeader, Section } from '../components/layout/Page';
import { badgeClass, chipClass } from '../components/layout/pageStyles';
import { formatShopCents, formatShopDate } from '../utils/locale';
import { usePageTitle } from '../features/layout/usePageTitle';
import { translateServerError } from '../features/api/serverErrorMessage';

// Taglines shown beneath each plan name, indexed by sort position
const PLAN_TAGLINE_KEYS = [
  'subscription.tagline0',
  'subscription.tagline1',
  'subscription.tagline2',
  'subscription.tagline3',
];

// Base features every plan includes
const BASE_FEATURE_KEYS = [
  'subscription.featureStorefront',
  'subscription.featureCatalog',
  'subscription.featureDashboard',
  'subscription.featureEmailNotifications',
  'subscription.featureBasicAnalytics',
  'subscription.featureBranding',
];

function formatLimitKey(key: string): string {
  return key.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function limitKeyLabel(key: string, t: TFunction): string {
  if (key === 'ORDERS_PER_MONTH') return t('subscription.limitOrdersPerMonth');
  if (key === 'STAFF_ACCOUNTS') return t('subscription.limitStaffAccounts');
  return formatLimitKey(key);
}

/** "300 orders per month" / "Unlimited staff accounts" — capitalised, localised number. */
function formatLimitText(key: string, value: number, t: TFunction, language: string): string {
  const text = `${value === -1 ? t('subscription.unlimited') : value.toLocaleString(language)} ${limitKeyLabel(key, t)}`;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function formatPrice(cents: number, currency: string, language: string, countryCode?: string | null): string {
  return formatShopCents(cents, currency, language, countryCode, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
}

interface PlanCardProps {
  plan: Plan;
  index: number;
  currency: string;
  countryCode: string;
  interval: BillingInterval;
  isCurrentPlan: boolean;
  /**
   * ISO date the scheduled change takes effect, set only on the one card that is the
   * target of a scheduled downgrade / cancel-to-free; null on every other card.
   */
  scheduledTargetDate?: string | null;
  action: PlanAction;
  isCancelPending: boolean;
  isOwner: boolean;
  onChoose: (plan: Plan, action: PlanAction) => void;
  isBusy: boolean;
  /** Show this plan's own staff-accounts cap (only when plans differ on it). */
  showStaffCap?: boolean;
}

export function PlanCard({
  plan,
  index,
  currency,
  countryCode,
  interval,
  isCurrentPlan,
  scheduledTargetDate = null,
  action,
  isCancelPending,
  isOwner,
  onChoose,
  isBusy,
  showStaffCap = false,
}: PlanCardProps) {
  const { t, i18n } = useTranslation();
  const { data: pricingList } = useGetPlanPricingQuery({ planId: plan.id });

  const pricing = pricingList?.find(
    (p) => p.currency.toUpperCase() === currency.toUpperCase(),
  );

  const isFree = isFreePlan(plan);
  const tagline = t(PLAN_TAGLINE_KEYS[index] ?? 'subscription.taglineDefault');

  let priceDisplay = '';
  let periodLabel = '';
  let hasPrice = false;

  if (isFree) {
    priceDisplay = t('subscription.free');
  } else if (pricing) {
    const amount = interval === 'yearly' ? pricing.yearlyAmountCents : pricing.monthlyAmountCents;
    if (amount > 0) {
      priceDisplay = formatPrice(amount, currency, i18n.language, countryCode);
      periodLabel = t(interval === 'yearly' ? 'subscription.perYear' : 'subscription.perMonth');
      hasPrice = true;
    }
  }

  const ordersLimit = plan.limits.find((l) => l.key === 'ORDERS_PER_MONTH');
  const ordersText = ordersLimit ? formatLimitText(ordersLimit.key, ordersLimit.value, t, i18n.language) : null;
  const staffLimit = showStaffCap ? plan.limits.find((l) => l.key === 'STAFF_ACCOUNTS') : undefined;
  const staffText = staffLimit ? formatLimitText(staffLimit.key, staffLimit.value, t, i18n.language) : null;

  return (
    <div
      className={`relative flex min-w-0 flex-col rounded-2xl bg-white ${
        isCurrentPlan ? 'border-2 border-ink' : 'border border-line'
      }`}
    >
      <div className="flex flex-1 flex-col p-5">
        {/* Plan name + description */}
        <div className="mb-3 flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-[22px] leading-tight font-semibold break-words">{plan.name}</h3>
            <p className="mt-1 text-[13px] leading-snug text-muted break-words">{tagline}</p>
          </div>
          {isCurrentPlan && (
            <span className="flex-shrink-0 rounded-full bg-ink px-2 py-0.5 text-[11px] font-bold text-white">
              {t('subscription.currentPlanBadge')}
            </span>
          )}
          {scheduledTargetDate && (
            <span className="flex-shrink-0 rounded-full bg-ink px-2 py-0.5 text-[11px] font-bold text-white">
              {t('subscription.scheduledTargetBadge')}
            </span>
          )}
        </div>

        {/* Price + orders per month */}
        <div className="mb-4 flex min-w-0 flex-1 flex-col gap-2 border-b border-line-soft pb-4">
          {isFree ? (
            <p className="text-[32px] leading-none font-bold">{t('subscription.free')}</p>
          ) : hasPrice ? (
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
              <p className="text-[32px] leading-none font-bold">{priceDisplay}</p>
              <span className="text-[13px] text-[#8a7f77]">{periodLabel}</span>
            </div>
          ) : (
            <p className="text-2xl leading-none font-semibold text-[#c8bfb6]">—</p>
          )}
          {ordersText && <p className="min-w-0 text-[18px] leading-tight font-semibold break-words text-ink">{ordersText}</p>}
          {staffText && <p className="min-w-0 text-[13px] break-words text-[#4a413b]">{staffText}</p>}
        </div>

        {/* CTA button */}
        {scheduledTargetDate ? (
          <div className="flex h-10 w-full cursor-default items-center justify-center rounded-full bg-sand text-sm font-semibold text-[#8a7f77] select-none">
            {t('subscription.scheduledTargetButton', {
              date: formatShopDate(scheduledTargetDate, i18n.language, countryCode),
            })}
          </div>
        ) : action === 'current' ? (
          <div className="flex h-10 w-full cursor-default items-center justify-center rounded-full bg-sand text-sm font-semibold text-[#8a7f77] select-none">
            {t('subscription.currentPlanBadge')}
          </div>
        ) : !isOwner ? null : action === 'downgrade_blocked' || action === 'cancel_blocked' ? (
          <div className="w-full rounded-xl border border-[#f5c2bd] bg-[#fdeceb] px-3 py-2.5 text-center text-xs font-semibold text-[#b42318]">
            {t('subscription.downgradeBlocked', { n: staffCapOf(plan) ?? 0 })}
          </div>
        ) : !isFree && !hasPrice ? (
          <div className="w-full rounded-xl border border-line bg-sand px-3 py-2.5 text-center text-xs font-semibold text-[#8a7f77]">
            {t('subscription.notAvailableInCurrency')}
          </div>
        ) : action === 'downgrade' || action === 'cancel_to_free' ? (
          isCancelPending ? null : (
            <PendingButton
              type="button"
              isPending={isBusy}
              onClick={() => onChoose(plan, action)}
              className="h-10 w-full rounded-full border border-[#f5c2bd] bg-white text-sm font-bold text-[#b42318] transition-colors hover:bg-[#fdeceb] disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isBusy ? t('subscription.cancellingSubscription') : t('subscription.downgradeTo', { plan: plan.name })}
            </PendingButton>
          )
        ) : (
          <PendingButton
            type="button"
            isPending={isBusy}
            onClick={() => onChoose(plan, action)}
            className="h-10 w-full rounded-full bg-ink text-sm font-bold text-white transition-colors hover:bg-black disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isBusy
              ? t('subscription.upgrading')
              : action === 'switch_interval'
                ? `${t('subscription.billingInterval')}: ${t(interval === 'yearly' ? 'subscription.yearly' : 'subscription.monthly')}`
                : t('subscription.upgradeTo', { plan: plan.name })}
          </PendingButton>
        )}
      </div>
    </div>
  );
}

/** Small muted note shown under the orders usage meter. */
export function OrdersRefundNote({ text }: { text: string }) {
  return <p className="px-4 pb-2 text-[12px] leading-snug text-muted">{text}</p>;
}

/** One usage line with a warm track and a filled bar; no bar when the plan has no limit. */
function UsageMeter({ label, used, limit, fill, unlimitedText }: { label: string; used: number; limit: number | null; fill: string; unlimitedText: string }) {
  const pct = limit && limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  const full = limit !== null && limit > 0 && used >= limit;
  return (
    <div className="px-4 py-2">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-semibold">{label}</span>
        <span className={`text-[13px] font-bold ${full ? 'text-[#b42318]' : 'text-[#4a413b]'}`}>
          {limit === null ? `${used} · ${unlimitedText}` : `${used} / ${limit}`}
        </span>
      </div>
      {limit !== null && (
        <div
          role="meter"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={limit}
          aria-valuenow={Math.min(used, limit)}
          className="mt-1 h-2 overflow-hidden rounded-full bg-[#efe7de]"
        >
          <div className={`h-full rounded-full ${full ? 'bg-[#b42318]' : fill}`} style={{ width: `${pct}%` }} />
        </div>
      )}
    </div>
  );
}

/** Styled confirm shown before a downgrade / cancel-to-free, so a stray click never schedules it. */
function DowngradeConfirmDialog({
  title,
  body,
  pending,
  onCancel,
  onConfirm,
}: {
  title: string;
  body: string;
  pending: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement>(null);
  const onKeyDown = useModalA11y({ onClose: onCancel, containerRef, disabled: pending });
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" data-testid="downgrade-confirm-backdrop" onClick={() => { if (!pending) onCancel(); }} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="downgrade-confirm-title"
        tabIndex={-1}
        onKeyDown={onKeyDown}
        ref={containerRef}
        className="relative w-full max-w-sm rounded-2xl bg-white shadow-xl"
      >
        <div className="border-b border-gray-100 px-6 py-4">
          <h2 id="downgrade-confirm-title" className="text-base font-semibold text-gray-900">{title}</h2>
        </div>
        <div className="px-6 py-4">
          <p className="text-sm text-gray-600">{body}</p>
        </div>
        <div className="flex justify-end gap-2 border-t border-gray-100 px-6 py-4">
          <MyButton type="button" variant="secondary" size="sm" disabled={pending} onClick={onCancel}>
            {t('common.cancel')}
          </MyButton>
          <MyButton type="button" variant="danger" size="sm" isPending={pending} onClick={onConfirm}>
            {t('subscription.confirmSwitchButton')}
          </MyButton>
        </div>
      </div>
    </div>
  );
}

export function SubscriptionPage() {
  usePageTitle('nav.subscription');
  const { shopId } = useParams<{ shopId: string }>();
  const { t, i18n } = useTranslation();
  const dispatch = useDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const [upgradeError, setUpgradeError] = useState<string | null>(null);
  const [busyPlanId, setBusyPlanId] = useState<string | null>(null);
  const [pendingDowngrade, setPendingDowngrade] = useState<{ plan: Plan; action: PlanAction } | null>(null);
  const [isResuming, setIsResuming] = useState(false);
  const [intervalOverride, setIntervalOverride] = useState<BillingInterval | null>(null);
  const [paymentConfirmed, setPaymentConfirmed] = useState(false);
  const [isKeepingChange, setIsKeepingChange] = useState(false);
  const [isPayingNow, setIsPayingNow] = useState(false);
  const confirmedSessionRef = useRef<string | null>(null);
  const [actionMessage, setActionMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const { data: shop, isLoading: shopLoading } = useGetShopByIdQuery({ shopId: shopId! });
  const canManage = (shop?.callerPermissions ?? []).includes('manage_billing');
  const canManageStaff = (shop?.callerPermissions ?? []).includes('manage_staff');
  const { data: subscriptionData, isLoading: subLoading } = useGetShopSubscriptionQuery(
    { shopId: shopId! },
    { refetchOnMountOrArgChange: true },
  );
  const { data: plansData, isLoading: plansLoading } = useGetPlansQuery({});
  const [createSubscriptionCheckout] = useCreateSubscriptionCheckoutMutation();
  const [cancelShopSubscription] = useCancelShopSubscriptionMutation();
  const [resumeShopSubscription] = useResumeShopSubscriptionMutation();
  const [confirmSubscriptionCheckout] = useConfirmSubscriptionCheckoutMutation();
  const [cancelScheduledChange] = useCancelScheduledChangeMutation();
  const [createBillingPortalSession, { isLoading: isOpeningPortal }] = useCreateBillingPortalSessionMutation();
  const [retrySubscriptionPayment] = useRetrySubscriptionPaymentMutation();
  const { data: staffData } = useListStaffQuery({ shopId: shopId! }, { skip: !canManage || !canManageStaff });

  const paymentParam = searchParams.get('payment');
  const sessionId = searchParams.get('session_id');

  function dismissBanner() {
    setPaymentConfirmed(false);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete('payment');
      next.delete('session_id');
      return next;
    });
  }

  // Start the toggle on the interval the shop already pays, so its own plan reads as current; the
  // user's own pick overrides that.
  const paidInterval = subscriptionData?.subscription.billingInterval ?? null;
  const interval = intervalOverride ?? paidInterval ?? 'monthly';

  // Back from Stripe Checkout: ask the server to read the session so the plan changes without waiting for the webhook.
  useEffect(() => {
    if (!shopId || paymentParam !== 'success' || !sessionId || confirmedSessionRef.current === sessionId) return;
    confirmedSessionRef.current = sessionId;
    confirmSubscriptionCheckout({ shopId, sessionId })
      .unwrap()
      .then(() => {
        // The confirm only invalidates id-specific tags, which the subscription query (providing the bare tag) ignores
        dispatch(baseApi.util.invalidateTags(['Subscriptions']));
        setPaymentConfirmed(true);
      })
      .catch(() => setActionMessage({ type: 'error', text: t('subscription.upgradeError') }))
      .finally(() =>
        setSearchParams((prev) => {
          const next = new URLSearchParams(prev);
          next.delete('payment');
          next.delete('session_id');
          return next;
        }),
      );
  }, [shopId, paymentParam, sessionId, confirmSubscriptionCheckout, dispatch, setSearchParams, t]);

  const isOwner = (shop?.callerPermissions ?? []).includes('manage_billing');

  const subscription = subscriptionData?.subscription;
  const { data: limit } = useGetOrderLimitQuery({ shopId: shopId! });

  async function handleChoose(plan: Plan, action: PlanAction) {
    if (!shopId) return;
    setUpgradeError(null);
    setActionMessage(null);
    setBusyPlanId(plan.id);
    try {
      if (action === 'cancel_to_free') {
        await cancelShopSubscription({ shopId }).unwrap();
        setActionMessage({ type: 'success', text: t('subscription.cancelSuccess') });
        return;
      }
      const result = await createSubscriptionCheckout({ shopId, body: { planId: plan.id, billingInterval: interval } }).unwrap();
      if (result.kind === 'checkout') {
        window.location.href = result.url;
        return;
      }
      if (result.kind === 'applied') setActionMessage({ type: 'success', text: t('subscription.upgradeApplied') });
    } catch (err) {
      setUpgradeError(translateServerError(err, t, t('subscription.upgradeError')));
    } finally {
      setBusyPlanId(null);
    }
  }

  function handleChooseClick(plan: Plan, action: PlanAction) {
    if (action === 'downgrade' || action === 'cancel_to_free') {
      setPendingDowngrade({ plan, action });
      return;
    }
    handleChoose(plan, action);
  }

  function handleConfirmDowngrade() {
    if (!pendingDowngrade) return;
    void handleChoose(pendingDowngrade.plan, pendingDowngrade.action);
    setPendingDowngrade(null);
  }

  function downgradeBody(plan: Plan): string {
    const ordersLimit = plan.limits.find((l) => l.key === 'ORDERS_PER_MONTH');
    const limitText = ordersLimit ? formatLimitText(ordersLimit.key, ordersLimit.value, t, i18n.language) : '';
    if (!subscription?.currentPeriodEnd) return t('subscription.confirmSwitchBodyNoDate', { plan: plan.name, limit: limitText });
    const date = formatShopDate(subscription.currentPeriodEnd, i18n.language, shop?.countryCode);
    return t('subscription.confirmSwitchBody', { date, plan: plan.name, limit: limitText });
  }

  async function handleKeepCurrentPlan() {
    if (!shopId) return;
    setIsKeepingChange(true);
    setActionMessage(null);
    try {
      await cancelScheduledChange({ shopId }).unwrap();
      // Its tags are id-specific, which the subscription query (providing the bare tag) ignores
      dispatch(baseApi.util.invalidateTags(['Subscriptions']));
    } catch {
      setActionMessage({ type: 'error', text: t('subscription.upgradeError') });
    } finally {
      setIsKeepingChange(false);
    }
  }

  async function handleUpdateCard() {
    if (!shopId) return;
    setActionMessage(null);
    try {
      const { url } = await createBillingPortalSession({ shopId }).unwrap();
      window.location.href = url;
    } catch {
      setActionMessage({ type: 'error', text: t('subscription.upgradeError') });
    }
  }

  async function handleOpenPortal() {
    if (!shopId) return;
    setActionMessage(null);
    // Open synchronously on the click, before the await — browsers block window.open after an await.
    // Not 'noopener': that makes window.open return null, leaving no reference to navigate. Sever opener manually.
    const portalWindow = window.open('about:blank', '_blank');
    if (portalWindow) {
      try {
        portalWindow.opener = null;
      } catch {
        // Some browsers make opener read-only; ignore — best effort against reverse-tabnabbing.
      }
    }
    try {
      const { url } = await createBillingPortalSession({ shopId }).unwrap();
      if (portalWindow) portalWindow.location.href = url;
    } catch {
      portalWindow?.close();
      setActionMessage({ type: 'error', text: t('subscription.upgradeError') });
    }
  }

  async function handlePayNow() {
    if (!shopId) return;
    setIsPayingNow(true);
    setActionMessage(null);
    try {
      await retrySubscriptionPayment({ shopId }).unwrap();
      // Same as above: the page's subscription query would not see the paid invoice
      dispatch(baseApi.util.invalidateTags(['Subscriptions']));
    } catch (err) {
      setActionMessage({
        type: 'error',
        text: translateServerError(err, t, t('subscription.upgradeError')),
      });
    } finally {
      setIsPayingNow(false);
    }
  }

  async function handleResume() {
    if (!shopId) return;
    setIsResuming(true);
    setActionMessage(null);
    try {
      await resumeShopSubscription({ shopId }).unwrap();
      setActionMessage({ type: 'success', text: t('subscription.resumeSuccess') });
    } catch {
      setActionMessage({ type: 'error', text: t('subscription.upgradeError') });
    } finally {
      setIsResuming(false);
    }
  }

  if (shop && !canManage) {
    return (
      <div>
        <PageHeader eyebrow={t('nav.group.business')} title={t('nav.subscription')} />
        <Section padded>
          <p className="text-sm text-[#4a413b]">{t('subscription.accessDenied')}</p>
        </Section>
      </div>
    );
  }

  if (shopLoading || subLoading || plansLoading) {
    return <MySpinner label={t('subscription.loading')} />;
  }

  const currency = shop?.currency ?? 'USD';
  const plans = plansData?.plans ?? [];
  const sharedStaffCap = uniformLimitValue(plans, 'STAFF_ACCOUNTS');
  const isCancelPending = subscription?.cancelAtPeriodEnd === true;
  const currentPlanId = currentPlanIdOf(subscriptionData);
  const currentPlan = plans.find((p) => p.id === currentPlanId);
  const currentInterval = subscription?.billingInterval ?? null;
  const activeStaff = staffData?.activeCount ?? 0;
  const scheduled = subscription?.scheduledChange ?? null;
  const scheduledTargetPlanId = scheduled
    ? scheduled.planId
    : isCancelPending
      ? plans.find((p) => p.isDefault)?.id ?? null
      : null;
  const scheduledPlan = scheduled ? plans.find((p) => p.id === scheduled.planId) : undefined;
  const paymentFailedAt = subscription?.status === 'past_due' ? subscription.paymentFailedAt : null;
  const graceEnd = subscriptionData?.entitlements?.graceEndsAt ?? null;

  const banner = 'mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border px-3.5 py-2.5 text-sm';
  const bannerBtn = (dark: boolean) =>
    `h-8 rounded-full px-3.5 text-[13px] font-bold disabled:cursor-not-allowed disabled:opacity-40 ${
      dark ? 'bg-ink text-white hover:bg-black' : 'border border-[#e3d9ce] bg-white text-ink hover:bg-sand'
    }`;
  const closeBtn = 'ml-auto flex h-7 w-7 items-center justify-center rounded-full text-lg leading-none text-[#8a7f77] hover:bg-white/60 hover:text-ink';
  const staffCap = currentPlan ? staffCapOf(currentPlan) : (staffData?.limit ?? null);
  const status = subscription?.status;
  const statusBadge =
    status === 'active' ? badgeClass.good : status === 'past_due' ? badgeClass.warn : status === 'canceled' || status === 'expired' ? badgeClass.bad : badgeClass.neutral;

  return (
    <div>
      <PageHeader eyebrow={t('nav.group.business')} title={t('nav.subscription')} />

      {/* Payment result banners */}
      {paymentConfirmed && (
        <div role="status" className={`${banner} border-[#cfe6d6] bg-[#e6f3ea] text-[#1d5a32]`}>
          <span>{t('subscription.paymentSuccess')}</span>
          <button type="button" aria-label={t('subscription.dismiss')} onClick={dismissBanner} className={closeBtn}>
            ×
          </button>
        </div>
      )}
      {paymentParam === 'cancelled' && (
        <div role="status" className={`${banner} border-line bg-white text-[#4a413b]`}>
          <span>{t('subscription.paymentCancelled')}</span>
          <button type="button" aria-label={t('subscription.dismiss')} onClick={dismissBanner} className={closeBtn}>
            ×
          </button>
        </div>
      )}

      {/* Action feedback banner */}
      {actionMessage && (
        <div
          role={actionMessage.type === 'error' ? 'alert' : 'status'}
          className={`${banner} ${
            actionMessage.type === 'success'
              ? 'border-[#cfe6d6] bg-[#e6f3ea] text-[#1d5a32]'
              : 'border-[#f5c2bd] bg-[#fdeceb] text-[#8f1c13]'
          }`}
        >
          <span>{actionMessage.text}</span>
          <button type="button" aria-label={t('subscription.dismiss')} onClick={() => setActionMessage(null)} className={closeBtn}>
            ×
          </button>
        </div>
      )}

      {/* Scheduled downgrade banner */}
      {scheduled && (
        <div className={`${banner} border-[#f1dfae] bg-[#fff6e0] text-[#5c3c00]`}>
          <span className="min-w-0 flex-1">
            {t('subscription.changeScheduled', {
              plan: scheduledPlan?.name ?? '',
              date: formatShopDate(scheduled.effectiveAt, i18n.language, shop?.countryCode),
            })}
          </span>
          {isOwner && (
            <PendingButton type="button" isPending={isKeepingChange} onClick={handleKeepCurrentPlan} className={bannerBtn(false)}>
              {t('subscription.keepCurrentPlan')}
            </PendingButton>
          )}
        </div>
      )}

      {/* Failed-payment block */}
      {paymentFailedAt && (
        <div role="alert" className={`${banner} border-[#f5c2bd] bg-[#fdeceb] text-[#8f1c13]`}>
          <span className="min-w-0 flex-1">
            {t('subscription.paymentFailed', {
              date: formatShopDate(graceEnd ?? paymentFailedAt, i18n.language, shop?.countryCode),
            })}
          </span>
          {isOwner && (
            <div className="flex flex-shrink-0 gap-2">
              <PendingButton type="button" isPending={isOpeningPortal} onClick={handleUpdateCard} className={bannerBtn(false)}>
                {t('subscription.updateCard')}
              </PendingButton>
              <PendingButton type="button" isPending={isPayingNow} onClick={handlePayNow} className={bannerBtn(true)}>
                {t('subscription.payNow')}
              </PendingButton>
            </div>
          )}
        </div>
      )}

      {/* Cancel-at-period-end banner */}
      {isCancelPending && subscription?.currentPeriodEnd && (
        <div className={`${banner} border-[#f1dfae] bg-[#fff6e0] text-[#5c3c00]`}>
          <span className="min-w-0 flex-1">
            {t('subscription.cancelScheduled', {
              date: formatShopDate(subscription.currentPeriodEnd, i18n.language, shop?.countryCode),
            })}
          </span>
          {isOwner && (
            <PendingButton type="button" isPending={isResuming} onClick={handleResume} className={bannerBtn(false)}>
              {isResuming ? t('subscription.resuming') : t('subscription.keepPlan')}
            </PendingButton>
          )}
        </div>
      )}

      {/* Current plan and usage */}
      <div className="max-w-3xl">
        <Section
          title={t('subscription.currentPlan')}
          hint={subscription?.planSource === 'superadmin_override' ? t('subscription.overrideNote') : undefined}
        >
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line-soft px-4 py-2">
            <span className="font-display text-[22px] leading-tight font-semibold">{currentPlan?.name ?? subscriptionData?.plan?.name ?? '—'}</span>
            {status && <span className={statusBadge}>{t(`subscription.statusValue.${status}`)}</span>}
            <span className="ml-auto flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted">
              {currentInterval && (
                <span>
                  {t('subscription.billingInterval')}:{' '}
                  <span className="font-semibold text-ink">{t(`subscription.${currentInterval}`)}</span>
                </span>
              )}
              {subscription?.currentPeriodEnd && !isCancelPending && (
                <span>
                  {t('subscription.periodEnd')}:{' '}
                  <span className="font-semibold text-ink">{formatShopDate(subscription.currentPeriodEnd, i18n.language, shop?.countryCode)}</span>
                </span>
              )}
            </span>
          </div>
          {isOwner && subscription?.billingCustomerId && (
            <div className="border-b border-line-soft px-4 py-2">
              <PendingButton
                type="button"
                isPending={isOpeningPortal}
                onClick={handleOpenPortal}
                className="text-[13px] font-semibold text-ink underline underline-offset-2 hover:text-black disabled:cursor-not-allowed disabled:opacity-40"
              >
                {t('subscription.managePortal')}
              </PendingButton>
            </div>
          )}
          {limit && (
            <>
              <UsageMeter
                label={t('subscription.ordersUsage')}
                used={limit.acceptedOrderCount}
                limit={limit.limit}
                fill="bg-ink"
                unlimitedText={t('subscription.unlimited')}
              />
              <OrdersRefundNote text={t('subscription.ordersRefundNote')} />
            </>
          )}
          {staffData && (
            <UsageMeter
              label={t('subscription.staffUsage')}
              used={activeStaff}
              limit={staffCap}
              fill="bg-[#2f8a4c]"
              unlimitedText={t('subscription.unlimited')}
            />
          )}
        </Section>
      </div>

      {/* Plan choice */}
      <div className="mt-6 mb-3.5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[15px] font-bold">{t('subscription.choosePlan')}</h2>
        {/* Monthly / yearly toggle */}
        <div role="group" aria-label={t('subscription.billingInterval')} className="flex gap-2">
          {(['monthly', 'yearly'] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={interval === value}
              onClick={() => setIntervalOverride(value)}
              className={chipClass(interval === value)}
            >
              {t(`subscription.${value}`)}
            </button>
          ))}
        </div>
      </div>

      {/* Plan cards */}
      {plans.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {plans.map((plan, index) => (
            <PlanCard
              key={plan.id}
              plan={plan}
              index={index}
              currency={currency}
              countryCode={shop?.countryCode ?? ''}
              isCurrentPlan={currentPlanId === plan.id}
              scheduledTargetDate={
                plan.id === scheduledTargetPlanId ? subscription?.currentPeriodEnd ?? null : null
              }
              interval={interval}
              isCancelPending={isCancelPending}
              isOwner={isOwner}
              action={planActionFor({
                current: currentPlan ?? { id: currentPlanId ?? '', sortOrder: 0 },
                currentInterval,
                target: plan,
                targetInterval: interval,
                activeStaff,
              })}
              onChoose={handleChooseClick}
              isBusy={busyPlanId === plan.id}
              showStaffCap={sharedStaffCap === null}
            />
          ))}
        </div>
      )}

      {/* Shared features, once */}
      {plans.length > 0 && (
        <div className="mt-4 rounded-2xl border border-line bg-white p-5">
          <h3 className="mb-3 text-[15px] font-bold">{t('subscription.everyPlanIncludes')}</h3>
          <ul className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
            {[
              ...(sharedStaffCap !== null ? [formatLimitText('STAFF_ACCOUNTS', sharedStaffCap, t, i18n.language)] : []),
              ...BASE_FEATURE_KEYS.map((k) => t(k)),
            ].map((feature) => (
              <li key={feature} className="flex min-w-0 items-start gap-2 text-[13px] text-[#4a413b]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#2f8a4c]" aria-hidden="true" />
                <span className="min-w-0 break-words">{feature}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {pendingDowngrade && (
        <DowngradeConfirmDialog
          title={t('subscription.confirmSwitchTitle', { plan: pendingDowngrade.plan.name })}
          body={downgradeBody(pendingDowngrade.plan)}
          pending={busyPlanId === pendingDowngrade.plan.id}
          onCancel={() => setPendingDowngrade(null)}
          onConfirm={handleConfirmDowngrade}
        />
      )}

      {upgradeError && <p role="alert" className="mt-3 text-sm text-[#b42318]">{upgradeError}</p>}
    </div>
  );
}

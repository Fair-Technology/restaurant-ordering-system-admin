import { useCallback, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useNow } from '../../features/orders/useNow';
import type { GetShopResultDto } from '../../services/api';
import { useLazyGetGoLiveStatusQuery, useUpdateShopMutation } from '../../services/api';
import { useGetOrderLimitQuery } from '../../services/subscriptionApi';
import {
  ORDERS_PAUSED_MESSAGE_MAX,
  canGoOnline,
  canToggleOrdersPause,
  cleanOrdersPausedMessage,
  formatPauseEnd,
  formatPeriodReset,
  isLegalOverdueError,
  isOfflineBySuperadminError,
  isOrdersPausedAt,
  shopLiveState,
} from '../../features/shops/shopStatus';
import { apiErrorMessage } from '../../features/api/errorMessage';
import { useToast } from '../../contexts/ToastContext';
import { Section } from '../layout/Page';
import { MyButton } from '../ui/MyButton';
import { MyInput } from '../ui/MyInput';
import { ClickTooltip } from '../ui/ClickTooltip';
import { MySwitch } from '../ui/MySwitch';
import { TakeShopOfflineModal } from './GoLiveModal';
import { PauseOrdersDialog } from './PauseOrdersDialog';

interface Props {
  shop: GetShopResultDto;
  onRefetch: () => void;
}

/**
 * The shop's two status switches: Online (off = the storefront shows no menu at all) and
 * Accepting orders (off = paused: menu stays, ordering refused), plus the optional message
 * diners see while paused. On always means normal operation.
 */
export function ShopStatusCard({ shop, onRefetch }: Props) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const shopId = shop.id!;
  const [updateShop, { isLoading: saving }] = useUpdateShopMutation();
  const [fetchGoLiveStatus, { isFetching: goLiveChecking }] = useLazyGetGoLiveStatusQuery();
  const [modal, setModal] = useState<'offline' | 'pauseOrders' | null>(null);
  const [messageState, setMessageState] = useState<string | null>(null);

  const [blockedTooltipOpen, setBlockedTooltipOpen] = useState(false);
  const onlineRowRef = useRef<HTMLDivElement>(null);
  const dismissTooltip = useCallback(() => setBlockedTooltipOpen(false), []);

  const nowMs = useNow(30_000);
  const liveState = shopLiveState(shop, nowMs);
  const online = liveState !== 'offline';
  const { data: orderLimit } = useGetOrderLimitQuery({ shopId }, { pollingInterval: 60_000 });
  const canManageBilling = (shop.callerPermissions ?? []).includes('manage_billing');
  const monthlyLimitReached = online && orderLimit?.limitReached === true;
  const takenOfflineByPlatform = shop.offlineBySuperadmin === true;
  const legalOverdue = !takenOfflineByPlatform && shop.legalWarning?.offlineReason === 'legal_overdue';
  const message = messageState ?? shop.ordersPausedMessage ?? '';
  const showBlockedTooltip = blockedTooltipOpen && !online && canGoOnline(shop);
  const busy = saving || goLiveChecking;

  const save = async (updateShopRequest: Parameters<typeof updateShop>[0]['body'], saved?: string) => {
    try {
      await updateShop({ shopId, body: updateShopRequest }).unwrap();
      onRefetch();
      if (saved) toast.success(saved);
      return true;
    } catch (err) {
      toast.error(
        isOfflineBySuperadminError(err)
          ? t('nav.offlineBySuperadminToast')
          : isLegalOverdueError(err)
            ? t('nav.offlineLegalOverdueToast')
            : apiErrorMessage(err, t('shops.statusFailedToSave')),
      );
      return false;
    }
  };

  // Going offline asks for confirmation; going online first runs the go-live checklist
  const changeOnline = async (next: boolean) => {
    if (!next) {
      setModal('offline');
      return;
    }
    try {
      const result = await fetchGoLiveStatus({ shopId }).unwrap();
      if (result.allMet) await save({ isPaused: false });
      else setBlockedTooltipOpen(true);
    } catch {
      toast.error(t('shops.statusFailedToSave'));
    }
  };

  return (
    <Section
      title={t('shops.shopStatusTitle')}
      description={t('shops.settingsPage.statusDescription')}
      padded
    >
      <div ref={onlineRowRef} className="relative flex items-start justify-between gap-4">
        <div>
          <p id="shop-online-label" className="text-sm font-semibold text-ink">
            {t('shops.statusOnline')}
          </p>
          <p id="shop-online-help" className="text-[13px] text-muted">
            {t('shops.statusOnlineHelp')}
          </p>
          {takenOfflineByPlatform && <p className="mt-1 text-sm text-[#b42318]">{t('nav.offlineBySuperadmin')}</p>}
          {legalOverdue &&
            (shop.callerRole === 'owner' ? (
              <p className="mt-1 text-sm text-[#b42318]">
                <Link to={`/shops/${shopId}/legal`} className="underline">
                  {t('nav.offlineLegalOverdue')}
                </Link>
              </p>
            ) : (
              <p className="mt-1 text-sm text-[#b42318]">{t('nav.offlineLegalOverdue')}</p>
            ))}
        </div>
        <MySwitch
          checked={online}
          onChange={changeOnline}
          disabled={!canGoOnline(shop)}
          isPending={busy}
          labelledBy="shop-online-label"
          describedBy={showBlockedTooltip ? 'shop-online-help shop-online-blocked-tooltip' : 'shop-online-help'}
        />
        {showBlockedTooltip && (
          <ClickTooltip
            id="shop-online-blocked-tooltip"
            message={t('shops.cannotGoOnlineTooltip')}
            onDismiss={dismissTooltip}
            containerRef={onlineRowRef}
            linkTo={`/shops/${shopId}/go-live`}
            linkLabel={t('nav.checklist')}
          />
        )}
      </div>

      <div className="mt-4 space-y-3 border-t border-line-soft pt-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p id="accepting-orders-label" className="text-sm font-semibold text-ink">
              {monthlyLimitReached ? t('shops.statusLimitReachedLabel') : t('shops.statusAcceptingOrders')}
            </p>
            {monthlyLimitReached ? (
              <>
                <p id="accepting-orders-help" className="text-[13px] text-muted">
                  {t('shops.statusLimitReachedHelp', { date: formatPeriodReset(orderLimit!.periodKey, i18n.language) })}
                </p>
                {canManageBilling ? (
                  <Link
                    to={`/shops/${shopId}/subscription`}
                    className="mt-1 inline-block rounded-xl bg-gray-900 px-3 py-1.5 text-[13px] font-semibold text-white transition-all duration-150 hover:bg-gray-800"
                  >
                    {t('orderLimit.upgrade')}
                  </Link>
                ) : (
                  <p className="mt-1 text-[13px] font-medium text-ink">{t('orderLimit.askOwner')}</p>
                )}
              </>
            ) : (
              <>
                <p id="accepting-orders-help" className="text-[13px] text-muted">
                  {t('shops.statusAcceptingOrdersHelp')}
                </p>
                {liveState === 'ordersPaused' && shop.ordersPausedUntil && (
                  <p className="text-[13px] text-muted">
                    {t('shops.pausedUntil', {
                      time: formatPauseEnd(shop.ordersPausedUntil, shop.timezone ?? 'Europe/Berlin', i18n.language),
                    })}
                  </p>
                )}
              </>
            )}
          </div>
          <MySwitch
            checked={!monthlyLimitReached && !isOrdersPausedAt(shop, nowMs)}
            onChange={(next) => (next ? save({ ordersPaused: false }) : setModal('pauseOrders'))}
            disabled={monthlyLimitReached || !canToggleOrdersPause(shop, nowMs)}
            isPending={busy}
            labelledBy="accepting-orders-label"
            describedBy="accepting-orders-help"
          />
        </div>
        {liveState === 'ordersPaused' && !monthlyLimitReached && (
          <div className="space-y-2">
            <span className="block text-[13px] font-semibold text-[#4a413b]">{t('shops.statusPauseMessage')}</span>
            <MyInput
              maxLength={ORDERS_PAUSED_MESSAGE_MAX}
              value={message}
              placeholder={t('shops.statusPauseMessagePlaceholder')}
              onChange={(e) => setMessageState(e.target.value)}
            />
            <MyButton
              size="sm"
              disabled={messageState === null}
              isPending={busy}
              onClick={async () => {
                if (await save({ ordersPausedMessage: cleanOrdersPausedMessage(message) }, t('shops.statusSaved'))) {
                  setMessageState(null);
                }
              }}
            >
              {t('shops.statusSaveMessage')}
            </MyButton>
          </div>
        )}
      </div>

      {modal === 'offline' && (
        <TakeShopOfflineModal
          shopId={shopId}
          onClose={() => setModal(null)}
          onSuccess={() => {
            setModal(null);
            onRefetch();
          }}
        />
      )}
      {modal === 'pauseOrders' && (
        <PauseOrdersDialog
          shopId={shopId}
          onClose={() => setModal(null)}
          onPaused={() => {
            setModal(null);
            onRefetch();
          }}
        />
      )}
    </Section>
  );
}

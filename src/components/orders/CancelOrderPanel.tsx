import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { formatCents } from '../../utils/money';
import { useCancelOrderMutation, type IntakeOrder } from '../../services/ordersApi';
import { useToast } from '../../contexts/ToastContext';
import { REJECT_REASONS } from '../../features/orders/intake';
import { refundableCents } from '../../features/orders/refunds';
import { MyButton } from '../ui/MyButton';
import { translateServerError } from '../../features/api/serverErrorMessage';

interface CancelOrderPanelProps {
  shopId: string;
  order: IntakeOrder;
}

const chip = (on: boolean) =>
  `h-10 rounded-full border text-[13px] font-semibold transition-colors ${
    on ? 'border-ink bg-ink text-white' : 'border-[#e3d9ce] bg-white text-[#4a413b] hover:bg-sand'
  }`;

export function CancelOrderPanel({ shopId, order }: CancelOrderPanelProps) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const [cancelOrder, { isLoading }] = useCancelOrderMutation();
  const formatMoney = (cents: number) => formatCents(cents, order.currency, i18n.language);

  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<(typeof REJECT_REASONS)[number] | null>(null);
  const [error, setError] = useState<{ message: string } | null>(null);

  const amount = formatMoney(refundableCents(order));

  const close = () => {
    setOpen(false);
    setReason(null);
    setError(null);
  };

  const submit = async () => {
    if (!reason || isLoading) return;
    setError(null);
    try {
      await cancelOrder({ shopId, orderId: order.id, reason }).unwrap();
      toast.success(t('orders.cancelOrderDone', { amount }));
      close();
    } catch (err) {
      const message = translateServerError(err, t, '', undefined, {
        currency: order.currency,
        language: i18n.language,
      });
      setError({ message });
      toast.error(t('orders.cancelOrderFailedToast', { message }));
    }
  };

  if (!open) {
    return (
      <div className="mt-3" data-testid="cancel-order-panel">
        <MyButton variant="danger" size="sm" onClick={() => setOpen(true)}>
          {t('orders.cancelOrderButton')}
        </MyButton>
      </div>
    );
  }

  return (
    <div className="mt-3 space-y-3 rounded-xl border border-gray-200 bg-white p-4" data-testid="cancel-order-panel">
      <span className="text-[13px] font-semibold text-[#4a413b]">{t('orders.cancelOrderWhy')}</span>
      <div role="group" aria-label={t('orders.cancelOrderWhy')} className="grid grid-cols-2 gap-1.5">
        {REJECT_REASONS.map((r) => (
          <button
            key={r}
            type="button"
            aria-pressed={reason === r}
            className={chip(reason === r)}
            disabled={isLoading}
            onClick={() => {
              setReason(r);
              setError(null);
            }}
          >
            {t(`orders.rejectReason.${r}`)}
          </button>
        ))}
      </div>
      {reason && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-[#b42318]">
          {t('orders.cancelOrderConfirm', { ref: order.orderRef, amount })}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {t('orders.cancelOrderFailedToast', { message: error.message })}
        </p>
      )}
      <div className="flex gap-2">
        {reason ? (
          <>
            <MyButton variant="danger" size="sm" isPending={isLoading} onClick={submit}>
              {t('orders.cancelOrderConfirmButton', { amount })}
            </MyButton>
            <MyButton variant="ghost" size="sm" disabled={isLoading} onClick={() => setReason(null)}>
              {t('orders.cancelOrderBack')}
            </MyButton>
          </>
        ) : (
          <MyButton variant="ghost" size="sm" onClick={close}>
            {t('orders.cancelOrderBack')}
          </MyButton>
        )}
      </div>
    </div>
  );
}

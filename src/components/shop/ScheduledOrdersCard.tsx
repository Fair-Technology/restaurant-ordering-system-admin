import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { GetShopResultDto } from '../../services/api';
import { useUpdateOrderSettingsMutation } from '../../services/ordersApi';
import { slotCapacityFromInput, slotCapacityInputOf } from '../../features/shops/scheduledSettings';
import { Section } from '../layout/Page';
import { MyInput } from '../ui/MyInput';
import { MyButton } from '../ui/MyButton';
import { UnsavedBadge } from '../ui/UnsavedBadge';

interface Props {
  shop: GetShopResultDto;
  onRefetch: () => void;
  onDirtyChange: (dirty: boolean) => void;
}

export function ScheduledOrdersCard({ shop, onRefetch, onDirtyChange }: Props) {
  const { t } = useTranslation();
  const [scheduledState, setScheduledState] = useState<boolean | null>(null);
  const [capacityState, setCapacityState] = useState<string | null>(null);
  const [message, setMessage] = useState<{ kind: 'saved' | 'failed'; text: string } | null>(null);
  const [updateOrderSettings, { isLoading }] = useUpdateOrderSettingsMutation();

  const scheduledOrders = scheduledState ?? shop.orderSettings?.scheduledOrders ?? false;
  const capacityText = capacityState ?? slotCapacityInputOf(shop.orderSettings);

  const isDirty =
    scheduledOrders !== (shop.orderSettings?.scheduledOrders ?? false) ||
    capacityText !== slotCapacityInputOf(shop.orderSettings);
  useEffect(() => {
    onDirtyChange(isDirty);
    return () => onDirtyChange(false);
  }, [isDirty, onDirtyChange]);

  const handleSave = async () => {
    if (!shop.id) return;
    setMessage(null);
    const slotCapacity = slotCapacityFromInput(capacityText);
    if (slotCapacity === 'invalid') {
      setMessage({ kind: 'failed', text: t('shops.scheduledCapacityError') });
      return;
    }
    try {
      await updateOrderSettings({
        shopId: shop.id,
        body: { scheduledOrders, slotCapacity },
      }).unwrap();
      setScheduledState(null);
      setCapacityState(null);
      onRefetch();
      setMessage({ kind: 'saved', text: t('shops.scheduledSaved') });
    } catch {
      setMessage({ kind: 'failed', text: t('shops.scheduledFailed') });
    }
  };

  return (
    <Section title={t('shops.scheduledTitle')} description={t('shops.scheduledHelp', { days: shop.scheduleHorizonDays })} padded>
      <div className="space-y-4">
      <label className="flex items-start gap-3 text-sm text-ink">
        <input
          type="checkbox"
          className="mt-0.5 h-4 w-4 accent-ink"
          checked={scheduledOrders}
          onChange={(e) => setScheduledState(e.target.checked)}
        />
        <span>
          <span className="block font-semibold">{t('shops.scheduledLabel')}</span>
          <span className="block text-[13px] text-muted">{t('shops.scheduledLabelHelp')}</span>
        </span>
      </label>
      {scheduledOrders && (
        <div className="space-y-1">
          <MyInput
            type="number"
            min={1}
            max={50}
            step={1}
            label={t('shops.scheduledCapacityLabel')}
            placeholder={t('shops.scheduledCapacityPlaceholder')}
            value={capacityText}
            onChange={(e) => setCapacityState(e.target.value)}
          />
          <p className="text-xs text-muted">{t('shops.scheduledCapacityHelp')}</p>
        </div>
      )}
      {message && (
        <p className={`text-sm ${message.kind === 'saved' ? 'text-[#1d5a32]' : 'text-[#b42318]'}`}>{message.text}</p>
      )}
      <div className="flex flex-wrap items-center gap-2 border-t border-line-soft pt-4">
        <MyButton onClick={handleSave} isPending={isLoading}>
          {t('shops.scheduledSave')}
        </MyButton>
        <UnsavedBadge show={isDirty} />
      </div>
      </div>
    </Section>
  );
}

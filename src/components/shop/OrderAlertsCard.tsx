import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { GetShopResultDto } from '../../services/api';
import { useUpdateOrderSettingsMutation } from '../../services/ordersApi';
import { Section } from '../layout/Page';
import { MyButton } from '../ui/MyButton';
import { UnsavedBadge } from '../ui/UnsavedBadge';
import { MyInput } from '../ui/MyInput';

interface Props {
  shop: GetShopResultDto;
  onRefetch: () => void;
  onDirtyChange: (dirty: boolean) => void;
}

const DEFAULT_SETTINGS = { autoRejectMinutes: 10, alertEmail: null };

export function OrderAlertsCard({ shop, onRefetch, onDirtyChange }: Props) {
  const { t } = useTranslation();
  const [minutesState, setMinutesState] = useState<string | null>(null);
  const [emailState, setEmailState] = useState<string | null>(null);
  const [message, setMessage] = useState<{ kind: 'saved' | 'failed'; text: string } | null>(null);
  const [updateOrderSettings, { isLoading }] = useUpdateOrderSettingsMutation();

  const loaded = shop.orderSettings ?? DEFAULT_SETTINGS;
  const minutes = minutesState ?? String(loaded.autoRejectMinutes);
  const email = emailState ?? loaded.alertEmail ?? '';

  const isDirty =
    Number(minutes) !== loaded.autoRejectMinutes || email.trim() !== (loaded.alertEmail ?? '');
  useEffect(() => {
    onDirtyChange(isDirty);
    return () => onDirtyChange(false);
  }, [isDirty, onDirtyChange]);

  const handleSave = async () => {
    if (!shop.id) return;
    setMessage(null);
    try {
      await updateOrderSettings({
        shopId: shop.id,
        body: {
          autoRejectMinutes: Number(minutes),
          alertEmail: email.trim() === '' ? null : email.trim(),
        },
      }).unwrap();
      setMinutesState(null);
      setEmailState(null);
      onRefetch();
      setMessage({ kind: 'saved', text: t('shops.orderAlertsSaved') });
    } catch {
      setMessage({ kind: 'failed', text: t('shops.orderAlertsFailed') });
    }
  };

  return (
    <Section title={t('shops.orderAlertsTitle')} description={t('shops.orderAlertsHelp')} padded>
      <div className="space-y-4">
      <MyInput
        type="number"
        min={5}
        max={30}
        step={1}
        label={t('shops.orderAlertsMinutes')}
        value={minutes}
        onChange={(e) => setMinutesState(e.target.value)}
      />
      <MyInput
        type="email"
        label={t('shops.orderAlertsEmail')}
        value={email}
        onChange={(e) => setEmailState(e.target.value)}
      />
      {message && (
        <p className={`text-sm ${message.kind === 'saved' ? 'text-[#1d5a32]' : 'text-[#b42318]'}`}>{message.text}</p>
      )}
      <div className="flex flex-wrap items-center gap-2 border-t border-line-soft pt-4">
        <MyButton onClick={handleSave} isPending={isLoading}>
          {t('shops.orderAlertsSave')}
        </MyButton>
        <UnsavedBadge show={isDirty} />
      </div>
      </div>
    </Section>
  );
}

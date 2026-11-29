import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { GetShopResultDto } from '../../services/api';
import { useUpdateShopMutation } from '../../services/api';
import { Section } from '../layout/Page';
import { MyButton } from '../ui/MyButton';
import { UnsavedBadge } from '../ui/UnsavedBadge';
import { CurrencyInput } from '../ui/CurrencyInput';
import { getCurrencySymbolOrDefault } from '../../utils/currency';

interface Props {
  shop: GetShopResultDto;
  onRefetch: () => void;
  onDirtyChange: (dirty: boolean) => void;
}

export function MinOrderCard({ shop, onRefetch, onDirtyChange }: Props) {
  const { t } = useTranslation();
  const [valueCents, setValueCents] = useState<number | null>(null);
  const [message, setMessage] = useState<{ kind: 'saved' | 'failed'; text: string } | null>(null);
  const [updateShop, { isLoading }] = useUpdateShopMutation();

  const current = valueCents ?? shop.minOrderAmountCents ?? 0;

  const isDirty =
    current !== (shop.minOrderAmountCents ?? 0);
  useEffect(() => {
    onDirtyChange(isDirty);
    return () => onDirtyChange(false);
  }, [isDirty, onDirtyChange]);

  const handleSave = async () => {
    if (!shop.id) return;
    setMessage(null);
    try {
      await updateShop({ shopId: shop.id, body: { minOrderAmountCents: current } }).unwrap();
      onRefetch();
      setMessage({ kind: 'saved', text: t('shops.minOrderSaved') });
    } catch {
      setMessage({ kind: 'failed', text: t('shops.minOrderFailed') });
    }
  };

  return (
    <Section title={t('shops.minOrderTitle')} description={t('shops.minOrderHelp')} padded>
      <div className="space-y-4">
        <CurrencyInput
          label={t('shops.minOrderLabel', { symbol: getCurrencySymbolOrDefault(shop.currency) })}
          valueCents={current}
          onChange={(cents) => setValueCents(Math.max(0, cents))}
          countryCode={shop.countryCode}
          labelClassName="text-[13px] font-semibold text-[#4a413b]"
        />
        {message && (
          <p className={`text-sm ${message.kind === 'saved' ? 'text-[#1d5a32]' : 'text-[#b42318]'}`}>{message.text}</p>
        )}
        <div className="flex flex-wrap items-center gap-2 border-t border-line-soft pt-4">
          <MyButton onClick={handleSave} isPending={isLoading}>
            {t('shops.minOrderSave')}
          </MyButton>
          <UnsavedBadge show={isDirty} />
        </div>
      </div>
    </Section>
  );
}

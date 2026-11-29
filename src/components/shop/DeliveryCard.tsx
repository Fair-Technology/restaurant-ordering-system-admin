import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { GetReferenceListsApiResponse, GetShopResultDto } from '../../services/api';
import { useUpdateOrderSettingsMutation } from '../../services/ordersApi';
import {
  MAX_DELIVERY_FEE_CENTS,
  MAX_DELIVERY_MIN_ORDER_CENTS,
  MAX_ZONES,
  deliveryBody,
  deliveryFeeVat,
  deliveryFormOf,
  invalidFeeRows,
  invalidMinOrderRows,
  postcodeDigitsFor,
  postcodeIssues,
  type DeliveryForm,
} from '../../features/shops/deliverySettings';
import { Section } from '../layout/Page';
import { MyButton } from '../ui/MyButton';
import { UnsavedBadge } from '../ui/UnsavedBadge';
import { CurrencyInput } from '../ui/CurrencyInput';
import { WeeklyHoursEditor } from './WeeklyHoursEditor';
import { formatCents } from '../../utils/money';
import { translateServerError } from '../../features/api/serverErrorMessage';

interface Props {
  shop: GetShopResultDto;
  refs: GetReferenceListsApiResponse | undefined;
  onRefetch: () => void;
  onDirtyChange: (dirty: boolean) => void;
}

export function DeliveryCard({ shop, refs, onRefetch, onDirtyChange }: Props) {
  const { t, i18n } = useTranslation();
  const feeVat = refs ? deliveryFeeVat(refs, i18n.language) : null;
  const [formState, setFormState] = useState<DeliveryForm | null>(null);
  const [message, setMessage] = useState<{ kind: 'saved' | 'failed'; text: string } | null>(null);
  const [tried, setTried] = useState(false);
  const [touchedPostcodes, setTouchedPostcodes] = useState<Set<number>>(new Set());
  const [updateOrderSettings, { isLoading }] = useUpdateOrderSettingsMutation();

  const form = formState ?? deliveryFormOf(shop.orderSettings);

  const isDirty =
    JSON.stringify(form) !== JSON.stringify(deliveryFormOf(shop.orderSettings));
  useEffect(() => {
    onDirtyChange(isDirty);
    return () => onDirtyChange(false);
  }, [isDirty, onDirtyChange]);
  const countryCode = shop.countryCode ?? 'DE';
  const issues = postcodeIssues(form.zones, countryCode);
  const feeBad = new Set(invalidFeeRows(form.zones));
  const minBad = new Set(invalidMinOrderRows(form.zones));
  const noZonesError = form.delivery && form.zones.length === 0;
  const hasErrors = issues.size > 0 || feeBad.size > 0 || minBad.size > 0 || noZonesError;
  const currency = shop.currency ?? 'EUR';
  const postcodeError = (i: number): string | null => {
    const issue = issues.get(i);
    if (!issue || !(tried || touchedPostcodes.has(i))) return null;
    if (issue === 'duplicate') return t('shops.deliveryPostcodeDuplicate');
    const digits = postcodeDigitsFor(countryCode);
    return digits !== null ? t('shops.deliveryPostcodeErrorDigits', { digits }) : t('shops.deliveryPostcodeErrorGeneric');
  };
  const focusFirstError = () => {
    let id = 'delivery-add-zone';
    for (let i = 0; i < form.zones.length; i++) {
      if (issues.has(i)) id = `zone-postcode-${i}`;
      else if (feeBad.has(i)) id = `zone-fee-${i}`;
      else if (minBad.has(i)) id = `zone-min-${i}`;
      else continue;
      break;
    }
    document.getElementById(id)?.focus();
  };
  const change = (patch: Partial<DeliveryForm>) => setFormState({ ...form, ...patch });
  const changeZone = (index: number, patch: Partial<DeliveryForm['zones'][number]>) =>
    change({ zones: form.zones.map((z, i) => (i === index ? { ...z, ...patch } : z)) });

  const handleSave = async () => {
    if (!shop.id) return;
    setTried(true);
    if (hasErrors) {
      focusFirstError();
      return;
    }
    setMessage(null);
    try {
      await updateOrderSettings({ shopId: shop.id, body: deliveryBody(form) }).unwrap();
      setFormState(null);
      onRefetch();
      setMessage({ kind: 'saved', text: t('shops.deliverySaved') });
    } catch (e) {
      setMessage({ kind: 'failed', text: `${t('shops.deliveryFailed')} ${translateServerError(e, t, '')}`.trim() });
    }
  };

  return (
    <Section title={t('shops.deliveryTitle')} description={t('shops.deliveryHelp')} padded>
      <div className="space-y-4">
      <label className="flex items-start gap-3 text-sm text-ink">
        <input
          type="checkbox"
          className="mt-0.5 h-4 w-4 accent-ink"
          checked={form.delivery}
          onChange={(e) => change({ delivery: e.target.checked })}
        />
        <span>
          <span className="block font-semibold">{t('shops.deliveryLabel')}</span>
          <span className="block text-[13px] text-muted">{t('shops.deliveryLabelHelp')}</span>
        </span>
      </label>
      {noZonesError &&
        (tried ? (
          <p role="alert" className="rounded-xl border border-[#b42318] bg-[#fdeceb] px-3 py-2 text-sm text-[#b42318]">{t('shops.deliveryNoZones')}</p>
        ) : (
          <p className="rounded-xl border border-[#f1dfae] bg-[#fff6e0] px-3 py-2 text-sm text-[#8a5a00]">{t('shops.deliveryNoZones')}</p>
        ))}
      {feeVat && (
        <div className="space-y-1">
          <p className="text-sm font-semibold text-ink">
            {t('shops.deliveryFeeVat', { name: feeVat.name, rate: feeVat.rate })}
          </p>
          <p className="text-xs text-muted">{t('shops.deliveryFeeVatHelp')}</p>
        </div>
      )}
      <div className="space-y-2">
        {form.zones.length > 0 && (
          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto] gap-2 text-xs font-semibold text-[#8a7f77]">
            <span>{t('shops.deliveryPostcode')}</span>
            <span>{t('shops.deliveryFee')}</span>
            <span>{t('shops.deliveryMinOrder')}</span>
            <span />
          </div>
        )}
        {form.zones.map((z, i) => {
          const postcodeForLabel = z.postcode.trim() || t('shops.deliveryNewPostcode');
          const pcError = postcodeError(i);
          const feeError = feeBad.has(i);
          const minError = minBad.has(i);
          return (
          <div key={i} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto] items-start gap-2">
            <div>
              <input
                id={`zone-postcode-${i}`}
                type="text"
                aria-label={t('shops.deliveryPostcode')}
                aria-invalid={pcError ? true : undefined}
                aria-describedby={pcError ? `zone-postcode-${i}-error` : undefined}
                className={`h-10 w-full min-w-0 rounded-[10px] border bg-white px-3 text-sm text-ink focus:outline-none focus:ring-1 focus:ring-ink ${
                  pcError ? 'border-[#b42318]' : 'border-[#e3d9ce]'
                }`}
                value={z.postcode}
                onChange={(e) => changeZone(i, { postcode: e.target.value })}
                onBlur={() => setTouchedPostcodes((prev) => new Set(prev).add(i))}
              />
              {pcError && (
                <p id={`zone-postcode-${i}-error`} role="alert" className="mt-1 text-xs text-[#b42318]">{pcError}</p>
              )}
            </div>
            <div>
              <CurrencyInput
                id={`zone-fee-${i}`}
                ariaLabel={t('shops.deliveryFeeForPostcode', { postcode: postcodeForLabel })}
                valueCents={z.feeCents}
                invalid={feeError}
                aria-describedby={feeError ? `zone-fee-${i}-error` : undefined}
                onChange={(feeCents) => changeZone(i, { feeCents: Math.max(0, feeCents) })}
              />
              {feeError && (
                <p id={`zone-fee-${i}-error`} role="alert" className="mt-1 text-xs text-[#b42318]">
                  {t('shops.deliveryFeeTooHigh', { amount: formatCents(MAX_DELIVERY_FEE_CENTS, currency, i18n.language, shop.countryCode) })}
                </p>
              )}
            </div>
            <div>
              <CurrencyInput
                id={`zone-min-${i}`}
                ariaLabel={t('shops.deliveryMinOrderForPostcode', { postcode: postcodeForLabel })}
                valueCents={z.minOrderCents}
                invalid={minError}
                aria-describedby={minError ? `zone-min-${i}-error` : undefined}
                onChange={(minOrderCents) => changeZone(i, { minOrderCents: Math.max(0, minOrderCents) })}
              />
              {minError && (
                <p id={`zone-min-${i}-error`} role="alert" className="mt-1 text-xs text-[#b42318]">
                  {t('shops.deliveryMinOrderTooHigh', { amount: formatCents(MAX_DELIVERY_MIN_ORDER_CENTS, currency, i18n.language, shop.countryCode) })}
                </p>
              )}
            </div>
            <button
              type="button"
              aria-label={t('shops.deliveryRemoveZone')}
              className="flex h-10 w-8 items-center justify-center rounded-full text-base leading-none text-[#8a7f77] transition-colors hover:bg-[#fdeceb] hover:text-[#b42318]"
              onClick={() => {
                change({ zones: form.zones.filter((_, j) => j !== i) });
                setTouchedPostcodes((prev) => new Set([...prev].filter((j) => j !== i).map((j) => (j > i ? j - 1 : j))));
              }}
            >
              ×
            </button>
          </div>
          );
        })}
        {form.zones.length < MAX_ZONES && (
          <button
            id="delivery-add-zone"
            type="button"
            className="text-[13px] font-semibold text-ink underline underline-offset-2"
            onClick={() => change({ zones: [...form.zones, { postcode: '', feeCents: 0, minOrderCents: 0 }] })}
          >
            {t('shops.deliveryAddZone')}
          </button>
        )}
      </div>
      <div className="space-y-2">
        <label className="flex items-center gap-3 text-sm text-ink">
          <input
            type="radio"
            name="deliveryHours"
            className="h-4 w-4 accent-ink"
            checked={!form.ownHours}
            onChange={() => change({ ownHours: false })}
          />
          <span>{t('shops.deliveryHoursSame')}</span>
        </label>
        <label className="flex items-center gap-3 text-sm text-ink">
          <input
            type="radio"
            name="deliveryHours"
            className="h-4 w-4 accent-ink"
            checked={form.ownHours}
            onChange={() => change({ ownHours: true })}
          />
          <span>{t('shops.deliveryHoursOwn')}</span>
        </label>
      </div>
      {form.ownHours && (
        <WeeklyHoursEditor
          week={form.hours}
          onChange={(hours) => change({ hours })}
          emptyLabel={t('shops.deliveryHoursClosed')}
          removeLabel={t('shops.autoAcceptRemove')}
        />
      )}
      {message && (
        <p className={`text-sm ${message.kind === 'saved' ? 'text-[#1d5a32]' : 'text-[#b42318]'}`}>{message.text}</p>
      )}
      <div className="flex flex-wrap items-center gap-2 border-t border-line-soft pt-4">
        <MyButton onClick={handleSave} isPending={isLoading}>
          {t('shops.deliverySave')}
        </MyButton>
        <UnsavedBadge show={isDirty} />
      </div>
      </div>
    </Section>
  );
}

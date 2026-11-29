import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { GetShopResultDto } from '../../services/api';
import { useUpdateLoyaltyMutation, type LoyaltyRuleDto } from '../../services/promotionsApi';
import { useToast } from '../../contexts/ToastContext';
import { MyButton } from '../ui/MyButton';
import { Section } from '../layout/Page';
import { MySwitch } from '../ui/MySwitch';
import { formatCents } from '../../utils/money';
import { loyaltyStatus, parseLoyaltyForm, type LoyaltyFieldErrors } from '../../features/promotions/promotions';
import { MyInput } from '../ui/MyInput';
import { formatShopDate } from '../../utils/locale';
import { translateServerError } from '../../features/api/serverErrorMessage';

interface LoyaltyCardProps {
  shopId: string;
  shop: GetShopResultDto;
  loyalty: LoyaltyRuleDto;
}

const ERROR_CLASS = 'border-[#b42318] focus:border-[#b42318] focus:ring-[#b42318]/30';

export function LoyaltyCard({ shopId, shop, loyalty }: LoyaltyCardProps) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  // Two instances so the switch and Save each track their own in-flight state.
  const [toggleLoyalty, { isLoading: switchPending }] = useUpdateLoyaltyMutation();
  const [updateLoyalty, { isLoading }] = useUpdateLoyaltyMutation();
  const decimalSeparator = i18n.language.startsWith('de') ? ',' : '.';
  const [everyOrders, setEveryOrders] = useState(String(loyalty.everyOrders));
  const [reward, setReward] = useState((loyalty.rewardCents / 100).toFixed(2).replace('.', decimalSeparator));
  const [validDays, setValidDays] = useState(String(loyalty.validDays));
  const [errors, setErrors] = useState<LoyaltyFieldErrors>({});

  // Fields are normally hidden while off; show them if a blocked switch-on has errors to display.
  const hasErrors = Object.values(errors).some(Boolean);
  const clearError = (field: keyof LoyaltyFieldErrors) =>
    setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));

  const toggle = async (next: boolean) => {
    let body: Partial<Omit<LoyaltyRuleDto, 'since'>> = { enabled: false };
    if (next) {
      const parsed = parseLoyaltyForm(everyOrders, reward, validDays);
      if ('errors' in parsed) {
        setErrors(parsed.errors);
        return;
      }
      setErrors({});
      body = { enabled: true, ...parsed };
    }
    try {
      await toggleLoyalty({ shopId, body }).unwrap();
      toast.success(t(next ? 'promotions.loyaltyTurnedOn' : 'promotions.loyaltyTurnedOff'));
    } catch (err) {
      toast.error(translateServerError(err, t, t('promotions.saveFailed')));
    }
  };

  const save = async () => {
    const parsed = parseLoyaltyForm(everyOrders, reward, validDays);
    if ('errors' in parsed) {
      setErrors(parsed.errors);
      return;
    }
    setErrors({});
    try {
      await updateLoyalty({ shopId, body: parsed }).unwrap();
      toast.success(t('promotions.loyaltySaved'));
    } catch (err) {
      toast.error(translateServerError(err, t, t('promotions.saveFailed')));
    }
  };

  const errorFor = (name: keyof LoyaltyFieldErrors, key: string) =>
    errors[name] && (
      <p id={`loyalty-${name}-error`} role="alert" className="text-xs text-[#b42318]">
        {t(key)}
      </p>
    );

  const since = loyalty.since
    ? formatShopDate(loyalty.since, i18n.language, shop.countryCode, undefined, shop.timezone ?? 'Europe/Berlin')
    : null;

  const status = loyaltyStatus(loyalty);
  const currency = shop.currency ?? 'EUR';

  return (
    <Section
      id="loyalty"
      title={t('promotions.loyaltyTitle')}
      hint={
        status.enabled
          ? t('promotions.loyaltyStatusOn', {
              every: status.every,
              amount: formatCents(status.rewardCents, currency, i18n.language),
            })
          : t('promotions.loyaltyStatusOff')
      }
      actions={
        <div className="flex items-center gap-2">
          <span id="loyalty-enabled-label" className="text-sm font-semibold">
            {t('promotions.loyaltyEnabled')}
          </span>
          <MySwitch checked={loyalty.enabled}
            onChange={toggle}
            isPending={switchPending}
            labelledBy="loyalty-enabled-label"
          />
        </div>
      }
      description={t('promotions.loyaltyHelp')}
      padded
    >
      <div className="space-y-4">
        {loyalty.enabled || hasErrors ? (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <MyInput
                  label={t('promotions.everyOrders')}
                  hint={t('promotions.everyOrdersHint')}
                  value={everyOrders}
                  onChange={(e) => {
                    setEveryOrders(e.target.value);
                    clearError('everyOrders');
                  }}
                  aria-invalid={errors.everyOrders ? 'true' : undefined}
                  aria-describedby={errors.everyOrders ? 'loyalty-everyOrders-error' : undefined}
                  className={errors.everyOrders ? ERROR_CLASS : ''}
                />
                {errorFor('everyOrders', 'promotions.everyOrdersInvalid')}
              </div>
              <div className="space-y-1.5">
                <MyInput
                  label={t('promotions.reward')}
                  hint={t('promotions.rewardHint')}
                  value={reward}
                  onChange={(e) => {
                    setReward(e.target.value);
                    clearError('reward');
                  }}
                  aria-invalid={errors.reward ? 'true' : undefined}
                  aria-describedby={errors.reward ? 'loyalty-reward-error' : undefined}
                  className={errors.reward ? ERROR_CLASS : ''}
                />
                {errorFor('reward', 'promotions.rewardInvalid')}
              </div>
              <div className="space-y-1.5">
                <MyInput
                  label={t('promotions.validDays')}
                  hint={t('promotions.validDaysHint')}
                  value={validDays}
                  onChange={(e) => {
                    setValidDays(e.target.value);
                    clearError('validDays');
                  }}
                  aria-invalid={errors.validDays ? 'true' : undefined}
                  aria-describedby={errors.validDays ? 'loyalty-validDays-error' : undefined}
                  className={errors.validDays ? ERROR_CLASS : ''}
                />
                {errorFor('validDays', 'promotions.validDaysInvalid')}
              </div>
            </div>
            {loyalty.enabled && since && <p className="text-xs text-muted">{t('promotions.loyaltySince', { date: since })}</p>}
          </>
        ) : (
          <p className="text-[13px] text-muted">{t('promotions.loyaltyOffNote')}</p>
        )}
        <p className="text-[13px] text-muted">{t('promotions.loyaltyConsentNote')}</p>
        {loyalty.enabled && (
          <MyButton type="button" isPending={isLoading} onClick={save}>
            {t('promotions.loyaltySave')}
          </MyButton>
        )}
      </div>
    </Section>
  );
}

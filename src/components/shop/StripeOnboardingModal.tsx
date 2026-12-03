import { useEffect, useMemo, useRef } from 'react';
import { useModalA11y } from '../../hooks/useModalA11y';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import type { StripeConnectInstance } from '@stripe/connect-js';
import { loadConnectAndInitialize } from '@stripe/connect-js';
import {
  ConnectAccountOnboarding,
  ConnectAccountManagement,
  ConnectComponentsProvider,
} from '@stripe/react-connect-js';
import { stripeLocaleForUiLanguage } from './stripeLocale';
import { getStripePublishableKey } from '../../config/runtimeConfig';
import { useCreateStripeAccountSessionMutation } from '../../services/api';

interface Props {
  shopId: string;
  purpose?: 'onboarding' | 'management';
  onClose: () => void;
}

export function StripeOnboardingModal({ shopId, purpose = 'onboarding', onClose }: Props) {
  const { t, i18n } = useTranslation();
  const [createSession] = useCreateStripeAccountSessionMutation();
  const containerRef = useRef<HTMLDivElement>(null);
  const onKeyDown = useModalA11y({ onClose, containerRef });

  const stripeConnectInstance = useMemo<StripeConnectInstance>(() => {
    return loadConnectAndInitialize({
      publishableKey: getStripePublishableKey(),
      locale: stripeLocaleForUiLanguage(i18n.language),
      fetchClientSecret: async () => {
        const result = await createSession({ shopId, body: { purpose } }).unwrap();
        return result.clientSecret;
      },
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shopId, purpose]);

  // Follow live language switches on the existing instance (re-initialising would restart the embedded flow).
  const appliedLocale = useRef(stripeLocaleForUiLanguage(i18n.language));
  useEffect(() => {
    const locale = stripeLocaleForUiLanguage(i18n.language);
    if (locale === appliedLocale.current) return;
    appliedLocale.current = locale;
    stripeConnectInstance.update({ locale });
  }, [i18n.language, stripeConnectInstance]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div
        role="dialog"
          aria-modal="true"
          aria-labelledby="stripe-onboarding-title"
          tabIndex={-1}
          onKeyDown={onKeyDown}
          ref={containerRef}
          className="relative bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 id="stripe-onboarding-title" className="text-base font-semibold text-gray-900">
            {t('shops.paymentsTitle')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
          >
            <X size={18} />
          </button>
        </div>
        <div className="p-6">
          <ConnectComponentsProvider connectInstance={stripeConnectInstance}>
            {purpose === 'management' ? (
              <ConnectAccountManagement />
            ) : (
              <ConnectAccountOnboarding onExit={onClose} />
            )}
          </ConnectComponentsProvider>
        </div>
      </div>
    </div>
  );
}

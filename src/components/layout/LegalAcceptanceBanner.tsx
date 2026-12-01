import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useGetShopLegalQuery } from '../../services/legalApi';
import { formatShopCalendarDate } from '../../utils/locale';
import type { LegalSectionKey } from '../../features/legal/legalSections';

export type LegalBannerKey = 'dpa' | 'privacyNotice' | 'platformTerms';

export interface LegalBannerItem {
  key: LegalBannerKey;
  name: string;
  appliesFrom: string | null;
  blocking: boolean;
}

const SECTION_OF: Record<LegalBannerKey, LegalSectionKey> = { dpa: 'dpa', privacyNotice: 'privacy', platformTerms: 'platformTerms' };

interface LegalAcceptanceBannerProps {
  shopId: string;
  canManage: boolean;
  countryCode: string;
}

/** Tells the shop owner (only) that a legal document needs accepting, and from when it blocks switch-on. */
export function LegalAcceptanceBanner({ shopId, canManage, countryCode }: LegalAcceptanceBannerProps) {
  const { t } = useTranslation();
  const { data: legal } = useGetShopLegalQuery({ shopId }, { skip: !canManage });
  if (!legal || !legal.callerIsOwner) return null;

  const items: LegalBannerItem[] = [];
  const add = (key: LegalBannerKey, name: string, x: { needsAcceptance: boolean; appliesFrom: string | null; blocking: boolean }) => {
    if (x.needsAcceptance) items.push({ key, name, appliesFrom: x.appliesFrom, blocking: x.blocking });
  };
  add('dpa', t('legal.dpaTitle'), legal.dpa);
  add('privacyNotice', t('legal.privacyTitle'), legal.privacyNotice);
  if (legal.platformTerms.currentVersion !== null) add('platformTerms', t('legal.platformTermsTitle'), legal.platformTerms);
  if (items.length === 0) return null;

  return <LegalAcceptanceBannerView shopId={shopId} countryCode={countryCode} items={items} />;
}

export function LegalAcceptanceBannerView({ shopId, countryCode, items }: { shopId: string; countryCode: string; items: LegalBannerItem[] }) {
  const { t, i18n } = useTranslation();
  if (items.length === 0) return null;
  const tone = items.some((i) => i.blocking) ? 'bg-red-50 border-red-200 text-red-800' : 'bg-amber-50 border-amber-200 text-amber-900';
  return (
    <div role="status" className={`mb-4 px-4 py-3 rounded-xl border text-sm flex flex-wrap items-center justify-between gap-x-4 gap-y-2 ${tone}`}>
      <div className="min-w-0 flex-1 basis-60">
        <p className="font-semibold">{t('legalBanner.title')}</p>
        {items.map((item) => (
          <p key={item.key}>
            {item.blocking || !item.appliesFrom
              ? t('legalBanner.itemBlocking', { name: item.name })
              : t('legalBanner.itemGrace', {
                  name: item.name,
                  date: formatShopCalendarDate(item.appliesFrom, i18n.language, countryCode),
                })}
          </p>
        ))}
      </div>
      <Link
        to={`/shops/${shopId}/legal?section=${SECTION_OF[items[0].key]}`}
        className="shrink-0 px-4 py-2 rounded-xl text-sm font-semibold bg-gray-900 hover:bg-gray-800 text-white transition-all duration-150"
      >
        {t('legalBanner.reviewButton')}
      </Link>
    </div>
  );
}

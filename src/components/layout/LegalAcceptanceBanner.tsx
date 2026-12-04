import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { formatShopCalendarDate } from '../../utils/locale';
import type { GetShopResultDto, ShopLegalWarningDto } from '../../services/api';
import type { LegalSectionKey } from '../../features/legal/legalSections';

type LegalDocument = ShopLegalWarningDto['items'][number]['document'];

const SECTION_OF: Record<LegalDocument, LegalSectionKey> = { dpa: 'dpa', privacy_notice: 'privacy', platform_terms: 'platformTerms' };

const DOCUMENT_TITLE_KEY: Record<LegalDocument, string> = {
  dpa: 'legal.dpaTitle',
  privacy_notice: 'legal.privacyTitle',
  platform_terms: 'legal.platformTermsTitle',
};

/**
 * Tells every shop user that a legal document needs accepting: before the deadline the shop will be taken
 * offline; after it, the shop is offline. Only the owner gets the accept link. A superadmin takedown wins
 * and is shown elsewhere.
 */
export function LegalAcceptanceBanner({ shop }: { shop: GetShopResultDto }) {
  const { t, i18n } = useTranslation();
  const warning = shop.legalWarning;
  if (shop.offlineBySuperadmin || !warning || warning.items.length === 0) return null;

  const offline = warning.offlineReason === 'legal_overdue';
  const running = !offline && shop.isPaused === false;
  const titleKey = offline ? 'legalBanner.offlineTitle' : running ? 'legalBanner.graceTitle' : 'legalBanner.needsAcceptanceTitle';
  const isOwner = shop.callerRole === 'owner';
  const tone = offline ? 'bg-red-50 border-red-200 text-red-800' : 'bg-amber-50 border-amber-200 text-amber-900';
  const date = (iso: string) => formatShopCalendarDate(iso, i18n.language, shop.countryCode ?? '');

  return (
    <div role="status" className={`mb-4 px-4 py-3 rounded-xl border text-sm flex flex-wrap items-center justify-between gap-x-4 gap-y-2 ${tone}`}>
      <div className="min-w-0 flex-1 basis-60">
        <p className="font-semibold">{t(titleKey)}</p>
        {warning.items.map((item) => (
          <p key={item.document}>
            {offline
              ? item.appliesFrom
                ? t('legalBanner.offlineItem', { name: t(DOCUMENT_TITLE_KEY[item.document]), date: date(item.appliesFrom) })
                : t('legalBanner.offlineItemNoDate', { name: t(DOCUMENT_TITLE_KEY[item.document]) })
              : item.appliesFrom
                ? t('legalBanner.graceItem', { name: t(DOCUMENT_TITLE_KEY[item.document]), date: date(item.appliesFrom) })
                : t('legalBanner.graceItemNoDate', { name: t(DOCUMENT_TITLE_KEY[item.document]) })}
          </p>
        ))}
        {isOwner && offline && <p>{t('legalBanner.offlineOwnerHint')}</p>}
        {!isOwner && <p>{t(offline ? 'legalBanner.staffOfflineNotice' : 'legalBanner.staffGraceNotice')}</p>}
      </div>
      {isOwner && (
        <Link
          to={`/shops/${shop.id}/legal?section=${SECTION_OF[warning.items[0].document]}`}
          className="shrink-0 px-4 py-2 rounded-xl text-sm font-semibold bg-gray-900 hover:bg-gray-800 text-white transition-all duration-150"
        >
          {t('legalBanner.reviewButton')}
        </Link>
      )}
    </div>
  );
}

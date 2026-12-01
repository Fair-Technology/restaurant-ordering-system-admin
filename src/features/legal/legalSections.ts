import type { TFunction } from 'i18next';
import type { SectionNavItem } from '../../components/shop/SettingsSectionNav';
import type { LegalLanguage, ShopLegalSettingsDto } from '../../services/legalApi';
import { formatShopDate } from '../../utils/locale';

/** The status-line helpers only need the version/acceptance facts, not the grace-period fields. */
type LegalItemState<T> = Omit<T, 'needsAcceptance' | 'appliesFrom' | 'blocking'>;

export const LEGAL_SECTION_KEYS = ['dpa', 'platformTerms', 'impressum', 'terms', 'withdrawal', 'privacy', 'invoiceExtras', 'data'] as const;
export type LegalSectionKey = (typeof LEGAL_SECTION_KEYS)[number];
export type LegalSectionItem = SectionNavItem<LegalSectionKey>;

/** The section named in `?section=`; anything missing or unknown falls back to the first. */
export function parseLegalSection(raw: string | null): LegalSectionKey {
  return (LEGAL_SECTION_KEYS as readonly string[]).includes(raw ?? '') ? (raw as LegalSectionKey) : 'dpa';
}

/** The DPA state as a sentence (`long`, shown in the card) or a short nav line. One source of truth. */
export function dpaStatusLine(
  dpa: LegalItemState<ShopLegalSettingsDto['dpa']>,
  t: TFunction,
  lang: string,
  countryCode: string,
  form: 'long' | 'short' = 'long',
): string {
  const { accepted, currentVersion } = dpa;
  const p = form === 'short' ? 'legal.status.' : 'legal.';
  if (!accepted) return t(form === 'short' ? `${p}dpaNotAccepted` : 'legal.dpaNotAccepted');
  if (accepted.version === currentVersion) {
    return t(form === 'short' ? `${p}dpaAccepted` : 'legal.dpaAcceptedOn', {
      version: accepted.version,
      date: formatShopDate(accepted.acceptedAt, lang, countryCode),
    });
  }
  return t(form === 'short' ? `${p}dpaNewVersion` : 'legal.dpaNewVersion', { version: currentVersion });
}

/** The platform-terms state as a sentence (`long`) or a short nav line. Nothing published → "nothing published". */
export function platformTermsStatusLine(
  pt: LegalItemState<ShopLegalSettingsDto['platformTerms']>,
  t: TFunction,
  lang: string,
  countryCode: string,
  form: 'long' | 'short' = 'long',
): string {
  const { accepted, currentVersion, currentVersionLabel } = pt;
  const versionText = currentVersionLabel ?? currentVersion;
  const short = form === 'short';
  if (currentVersion === null) return t(short ? 'legal.status.platformTermsNone' : 'legal.platformTermsNone');
  if (!accepted) return t(short ? 'legal.status.platformTermsNotAccepted' : 'legal.platformTermsNotAccepted');
  if (accepted.version === currentVersion) {
    return t(short ? 'legal.status.platformTermsAccepted' : 'legal.platformTermsAcceptedOn', {
      version: versionText,
      date: formatShopDate(accepted.acceptedAt, lang, countryCode),
    });
  }
  return t(short ? 'legal.status.platformTermsNewVersion' : 'legal.platformTermsNewVersion', { version: versionText });
}

/** The privacy-notice agreement state as a sentence (`long`) or a short nav line. */
export function privacyNoticeStatusLine(
  pn: LegalItemState<ShopLegalSettingsDto['privacyNotice']>,
  t: TFunction,
  lang: string,
  countryCode: string,
  form: 'long' | 'short' = 'long',
): string {
  const { accepted, currentVersion } = pn;
  const short = form === 'short';
  if (!accepted) return t(short ? 'legal.status.privacyNotAccepted' : 'legal.privacyNotAccepted');
  if (accepted.version === currentVersion) {
    return t(short ? 'legal.status.privacyAccepted' : 'legal.privacyAcceptedOn', {
      version: accepted.version,
      date: formatShopDate(accepted.acceptedAt, lang, countryCode),
    });
  }
  return t(short ? 'legal.status.privacyNewVersion' : 'legal.privacyNewVersion', { version: currentVersion });
}

export function buildLegalSections(opts: {
  legal: ShopLegalSettingsDto;
  t: TFunction;
  lang: LegalLanguage;
  countryCode: string;
  platformName?: string;
}): LegalSectionItem[] {
  const { legal, t, lang, countryCode } = opts;
  const platformName = opts.platformName?.trim() || t('legal.platformFallbackName');
  const platformGroup = t('legal.groups.platform', { platformName });
  const customerGroup = t('legal.groups.customerFacing');
  const otherGroup = t('legal.groups.other');
  const c = legal.completeness;
  const done = t('legal.complete');
  const items: LegalSectionItem[] = [
    {
      key: 'dpa',
      title: t('legal.sections.dpa'),
      status: dpaStatusLine(legal.dpa, t, lang, countryCode, 'short'),
      needsAction: legal.dpa.accepted?.version !== legal.dpa.currentVersion,
    },
    {
      key: 'platformTerms',
      title: t('legal.sections.platformTerms'),
      status: platformTermsStatusLine(legal.platformTerms, t, lang, countryCode, 'short'),
      needsAction: legal.platformTerms.currentVersion !== null && legal.platformTerms.accepted?.version !== legal.platformTerms.currentVersion,
    },
    {
      key: 'impressum',
      title: t('legal.sections.impressum'),
      status: c.impressum ? done : t('legal.status.impressumMissing', { count: legal.missingImpressumFields.length }),
      needsAction: !c.impressum,
    },
    { key: 'terms', title: t('legal.sections.terms'), status: c.terms ? done : t('legal.status.missing'), needsAction: !c.terms },
    { key: 'withdrawal', title: t('legal.sections.withdrawal'), status: c.withdrawal ? done : t('legal.status.missing'), needsAction: !c.withdrawal },
    {
      key: 'privacy',
      title: t('legal.sections.privacy'),
      status:
        !c.impressum || !legal.platformIdentityComplete
          ? t('legal.status.privacyNeedsAttention')
          : privacyNoticeStatusLine(legal.privacyNotice, t, lang, countryCode, 'short'),
      needsAction: !c.impressum || !legal.platformIdentityComplete || legal.privacyNotice.accepted?.version !== legal.privacyNotice.currentVersion,
    },
    {
      key: 'invoiceExtras',
      title: t('legal.sections.invoiceExtras'),
      status: legal.invoiceLegalExtras?.iban?.trim() ? t('legal.status.invoiceIbanSet') : t('legal.status.invoiceOptionalNotSet'),
    },
    { key: 'data', title: t('legal.sections.data'), danger: true },
  ];
  const groupOf: Record<LegalSectionKey, string> = {
    dpa: platformGroup, platformTerms: platformGroup,
    impressum: customerGroup, terms: customerGroup, withdrawal: customerGroup, privacy: customerGroup,
    invoiceExtras: otherGroup, data: otherGroup,
  };
  return items.map((it) => ({ ...it, group: groupOf[it.key] }));
}

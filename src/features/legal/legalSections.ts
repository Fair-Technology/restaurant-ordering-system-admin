import type { TFunction } from 'i18next';
import type { SectionNavItem } from '../../components/shop/SettingsSectionNav';
import type { LegalLanguage, ShopLegalSettingsDto } from '../../services/legalApi';
import { formatShopDate } from '../../utils/locale';

export const LEGAL_SECTION_KEYS = ['dpa', 'platformTerms', 'impressum', 'terms', 'withdrawal', 'privacy', 'invoiceExtras', 'data'] as const;
export type LegalSectionKey = (typeof LEGAL_SECTION_KEYS)[number];
export type LegalSectionItem = SectionNavItem<LegalSectionKey>;

const REQUIRED_KEYS = ['dpa', 'platformTerms', 'impressum', 'terms', 'withdrawal', 'privacy'] as const;

/** The section named in `?section=`; anything missing or unknown falls back to the first. */
export function parseLegalSection(raw: string | null): LegalSectionKey {
  return (LEGAL_SECTION_KEYS as readonly string[]).includes(raw ?? '') ? (raw as LegalSectionKey) : 'dpa';
}

/** The DPA state as a sentence (`long`, shown in the card) or a short nav line. One source of truth. */
export function dpaStatusLine(
  dpa: ShopLegalSettingsDto['dpa'],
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
  pt: ShopLegalSettingsDto['platformTerms'],
  t: TFunction,
  lang: string,
  countryCode: string,
  form: 'long' | 'short' = 'long',
): string {
  const { accepted, currentVersion } = pt;
  const short = form === 'short';
  if (currentVersion === null) return t(short ? 'legal.status.platformTermsNone' : 'legal.platformTermsNone');
  if (!accepted) return t(short ? 'legal.status.platformTermsNotAccepted' : 'legal.platformTermsNotAccepted');
  if (accepted.version === currentVersion) {
    return t(short ? 'legal.status.platformTermsAccepted' : 'legal.platformTermsAcceptedOn', {
      version: accepted.version,
      date: formatShopDate(accepted.acceptedAt, lang, countryCode),
    });
  }
  return t(short ? 'legal.status.platformTermsNewVersion' : 'legal.platformTermsNewVersion', { version: currentVersion });
}

/** The privacy-notice agreement state as a sentence (`long`) or a short nav line. */
export function privacyNoticeStatusLine(
  pn: ShopLegalSettingsDto['privacyNotice'],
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
    { key: 'dpa', title: t('legal.sections.dpa'), status: dpaStatusLine(legal.dpa, t, lang, countryCode, 'short') },
    {
      key: 'platformTerms',
      title: t('legal.sections.platformTerms'),
      status: platformTermsStatusLine(legal.platformTerms, t, lang, countryCode, 'short'),
    },
    {
      key: 'impressum',
      title: t('legal.sections.impressum'),
      status: c.impressum ? done : t('legal.status.impressumMissing', { count: legal.missingImpressumFields.length }),
    },
    { key: 'terms', title: t('legal.sections.terms'), status: c.terms ? done : t('legal.status.missing') },
    { key: 'withdrawal', title: t('legal.sections.withdrawal'), status: c.withdrawal ? done : t('legal.status.missing') },
    {
      key: 'privacy',
      title: t('legal.sections.privacy'),
      status:
        !c.impressum || !legal.platformIdentityComplete
          ? t('legal.status.privacyNeedsAttention')
          : privacyNoticeStatusLine(legal.privacyNotice, t, lang, countryCode, 'short'),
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

export interface LegalGoLiveMissingItem { key: LegalSectionKey; label: string }
export interface LegalGoLiveSummaryData { completeCount: number; total: number; missing: LegalGoLiveMissingItem[] }

export function buildLegalGoLiveSummary(
  sections: LegalSectionItem[],
  legal: ShopLegalSettingsDto,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- kept for the specified signature
  _t: TFunction,
): LegalGoLiveSummaryData {
  const c = legal.completeness;
  const complete: Record<(typeof REQUIRED_KEYS)[number], boolean> = {
    dpa: c.dpa, platformTerms: c.platformTermsAccepted, impressum: c.impressum, terms: c.terms, withdrawal: c.withdrawal, privacy: c.privacyNotice,
  };
  const missing: LegalGoLiveMissingItem[] = [];
  // Nothing published → the platform terms are not an item at all (keeps "N of 5" for restaurants).
  const required = REQUIRED_KEYS.filter((k) => k !== 'platformTerms' || legal.platformTerms.currentVersion !== null);
  for (const key of required) {
    if (complete[key]) continue;
    const s = sections.find((x) => x.key === key);
    if (s) missing.push({ key, label: s.status ? `${s.title}: ${s.status}` : s.title });
  }
  return { completeCount: required.length - missing.length, total: required.length, missing };
}

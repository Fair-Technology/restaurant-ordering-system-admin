import { resolveAccountLanguage, type AccountLanguage } from '../features/i18n/accountLanguage';

const LANGUAGE_DEFAULT_COUNTRY: Record<AccountLanguage, string> = { de: 'DE', en: 'GB' };
const INTL_LOCALE: Record<AccountLanguage, string> = { de: 'de-DE', en: 'en-GB' };

function baseLanguage(language: string): AccountLanguage {
  return resolveAccountLanguage(language);
}

/** "19 % MwSt." (de) / "19% VAT" (en) for a basis-points rate, using the shop's locale for
 *  the number itself. Centralizes what taxClassOptionLabel and deliveryFeeVat both need. */
export function formatVatLine(bp: number, language: string): string {
  const lang = resolveAccountLanguage(language);
  const percent = new Intl.NumberFormat(INTL_LOCALE[lang], { maximumFractionDigits: 2 }).format(bp / 100);
  return lang === 'de' ? `${percent} % MwSt.` : `${percent}% VAT`;
}

/**
 * BCP-47 locale tag built from the UI language and the SHOP's country code
 * (never the browser locale, never the signed-in user's locale). Falls back
 * to a per-language default when the shop has no country code yet.
 */
export function shopLocale(language: string, countryCode?: string | null): string {
  const lang = baseLanguage(language);
  const country = countryCode?.trim().toUpperCase();
  return country ? `${lang}-${country}` : `${lang}-${LANGUAGE_DEFAULT_COUNTRY[lang]}`;
}

export function formatShopDate(
  value: string | number | Date,
  language: string,
  countryCode?: string | null,
  options?: Intl.DateTimeFormatOptions,
  timeZone?: string,
): string {
  const locale = shopLocale(language, countryCode);
  return new Intl.DateTimeFormat(locale, { ...options, ...(timeZone ? { timeZone } : {}) }).format(new Date(value));
}

/**
 * Formats a shop-local calendar date ('YYYY-MM-DD', no time component) the same
 * way formatShopDate formats a timestamp, but WITHOUT letting time-zone conversion
 * shift the day — the UTC calendar fields are taken as the literal date, then
 * displayed via Intl in the UTC "timezone" so no shift can occur.
 */
export function formatShopCalendarDate(
  value: string,
  language: string,
  countryCode?: string | null,
): string {
  const [y, m, d] = value.split('-').map(Number);
  const utcDate = new Date(Date.UTC(y, m - 1, d));
  return formatShopDate(utcDate, language, countryCode, undefined, 'UTC');
}

/** Date + time, e.g. "19. Nov. 2026, 17:01" (de) / "19 Nov 2026, 17:01" (en-GB). */
export function formatShopDateTime(
  value: string | number | Date,
  language: string,
  countryCode?: string | null,
  timeZone?: string,
): string {
  return formatShopDate(
    value,
    language,
    countryCode,
    { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' },
    timeZone,
  );
}

export function formatShopNumber(
  value: number,
  language: string,
  countryCode?: string | null,
  options?: Intl.NumberFormatOptions,
): string {
  return new Intl.NumberFormat(shopLocale(language, countryCode), options).format(value);
}

export function formatShopCents(
  cents: number,
  currency: string,
  language: string,
  countryCode?: string | null,
  options?: Intl.NumberFormatOptions,
): string {
  return formatShopNumber(cents / 100, language, countryCode, { style: 'currency', currency, ...options });
}

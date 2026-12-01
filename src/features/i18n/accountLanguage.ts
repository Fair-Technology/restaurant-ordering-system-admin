export type AccountLanguage = 'en' | 'de';

export const SUPPORTED_ACCOUNT_LANGUAGES: readonly AccountLanguage[] = ['de', 'en'];
export const FALLBACK_ACCOUNT_LANGUAGE: AccountLanguage = 'en';

/** Narrows any BCP-47-ish tag ('de-DE', 'en-US', 'fr', undefined...) to a supported
 *  account language, falling back to FALLBACK_ACCOUNT_LANGUAGE. The one place every
 *  other file should go through instead of repeating `.startsWith('de')`. */
export function resolveAccountLanguage(language: string | undefined | null): AccountLanguage {
  const code = (language ?? '').toLowerCase().split('-')[0];
  return (SUPPORTED_ACCOUNT_LANGUAGES as readonly string[]).includes(code)
    ? (code as AccountLanguage)
    : FALLBACK_ACCOUNT_LANGUAGE;
}

/** The browser's language narrowed to a supported account language, or null if the browser's
 * language isn't one we support. Reads `navigator.language` directly (never i18n's own resolved
 * language, which may already be a *previous* person's cached choice on a shared device). */
export function supportedBrowserLanguage(nav: Pick<Navigator, 'language'> = navigator): AccountLanguage | null {
  const code = nav.language?.split('-')[0];
  return code && (SUPPORTED_ACCOUNT_LANGUAGES as readonly string[]).includes(code) ? (code as AccountLanguage) : null;
}

/** What to do with the UI language right after a sign-in, given the account's stored language
 * (undefined/null = nothing saved yet) and the restaurant's language to fall back to when the
 * browser's language isn't supported (spec §11). First sign-in: the browser's language if
 * supported, else the restaurant's; either way, report that it must be persisted so it sticks
 * for next time. When there is no restaurant yet and the browser language is unsupported, show
 * English for this session without persisting it, so the account stays unset until a real
 * restaurant language is available. */
export function resolveLoginLanguage(
  stored: AccountLanguage | null | undefined,
  restaurantLanguage: AccountLanguage | null | undefined,
  nav?: Pick<Navigator, 'language'>,
): { language: AccountLanguage; persist: boolean } {
  if (stored) return { language: stored, persist: false };
  const browser = supportedBrowserLanguage(nav);
  if (browser) return { language: browser, persist: true };
  if (restaurantLanguage) return { language: restaurantLanguage, persist: true };
  return { language: FALLBACK_ACCOUNT_LANGUAGE, persist: false };
}

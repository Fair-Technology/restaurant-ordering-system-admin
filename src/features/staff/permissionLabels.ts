import type { ShopPermission } from '../../services/api';
import { resolveAccountLanguage } from '../i18n/accountLanguage';

/** Plain-language label per permission key, worded like rs-superadmin's PERMISSION_ROWS so both
 *  apps describe permissions the same way. Lower-case start: these are joined into a sentence.
 *  Which keys apply to which role is NOT decided here - that comes live from the server. */
export const PERMISSION_LABELS: Record<ShopPermission, { en: string; de: string }> = {
  view_orders: {
    en: 'handle orders (accept, decline, mark ready and hand over), switch busy mode',
    de: 'Bestellungen bearbeiten (annehmen, ablehnen, als fertig markieren und übergeben), Ausgelastet-Modus umschalten',
  },
  refund_orders: { en: 'refund orders', de: 'Bestellungen erstatten' },
  view_reports: { en: 'view reports and takings', de: 'Berichte und Einnahmen ansehen' },
  manage_menu: { en: 'edit menu and prices', de: 'Speisekarte und Preise bearbeiten' },
  manage_stock: { en: 'switch dishes on and off (sold out)', de: 'Gerichte an- und ausschalten (ausverkauft)' },
  manage_shop: { en: 'change restaurant settings', de: 'Restaurant-Einstellungen ändern' },
  manage_staff: { en: 'manage staff logins', de: 'Mitarbeiter-Zugänge verwalten' },
  manage_billing: { en: 'manage billing and payments', de: 'Abrechnung und Zahlungen verwalten' },
  view_audit: { en: 'view the activity log', de: 'Aktivitätsprotokoll ansehen' },
};

export function permissionLabel(key: ShopPermission, language: string): string {
  const entry = PERMISSION_LABELS[key];
  if (!entry) return key;
  return entry[resolveAccountLanguage(language)];
}

/** Comma-joined labels, or '' for an empty list. */
export function describePermissions(keys: readonly ShopPermission[], language: string): string {
  return keys.map((k) => permissionLabel(k, language)).join(', ');
}

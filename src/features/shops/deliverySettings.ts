import type { GetReferenceListsApiResponse, GetShopResultDto } from '../../services/api';
import type { DeliveryZoneDto, UpdateOrderSettingsBody, WeeklyHoursDto } from '../../services/ordersApi';
import { DELIVERY_TAX_CLASS_ID, formatRate, labelFor } from '../menu/foodInfo';
import { weekOf } from './kitchenSettings';

export interface DeliveryForm {
  delivery: boolean;
  ownHours: boolean;
  hours: WeeklyHoursDto;
  zones: DeliveryZoneDto[];
}

export const MAX_ZONES = 200;

export function normalisePostcode(raw: string): string {
  return raw.replace(/\s+/g, '').toUpperCase();
}

export function deliveryFormOf(s: Partial<GetShopResultDto['orderSettings']> | undefined): DeliveryForm {
  return {
    delivery: s?.delivery ?? false,
    ownHours: !!s?.deliveryHours,
    hours: weekOf(s?.deliveryHours),
    zones: (s?.deliveryZones ?? []).map((z) => ({ ...z })),
  };
}

export function deliveryBody(f: DeliveryForm): UpdateOrderSettingsBody {
  return {
    delivery: f.delivery,
    deliveryHours: f.ownHours ? f.hours : null,
    deliveryZones: f.zones.map((z) => ({
      postcode: normalisePostcode(z.postcode),
      feeCents: z.feeCents,
      minOrderCents: z.minOrderCents,
    })),
    // The fee's tax class is country-wide (set by superadmin); owners never send one.
  };
}

// Mirror rs-backend/src/domain/order/delivery.ts (not imported across repos).
export const MAX_DELIVERY_FEE_CENTS = 10_000;
export const MAX_DELIVERY_MIN_ORDER_CENTS = 100_000;

// Mirrors POSTCODE_FORMATS in rs-storefront/src/utils/delivery.ts.
const POSTCODE_DIGITS: Record<string, number> = { DE: 5 };

/** The fixed digit count of the country's postcodes, or null when none is defined. */
export function postcodeDigitsFor(countryCode: string): number | null {
  return POSTCODE_DIGITS[countryCode.toUpperCase()] ?? null;
}

export type PostcodeIssue = 'format' | 'duplicate';

/** Per row index: why its postcode is wrong (malformed for the country, else repeating an earlier valid row). */
export function postcodeIssues(zones: readonly DeliveryZoneDto[], countryCode: string): Map<number, PostcodeIssue> {
  const seen = new Set<string>();
  const out = new Map<number, PostcodeIssue>();
  zones.forEach((z, i) => {
    const p = normalisePostcode(z.postcode);
    const digits = postcodeDigitsFor(countryCode);
    const ok = digits !== null ? new RegExp(`^\\d{${digits}}$`).test(p) : /^[A-Z0-9-]{3,10}$/.test(p);
    if (!ok) out.set(i, 'format');
    else if (seen.has(p)) out.set(i, 'duplicate');
    else seen.add(p);
  });
  return out;
}

/** Row indexes whose postcode is malformed for the country or repeats an earlier row. */
export function invalidZoneRows(zones: readonly DeliveryZoneDto[], countryCode: string): number[] {
  return [...postcodeIssues(zones, countryCode).keys()];
}

export function invalidFeeRows(zones: readonly DeliveryZoneDto[]): number[] {
  return zones.flatMap((z, i) => (z.feeCents > MAX_DELIVERY_FEE_CENTS ? [i] : []));
}

export function invalidMinOrderRows(zones: readonly DeliveryZoneDto[]): number[] {
  return zones.flatMap((z, i) => (z.minOrderCents > MAX_DELIVERY_MIN_ORDER_CENTS ? [i] : []));
}

/** The tax class delivery fees are charged at: the active Delivery class, else the country default class. */
export function defaultDeliveryFeeTaxClassId(
  refs: Pick<GetReferenceListsApiResponse, 'taxClasses' | 'defaultTaxClassId'>,
): string | null {
  return refs.taxClasses.some((c) => c.id === DELIVERY_TAX_CLASS_ID && c.isActive)
    ? DELIVERY_TAX_CLASS_ID
    : refs.defaultTaxClassId;
}

/** Class name and delivery rate ("19% VAT" / "19 % MwSt.") for the read-only delivery fee line; null when the lists name no fee class. */
export function deliveryFeeVat(
  refs: Pick<GetReferenceListsApiResponse, 'taxClasses' | 'defaultTaxClassId' | 'currentTaxRates'>,
  language: string,
): { name: string; rate: string } | null {
  const id = defaultDeliveryFeeTaxClassId(refs);
  const cls = refs.taxClasses.find((c) => c.id === id);
  if (!cls) return null;
  const bp = refs.currentTaxRates.find((r) => r.taxClassId === cls.id)?.rates.delivery ?? null;
  if (bp === null) return { name: labelFor(cls.labels, language), rate: formatRate(null) };
  const de = language.startsWith('de');
  const percent = new Intl.NumberFormat(de ? 'de-DE' : 'en-GB', { maximumFractionDigits: 2 }).format(bp / 100);
  return { name: labelFor(cls.labels, language), rate: de ? `${percent} % MwSt.` : `${percent}% VAT` };
}

import type { FulfilmentMode, LocalizedLabel, GetReferenceListsApiResponse, SpiceLevel } from '../../services/api';

export interface FoodInfo {
  allergenIds: string[] | null;
  additiveIds: string[] | null;
  dietaryTagIds: string[];
  spiceLevel: SpiceLevel | null;
  prepMinutes: number | null;
  taxClassId: string | null;
  unavailableModes: FulfilmentMode[];
  ageRestricted: boolean;
}

export const EMPTY_FOOD_INFO: FoodInfo = {
  allergenIds: null,
  additiveIds: null,
  dietaryTagIds: [],
  spiceLevel: null,
  prepMinutes: null,
  taxClassId: null,
  unavailableModes: [],
  ageRestricted: false,
};

export function foodInfoFromProduct(p: {
  allergenIds?: string[] | null;
  additiveIds?: string[] | null;
  dietaryTagIds?: string[];
  spiceLevel?: SpiceLevel | null;
  prepMinutes?: number | null;
  taxClassId?: string | null;
  unavailableModes?: FulfilmentMode[];
  ageRestricted?: boolean;
}): FoodInfo {
  return {
    allergenIds: Array.isArray(p.allergenIds) ? p.allergenIds : null,
    additiveIds: Array.isArray(p.additiveIds) ? p.additiveIds : null,
    dietaryTagIds: p.dietaryTagIds ?? [],
    spiceLevel: p.spiceLevel ?? null,
    prepMinutes: p.prepMinutes ?? null,
    taxClassId: p.taxClassId ?? null,
    unavailableModes: p.unavailableModes ?? [],
    ageRestricted: p.ageRestricted ?? false,
  };
}

export const MODE_ORDER: readonly FulfilmentMode[] = ['collection', 'delivery', 'dine_in'];

/** Toggles a way of ordering in the list of modes a dish is hidden for, keeping the fixed order. */
export function toggleMode(list: readonly FulfilmentMode[], mode: FulfilmentMode): FulfilmentMode[] {
  const next = list.includes(mode) ? list.filter((m) => m !== mode) : [...list, mode];
  return MODE_ORDER.filter((m) => next.includes(m));
}

/** The ways of ordering a dish is hidden for, in the fixed display order. */
export function unavailableModesInOrder(modes: readonly FulfilmentMode[]): FulfilmentMode[] {
  return MODE_ORDER.filter((m) => modes.includes(m));
}

/** Every day of the week (0 = Sunday), the starting point for a new availability schedule. */
export const ALL_WEEKDAYS: readonly number[] = [0, 1, 2, 3, 4, 5, 6];

/** Days to start the schedule dialog with: the saved ones, or every day when none are saved, so the buttons match what Save checks. */
export function initialScheduleDays(saved: readonly number[] | undefined | null): number[] {
  return saved && saved.length > 0 ? [...saved] : [...ALL_WEEKDAYS];
}

/** Toggles `id` in `list`. Removing the last remaining id returns to undeclared (`null`), not `[]`. */
export function toggleId(list: string[] | null, id: string): string[] | null {
  const base = list ?? [];
  const next = base.includes(id) ? base.filter((x) => x !== id) : [...base, id];
  return next.length === 0 ? null : next;
}

export function isFoodInfoDeclared(f: Pick<FoodInfo, 'allergenIds' | 'additiveIds'>): boolean {
  return Array.isArray(f.allergenIds) && Array.isArray(f.additiveIds);
}

export function effectiveTaxClassId(
  selectedCategoryIds: readonly string[],
  categories: ReadonlyArray<{ id?: string; taxClassId?: string | null }>,
  overrideTaxClassId: string | null,
): string | null {
  return (
    overrideTaxClassId ??
    (selectedCategoryIds.map((id) => categories.find((c) => c.id === id)).find((c) => c)?.taxClassId ?? null)
  );
}

/** The first chosen category that suggests a different tax class than the dish uses, for a reminder note. */
export function categoryWithOtherTaxClass<C extends { taxClassId?: string | null }>(
  selectedCategories: readonly C[],
  dishTaxClassId: string | null,
): C | undefined {
  return dishTaxClassId ? selectedCategories.find((c) => c.taxClassId && c.taxClassId !== dishTaxClassId) : undefined;
}

/** The country's Delivery tax class: used for delivery fees only, never for dishes or categories. */
export const DELIVERY_TAX_CLASS_ID = 'delivery';

/** Classes a dish or category may use: active, and not the fee-only Delivery class. */
export function dishTaxClasses<T extends { id: string; isActive: boolean }>(classes: readonly T[]): T[] {
  return classes.filter((c) => c.isActive && c.id !== DELIVERY_TAX_CLASS_ID);
}

export function labelFor(labels: LocalizedLabel, language: string): string {
  const primary = language.startsWith('de') ? labels.de : labels.en;
  return primary?.trim() || labels.en?.trim() || labels.de?.trim() || '';
}

export function formatRate(bp: number | null): string {
  return bp === null ? '—' : `${bp / 100}%`;
}

/** Tax option name with its current collection rate beside it ("Food (7% VAT)" / "Speisen (7 % MwSt.)"); the bare name when the rate isn't a single known number. */
export function taxClassOptionLabel(
  name: string,
  taxClassId: string,
  refs: Pick<GetReferenceListsApiResponse, 'currentTaxRates' | 'taxRatesUniformAcrossModes'> | undefined,
  language: string,
): string {
  if (!refs?.taxRatesUniformAcrossModes) return name;
  const rate = refs.currentTaxRates.find((r) => r.taxClassId === taxClassId)?.rates.collection;
  if (typeof rate !== 'number') return name;
  const de = language.startsWith('de');
  const percent = new Intl.NumberFormat(de ? 'de-DE' : 'en-GB', { maximumFractionDigits: 2 }).format(rate / 100);
  return de ? `${name} (${percent} % MwSt.)` : `${name} (${percent}% VAT)`;
}

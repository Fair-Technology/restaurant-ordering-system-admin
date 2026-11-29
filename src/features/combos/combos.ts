import { parseAmountToCents } from '../orders/refunds';
import type { TranslationMap } from '../../services/api';
import type { ComboBody, ComboDto } from '../../services/combosApi';

export interface ComboGroupForm {
  /** Client-side identity, set once when the choice is created (the server id when it has one). Used as React key and drag id; never sent. */
  key: string;
  /** The server's id for a saved choice; absent until the combo is first saved. */
  id?: string;
  name: string;
  nameTranslations: TranslationMap;
  productIds: string[];
}

export interface ComboForm {
  name: string;
  nameTranslations: TranslationMap;
  description: string;
  descriptionTranslations: TranslationMap;
  price: string;
  categoryId: string;
  bmfDrinkShare: boolean;
  isAvailable: boolean;
  groups: ComboGroupForm[];
}

export type ComboFormError = 'name' | 'price' | 'category' | 'groups' | 'translation';

/** A blank choice with a fresh client key. */
export function newComboGroup(): ComboGroupForm {
  return { key: crypto.randomUUID(), name: '', nameTranslations: {}, productIds: [] };
}

/** A blank form for a new combo: one empty choice (1 to 5 are allowed). */
export function emptyComboForm(): ComboForm {
  return {
    name: '',
    nameTranslations: {},
    description: '',
    descriptionTranslations: {},
    price: '',
    categoryId: '',
    bmfDrinkShare: false,
    isAvailable: true,
    groups: [newComboGroup()],
    };
}

export const MAX_NAME_TRANSLATION = 120;
export const MAX_DESCRIPTION_TRANSLATION = 2000;
export const MAX_GROUP_NAME_TRANSLATION = 60;

/** Trims every text and drops empty ones (the server stores nothing for them); null when a text is over the limit. */
export function cleanTranslations(map: TranslationMap, max: number): TranslationMap | null {
  const out: TranslationMap = {};
  for (const [lang, text] of Object.entries(map) as Array<[keyof TranslationMap, string | undefined]>) {
    const v = (text ?? '').trim();
    if (v === '') continue;
    if (v.length > max) return null;
    out[lang] = v;
  }
  return out;
}

/** True when the combo has no photo (neither one it already has nor a freshly cropped one). This no longer blocks saving, only turning the combo on. */
export function comboPhotoMissing(pickedFile: Blob | null, existingImageUrl: string | null | undefined): boolean {
  return !pickedFile && !existingImageUrl;
}

export const COMBO_IMAGE_REQUIRED_TO_ENABLE_CODE = 'COMBO_IMAGE_REQUIRED_TO_ENABLE';

/** True when a failed API call was the server refusing to leave/turn a combo ON with no photo
 *  (one code covers both the "turning on" and "left on" cases for combos; only the server's
 *  message text tells them apart). */
export function isComboImageRequiredToEnableError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const { data } = error as { data?: unknown };
  if (typeof data !== 'object' || data === null) return false;
  return (data as { code?: unknown }).code === COMBO_IMAGE_REQUIRED_TO_ENABLE_CODE;
}

/** The price in cents when it is a valid combo price (1 to 100000), else null. */
export function validComboPriceCents(price: string): number | null {
  const cents = parseAmountToCents(price);
  return cents === null || cents < 1 || cents > 100000 ? null : cents;
}

export function comboNameValid(name: string): boolean {
  const n = name.trim();
  return n !== '' && n.length <= 120;
}

/** 1 to 5 choices, each with a name (up to 60 characters) and 1 to 50 dishes. */
export function comboGroupsValid(groups: readonly ComboGroupForm[]): boolean {
  return (
    groups.length >= 1 &&
    groups.length <= 5 &&
    groups.every((g) => g.name.trim() !== '' && g.name.trim().length <= 60 && g.productIds.length >= 1 && g.productIds.length <= 50)
  );
}

export function comboFormToBody(f: ComboForm): ComboBody | { error: ComboFormError } {
  const name = f.name.trim();
  if (!comboNameValid(f.name)) return { error: 'name' };
  const priceCents = validComboPriceCents(f.price);
  if (priceCents === null) return { error: 'price' };
  if (f.categoryId === '') return { error: 'category' };
  if (!comboGroupsValid(f.groups)) return { error: 'groups' };
  const nameTranslations = cleanTranslations(f.nameTranslations, MAX_NAME_TRANSLATION);
  const descriptionTranslations = cleanTranslations(f.descriptionTranslations, MAX_DESCRIPTION_TRANSLATION);
  const groupTranslations = f.groups.map((g) => cleanTranslations(g.nameTranslations, MAX_GROUP_NAME_TRANSLATION));
  if (!nameTranslations || !descriptionTranslations || groupTranslations.some((m) => m === null)) {
    return { error: 'translation' };
  }
  return {
    name,
    nameTranslations,
    description: f.description.trim(),
    descriptionTranslations,
    priceCents,
    categoryId: f.categoryId,
    bmfDrinkShare: f.bmfDrinkShare,
    isAvailable: f.isAvailable,
    groups: f.groups.map((g, i) => ({
      ...(g.id ? { id: g.id } : {}),
      name: g.name.trim(),
      nameTranslations: groupTranslations[i] as TranslationMap,
      productIds: g.productIds,
    })),
  };
}

// dishes that were deleted since the combo was saved drop out of the form
export function formFromCombo(c: ComboDto, dishIds: ReadonlySet<string>): ComboForm {
  return {
    name: c.name,
    nameTranslations: c.nameTranslations ?? {},
    description: c.description,
    descriptionTranslations: c.descriptionTranslations ?? {},
    price: (c.priceCents / 100).toFixed(2),
    categoryId: c.categoryId ?? '',
    bmfDrinkShare: c.bmfDrinkShare,
    isAvailable: c.isAvailable,
    groups: c.groups.map((g) => ({
      key: g.id ?? crypto.randomUUID(),
      id: g.id,
      name: g.name,
      nameTranslations: g.nameTranslations ?? {},
      productIds: g.productIds.filter((id) => dishIds.has(id)),
    })),
  };
}

/** The combo's photo URL as the dish wizard picks it: the last added one. */
export function comboPhotoUrl(c: Pick<ComboDto, 'images'>): string | null {
  return c.images?.length ? c.images[c.images.length - 1].url : null;
}

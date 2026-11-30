import { describe, expect, it } from 'vitest';

import { categoryWithOtherTaxClass, dishTaxClasses, initialScheduleDays, unavailableModesInOrder, effectiveTaxClassId, formatRate, isFoodInfoDeclared, foodInfoFromProduct, labelFor, taxClassOptionLabel, toggleId, toggleMode } from './foodInfo';

describe('toggleId', () => {
  it('adds to a null list', () => {
    expect(toggleId(null, 'milk')).toEqual(['milk']);
  });

  it('removing the last id returns to undeclared, not an empty list', () => {
    expect(toggleId(['milk'], 'milk')).toBeNull();
  });

  it('adds to an existing list', () => {
    expect(toggleId(['milk'], 'eggs')).toEqual(['milk', 'eggs']);
  });
});

describe('isFoodInfoDeclared', () => {
  it('empty lists count as declared', () => {
    expect(isFoodInfoDeclared({ allergenIds: [], additiveIds: [] })).toBe(true);
  });

  it('null is undeclared', () => {
    expect(isFoodInfoDeclared({ allergenIds: null, additiveIds: [] })).toBe(false);
  });
});

describe('effectiveTaxClassId', () => {
  const categories = [
    { id: 'c1', taxClassId: 'food' },
    { id: 'c2', taxClassId: 'beverage' },
  ];

  it('takes the first selected category with a class', () => {
    expect(effectiveTaxClassId(['c2', 'c1'], categories, null)).toBe('beverage');
  });

  it('an override wins over the category', () => {
    expect(effectiveTaxClassId(['c2', 'c1'], categories, 'food')).toBe('food');
  });

  it('no categories and no override is null', () => {
    expect(effectiveTaxClassId([], [], null)).toBeNull();
  });
});

describe('labelFor', () => {
  const labels = { de: 'Milch', en: 'Milk' };

  it('a German locale picks the German label', () => {
    expect(labelFor(labels, 'de-DE')).toBe('Milch');
  });

  it('any other locale picks the English label', () => {
    expect(labelFor(labels, 'en')).toBe('Milk');
  });

  it('German selected but German label empty falls back to English', () => {
    expect(labelFor({ de: '', en: 'Milk' }, 'de-DE')).toBe('Milk');
  });

  it('English selected but English label empty falls back to German', () => {
    expect(labelFor({ de: 'Milch', en: '' }, 'en')).toBe('Milch');
  });
});

describe('formatRate', () => {
  it('formats basis points as a percentage', () => {
    expect(formatRate(700)).toBe('7%');
  });

  it('handles fractional percentages', () => {
    expect(formatRate(1950)).toBe('19.5%');
  });

  it('an unset rate is a dash', () => {
    expect(formatRate(null)).toBe('—');
  });
});

describe('taxClassOptionLabel', () => {
  const refs = {
    taxRatesUniformAcrossModes: true,
    currentTaxRates: [
      { taxClassId: 'food', rates: { collection: 700, delivery: 700, dine_in: 700 } },
      { taxClassId: 'beverage', rates: { collection: 1900, delivery: 1900, dine_in: 1900 } },
      { taxClassId: 'unset', rates: { collection: null, delivery: null, dine_in: null } },
    ],
  };

  it('German food shows (7 % MwSt.)', () => {
    expect(taxClassOptionLabel('Speisen', 'food', refs, 'de')).toBe('Speisen (7 % MwSt.)');
  });

  it('English beverage shows (19% VAT)', () => {
    expect(taxClassOptionLabel('Beverages', 'beverage', refs, 'en')).toBe('Beverages (19% VAT)');
  });

  it('non-uniform rates show the name only', () => {
    expect(taxClassOptionLabel('Speisen', 'food', { ...refs, taxRatesUniformAcrossModes: false }, 'de')).toBe('Speisen');
  });

  it('missing rate shows the name only', () => {
    expect(taxClassOptionLabel('Other', 'unset', refs, 'en')).toBe('Other');
    expect(taxClassOptionLabel('Other', 'nope', refs, 'en')).toBe('Other');
    expect(taxClassOptionLabel('Other', 'food', undefined, 'en')).toBe('Other');
  });
});

describe('toggleMode', () => {
  it('toggles the modes a dish is not offered for', () => {
    expect(toggleMode([], 'delivery')).toEqual(['delivery']);
    expect(toggleMode(['delivery'], 'collection')).toEqual(['collection', 'delivery']);
    expect(toggleMode(['collection', 'delivery'], 'delivery')).toEqual(['collection']);
    expect(foodInfoFromProduct({}).unavailableModes).toEqual([]);
    expect(foodInfoFromProduct({ unavailableModes: ['dine_in'] }).unavailableModes).toEqual(['dine_in']);
  });
});

describe('initialScheduleDays', () => {
  it('starts with every day when nothing is saved, so the buttons and Save agree', () => {
    expect(initialScheduleDays(undefined)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(initialScheduleDays([])).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });
  it('keeps the saved days', () => {
    expect(initialScheduleDays([1, 2])).toEqual([1, 2]);
  });
});

describe('unavailableModesInOrder', () => {
  it('lists hidden modes in display order', () => {
    expect(unavailableModesInOrder(['dine_in', 'delivery'])).toEqual(['delivery', 'dine_in']);
    expect(unavailableModesInOrder([])).toEqual([]);
  });
});

describe('categoryWithOtherTaxClass', () => {
  const kids = { name: 'Kids', taxClassId: 'food' };
  const drinks = { name: 'Getränke', taxClassId: 'beverage' };

  it('names the category whose suggestion the dish does not use', () => {
    expect(categoryWithOtherTaxClass([drinks, kids], 'beverage')).toBe(kids);
  });

  it('is quiet when every category agrees with the dish', () => {
    expect(categoryWithOtherTaxClass([drinks], 'beverage')).toBeUndefined();
  });

  it('is quiet before the dish has a class', () => {
    expect(categoryWithOtherTaxClass([kids], null)).toBeUndefined();
  });
});

describe('dishTaxClasses', () => {
  const E = (id: string, isActive = true) => ({ id, labels: { de: id, en: id }, isActive });

  it('hides inactive classes and the fee-only Delivery class', () => {
    expect(dishTaxClasses([E('food'), E('beverage'), E('delivery'), E('old', false)]).map((c) => c.id)).toEqual(['food', 'beverage']);
  });
});

describe('foodInfoFromProduct allergen confirmation', () => {
  it('reads [] as "confirmed none" and a missing list as "not confirmed"', () => {
    expect(foodInfoFromProduct({ allergenIds: [], additiveIds: undefined })).toMatchObject({ allergenIds: [], additiveIds: null });
    expect(foodInfoFromProduct({ allergenIds: null })).toMatchObject({ allergenIds: null });
  });

  it('removing the last chip from a confirmed-none list adds then clears back to not confirmed', () => {
    expect(toggleId([], 'milk')).toEqual(['milk']);
    expect(toggleId(toggleId([], 'milk'), 'milk')).toBeNull();
  });
});

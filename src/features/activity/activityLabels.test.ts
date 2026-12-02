import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createInstance } from 'i18next';
import { beforeAll, describe, expect, it } from 'vitest';
import { humaniseActionKey, resolveActionLabel, resolveActorDisplayLabel } from './activityLabels';

const dirname = path.dirname(fileURLToPath(import.meta.url));
const load = (lng: string) =>
  JSON.parse(fs.readFileSync(path.resolve(dirname, `../../../public/locales/${lng}/common.json`), 'utf-8'));

const i18n = createInstance();
beforeAll(async () => {
  await i18n.init({
    lng: 'en',
    fallbackLng: 'en',
    defaultNS: 'common',
    ns: ['common'],
    resources: { en: { common: load('en') }, de: { common: load('de') } },
    interpolation: { escapeValue: false },
  });
});

describe('resolveActionLabel', () => {
  it('resolves dotted action keys without nesting traversal', () => {
    const t = i18n.getFixedT('en');
    expect(resolveActionLabel('shop.update', t)).toBe('Shop details updated');
    expect(resolveActionLabel('shop.nameChange.requested', t)).toBe('Restaurant name change requested');
    expect(resolveActionLabel('optionGroup.create', t)).toBe('Option group created');
  });
  it('translates to German', () => {
    const t = i18n.getFixedT('de');
    expect(resolveActionLabel('shop.update', t)).toBe('Shopdetails aktualisiert');
  });
  it('humanises unknown keys instead of showing the raw key', () => {
    expect(resolveActionLabel('foo.bar', i18n.getFixedT('en'))).toBe('Foo bar');
  });
  it('translates promotion.code_delete instead of humanising it', () => {
    expect(resolveActionLabel('promotion.code_delete', i18n.getFixedT('en'))).toBe('Discount code deleted');
    expect(resolveActionLabel('promotion.code_delete', i18n.getFixedT('de'))).toBe('Rabattcode gelöscht');
  });

  it('translates order.charges_backfilled', () => {
    expect(resolveActionLabel('order.charges_backfilled', i18n.getFixedT('en'))).toBe('Order charges backfilled');
  });
  it('every action key in en exists in de', () => {
    expect(Object.keys(load('de').activity.action).sort()).toEqual(Object.keys(load('en').activity.action).sort());
  });
});

describe('activity.actor keys', () => {
  it('en and de have the same keys, including nameDeleted', () => {
    expect(Object.keys(load('de').activity.actor).sort()).toEqual(Object.keys(load('en').activity.actor).sort());
    expect(load('en').activity.actor.nameDeleted).toBeTruthy();
  });
});

describe('resolveActorDisplayLabel', () => {
  const t = i18n.getFixedT('de');
  it('translates generic fallbacks', () => {
    expect(resolveActorDisplayLabel('Owner', 'owner', t)).toBe('Inhaber');
    expect(resolveActorDisplayLabel('Platform', 'superadmin', t)).toBe('Plattform');
    expect(resolveActorDisplayLabel('System', 'system', t)).toBe('System');
    expect(resolveActorDisplayLabel('Deleted staff account', 'staff', t)).toBe('Gelöschter Mitarbeiter-Zugang');
  });
  it('suffixes a kept name of a deleted login, localised', () => {
    expect(resolveActorDisplayLabel('Anna', 'staff', i18n.getFixedT('en'), true)).toBe('Anna (deleted)');
    expect(resolveActorDisplayLabel('Anna', 'staff', t, true)).toBe('Anna (gelöscht)');
  });
  it('keeps the single generic phrase even when deleted is true', () => {
    expect(resolveActorDisplayLabel('Deleted staff account', 'staff', t, true)).toBe('Gelöschter Mitarbeiter-Zugang');
  });
  it('leaves real names alone', () => {
    expect(resolveActorDisplayLabel('Owner', 'staff', t)).toBe('Owner');
    expect(resolveActorDisplayLabel('Anna', 'owner', t)).toBe('Anna');
  });
});

describe('humaniseActionKey', () => {
  it('replaces separators and capitalises the first letter', () => {
    expect(humaniseActionKey('foo.bar')).toBe('Foo bar');
    expect(humaniseActionKey('order.auto_void')).toBe('Order auto void');
  });
  it('splits camelCase', () => {
    expect(humaniseActionKey('shop.nameChange.requested')).toBe('Shop name change requested');
  });
});

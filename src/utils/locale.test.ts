import { describe, expect, it } from 'vitest';
import { formatShopCalendarDate, formatShopCents, formatShopDate, formatShopDateTime, formatVatLine, shopLocale } from './locale';

describe('shopLocale', () => {
  it('combines language and shop country', () => {
    expect(shopLocale('de', 'DE')).toBe('de-DE');
    expect(shopLocale('en', 'AU')).toBe('en-AU');
    expect(shopLocale('de-AT', ' at ')).toBe('de-AT');
  });
  it('falls back per language without a country', () => {
    expect(shopLocale('de', undefined)).toBe('de-DE');
    expect(shopLocale('en', null)).toBe('en-GB');
    expect(shopLocale('en', '  ')).toBe('en-GB');
  });
});

describe('formatShopDate', () => {
  const date = '2026-11-19T12:00:00Z';
  const opts: Intl.DateTimeFormatOptions = { day: '2-digit', month: '2-digit', year: 'numeric' };
  it('is day-first dotted for a German shop', () => {
    expect(formatShopDate(date, 'de', 'DE', opts, 'UTC')).toBe('19.11.2026');
  });
  it('is day-first slashed for an Australian shop', () => {
    expect(formatShopDate(date, 'en', 'AU', opts, 'UTC')).toBe('19/11/2026');
  });
  it('respects the shop timezone', () => {
    expect(formatShopDate('2026-11-19T23:30:00Z', 'en', 'AU', opts, 'Australia/Sydney')).toBe('20/11/2026');
  });
});

describe('formatShopCalendarDate', () => {
  it('formats an English/AU calendar date like a UTC timestamp', () => {
    expect(formatShopCalendarDate('2027-02-26', 'en', 'AU')).toBe(
      formatShopDate(new Date('2027-02-26T00:00:00Z'), 'en', 'AU', undefined, 'UTC'),
    );
  });
  it('formats a German calendar date', () => {
    expect(formatShopCalendarDate('2026-11-28', 'de', 'DE')).toBe(
      formatShopDate(new Date('2026-11-28T00:00:00Z'), 'de', 'DE', undefined, 'UTC'),
    );
  });
  it('never shifts the day, whatever the machine time zone', () => {
    expect(formatShopCalendarDate('2026-11-28', 'en', 'AU')).toContain('28');
  });
});

describe('formatShopDateTime / formatShopCents', () => {
  it('includes time of day', () => {
    expect(formatShopDateTime('2026-11-19T16:01:00Z', 'en', 'GB', 'Europe/London')).toContain('16:01');
  });
  it('formats currency by shop country', () => {
    expect(formatShopCents(1050, 'EUR', 'de', 'DE').replace(/\s/g, ' ')).toBe('10,50 €');
  });
});

describe('formatVatLine', () => {
  it('formats basis points per language', () => {
    expect(formatVatLine(1900, 'en')).toBe('19% VAT');
    expect(formatVatLine(1900, 'de')).toBe('19 % MwSt.');
    expect(formatVatLine(700, 'en-GB')).toBe('7% VAT');
    expect(formatVatLine(700, 'de-AT')).toBe('7 % MwSt.');
    expect(formatVatLine(550, 'de')).toBe('5,5 % MwSt.');
    expect(formatVatLine(550, 'en')).toBe('5.5% VAT');
  });
});

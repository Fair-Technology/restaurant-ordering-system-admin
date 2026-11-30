import { describe, expect, it } from 'vitest';
import type { TFunction } from 'i18next';
import type { ShopLegalSettingsDto } from '../../services/legalApi';
import {
  buildLegalGoLiveSummary,
  buildLegalSections,
  dpaStatusLine,
  LEGAL_SECTION_KEYS,
  parseLegalSection,
  platformTermsStatusLine,
  privacyNoticeStatusLine,
} from './legalSections';

const t = ((key: string, o?: Record<string, unknown>) =>
  o ? `${key}|${Object.entries(o).filter(([k]) => k !== 'date').map(([k, v]) => `${k}=${v}`).join(',')}` : key) as unknown as TFunction;

function legal(over: Partial<ShopLegalSettingsDto> = {}, completeness: Partial<ShopLegalSettingsDto['completeness']> = {}): ShopLegalSettingsDto {
  return {
    impressum: null, terms: null, withdrawal: null, privacyAddition: null,
    missingImpressumFields: [],
    completeness: { dpa: false, impressum: false, terms: false, withdrawal: false, privacyNotice: false, platformTermsAccepted: true, ...completeness },
    dpa: { currentVersion: '2', currentIsDraft: false, accepted: null },
    privacyNotice: { currentVersion: '1', currentIsDraft: false, accepted: null },
    platformTerms: { currentVersion: null, accepted: null },
    platformIdentityComplete: false, callerIsOwner: true, taxNumber: '', invoiceLegalExtras: null,
    ...over,
  } as unknown as ShopLegalSettingsDto;
}
const build = (l: ShopLegalSettingsDto) => buildLegalSections({ legal: l, t, lang: 'en', countryCode: 'DE' });
const status = (l: ShopLegalSettingsDto, key: string) => build(l).find((s) => s.key === key)?.status;

describe('parseLegalSection', () => {
  it('accepts known keys and falls back to dpa', () => {
    for (const k of LEGAL_SECTION_KEYS) expect(parseLegalSection(k)).toBe(k);
    expect(parseLegalSection(null)).toBe('dpa');
    expect(parseLegalSection('nope')).toBe('dpa');
  });
});

describe('dpaStatusLine', () => {
  const accepted = (version: string) => ({ currentVersion: '2', currentIsDraft: false, accepted: { version, acceptedAt: '2026-01-05T10:00:00Z' } }) as ShopLegalSettingsDto['dpa'];
  it('never accepted', () => {
    expect(dpaStatusLine(legal().dpa, t, 'en', 'DE', 'short')).toBe('legal.status.dpaNotAccepted');
    expect(dpaStatusLine(legal().dpa, t, 'en', 'DE')).toBe('legal.dpaNotAccepted');
  });
  it('accepted and current', () => {
    expect(dpaStatusLine(accepted('2'), t, 'en', 'DE', 'short')).toBe('legal.status.dpaAccepted|version=2');
    expect(dpaStatusLine(accepted('2'), t, 'en', 'DE')).toBe('legal.dpaAcceptedOn|version=2');
  });
  it('accepted but stale', () => {
    expect(dpaStatusLine(accepted('1'), t, 'en', 'DE', 'short')).toBe('legal.status.dpaNewVersion|version=2');
    expect(dpaStatusLine(accepted('1'), t, 'en', 'DE')).toBe('legal.dpaNewVersion|version=2');
  });
});

describe('privacyNoticeStatusLine', () => {
  const pn = (version: string | null) => ({
    currentVersion: '2', currentIsDraft: false,
    accepted: version ? { version, acceptedAt: '2026-01-05T10:00:00Z' } : null,
  }) as ShopLegalSettingsDto['privacyNotice'];
  it('covers all states in both forms', () => {
    expect(privacyNoticeStatusLine(pn(null), t, 'en', 'DE')).toBe('legal.privacyNotAccepted');
    expect(privacyNoticeStatusLine(pn(null), t, 'en', 'DE', 'short')).toBe('legal.status.privacyNotAccepted');
    expect(privacyNoticeStatusLine(pn('2'), t, 'en', 'DE')).toBe('legal.privacyAcceptedOn|version=2');
    expect(privacyNoticeStatusLine(pn('2'), t, 'en', 'DE', 'short')).toBe('legal.status.privacyAccepted|version=2');
    expect(privacyNoticeStatusLine(pn('1'), t, 'en', 'DE')).toBe('legal.privacyNewVersion|version=2');
    expect(privacyNoticeStatusLine(pn('1'), t, 'en', 'DE', 'short')).toBe('legal.status.privacyNewVersion|version=2');
  });
});

describe('buildLegalSections', () => {
  it('has the fixed order, with data as a danger item without status', () => {
    const s = build(legal());
    expect(s.map((x) => x.key)).toEqual(['dpa', 'platformTerms', 'impressum', 'terms', 'withdrawal', 'privacy', 'invoiceExtras', 'data']);
    expect(s[7].danger).toBe(true);
    expect(s[7].status).toBeUndefined();
    expect(s.slice(0, 6).every((x) => !x.danger)).toBe(true);
  });
  it('attaches the right group label to each item', () => {
    const g = Object.fromEntries(build(legal()).map((x) => [x.key, x.group]));
    const P = 'legal.groups.platform|platformName=legal.platformFallbackName';
    expect(g).toEqual({
      dpa: P, platformTerms: P,
      impressum: 'legal.groups.customerFacing', terms: 'legal.groups.customerFacing',
      withdrawal: 'legal.groups.customerFacing', privacy: 'legal.groups.customerFacing',
      invoiceExtras: 'legal.groups.other', data: 'legal.groups.other',
    });
  });
  it('interpolates the platform name, falling back when omitted or blank', () => {
    const grp = (platformName?: string) => buildLegalSections({ legal: legal(), t, lang: 'en', countryCode: 'DE', platformName })[0].group;
    expect(grp('Acme')).toBe('legal.groups.platform|platformName=Acme');
    expect(grp('  Acme  ')).toBe('legal.groups.platform|platformName=Acme');
    expect(grp(undefined)).toBe('legal.groups.platform|platformName=legal.platformFallbackName');
    expect(grp('   ')).toBe('legal.groups.platform|platformName=legal.platformFallbackName');
  });
  it('impressum, terms, withdrawal, privacy: incomplete', () => {
    const l = legal({ missingImpressumFields: ['city', 'phone'] as never });
    expect(status(l, 'impressum')).toBe('legal.status.impressumMissing|count=2');
    expect(status(l, 'terms')).toBe('legal.status.missing');
    expect(status(l, 'withdrawal')).toBe('legal.status.missing');
    expect(status(l, 'privacy')).toBe('legal.status.privacyNeedsAttention');
  });
  it('impressum, terms, withdrawal, privacy: complete', () => {
    const l = legal({}, { impressum: true, terms: true, withdrawal: true, privacyNotice: true });
    for (const k of ['impressum', 'terms', 'withdrawal']) expect(status(l, k)).toBe('legal.complete');
  });
  describe('privacy entry', () => {
    const pn = (version: string | null) => ({
      currentVersion: '2', currentIsDraft: false,
      accepted: version ? { version, acceptedAt: '2026-01-05T10:00:00Z' } : null,
    }) as ShopLegalSettingsDto['privacyNotice'];
    it('impressum missing wins over acceptance', () => {
      const l = legal({ platformIdentityComplete: true, privacyNotice: pn('2') }, { impressum: false });
      expect(status(l, 'privacy')).toBe('legal.status.privacyNeedsAttention');
    });
    it('platform identity missing wins over acceptance', () => {
      const l = legal({ platformIdentityComplete: false, privacyNotice: pn('2') }, { impressum: true });
      expect(status(l, 'privacy')).toBe('legal.status.privacyNeedsAttention');
    });
    it('generated but not agreed', () => {
      const l = legal({ platformIdentityComplete: true, privacyNotice: pn(null) }, { impressum: true });
      expect(status(l, 'privacy')).toBe('legal.status.privacyNotAccepted');
    });
    it('agreed to current version', () => {
      const l = legal({ platformIdentityComplete: true, privacyNotice: pn('2') }, { impressum: true, privacyNotice: true });
      expect(status(l, 'privacy')).toBe('legal.status.privacyAccepted|version=2');
    });
    it('agreed to a stale version', () => {
      const l = legal({ platformIdentityComplete: true, privacyNotice: pn('1') }, { impressum: true });
      expect(status(l, 'privacy')).toBe('legal.status.privacyNewVersion|version=2');
    });
  });
  it('invoiceExtras is informational, never danger', () => {
    const set = legal({ invoiceLegalExtras: { managingDirector: '', court: '', registerNumber: '', iban: 'DE89', bic: '' } });
    expect(status(set, 'invoiceExtras')).toBe('legal.status.invoiceIbanSet');
    for (const l of [set, legal(), legal({ invoiceLegalExtras: { managingDirector: '', court: '', registerNumber: '', iban: '  ', bic: '' } })]) {
      expect(build(l).find((x) => x.key === 'invoiceExtras')?.danger).toBeUndefined();
    }
    expect(status(legal(), 'invoiceExtras')).toBe('legal.status.invoiceOptionalNotSet');
  });
});

describe('buildLegalGoLiveSummary', () => {
  it('all complete', () => {
    const l = legal({}, { dpa: true, impressum: true, terms: true, withdrawal: true, privacyNotice: true });
    expect(buildLegalGoLiveSummary(build(l), l, t)).toEqual({ completeCount: 5, total: 5, missing: [] });
  });
  it('lists incomplete required items with nav-matching labels, ignoring optional ones', () => {
    const l = legal({ missingImpressumFields: ['city', 'phone'] as never }, { terms: true, withdrawal: true });
    const r = buildLegalGoLiveSummary(build(l), l, t);
    expect(r.completeCount).toBe(2);
    expect(r.total).toBe(5);
    expect(r.missing.map((m) => m.key)).toEqual(['dpa', 'impressum', 'privacy']);
    expect(r.missing[0].label).toBe('legal.sections.dpa: legal.status.dpaNotAccepted');
    expect(r.missing[1].label).toBe('legal.sections.impressum: legal.status.impressumMissing|count=2');
  });
});

describe('platform terms', () => {
  const acc = (version: string) => ({ version, acceptedAt: '2026-01-01T00:00:00Z', acceptedByUserId: 'u', shopNameAtAcceptance: 'S' });
  it('sits next to dpa in the nav', () => {
    expect(LEGAL_SECTION_KEYS.indexOf('platformTerms')).toBe(LEGAL_SECTION_KEYS.indexOf('dpa') + 1);
    expect(parseLegalSection('platformTerms')).toBe('platformTerms');
  });
  it('status lines', () => {
    expect(platformTermsStatusLine({ currentVersion: null, accepted: null }, t, 'en', 'DE')).toBe('legal.platformTermsNone');
    expect(platformTermsStatusLine({ currentVersion: 'T1', accepted: null }, t, 'en', 'DE', 'short')).toBe('legal.status.platformTermsNotAccepted');
    expect(platformTermsStatusLine({ currentVersion: 'T1', accepted: acc('T1') }, t, 'en', 'DE', 'short')).toBe('legal.status.platformTermsAccepted|version=T1');
    expect(platformTermsStatusLine({ currentVersion: 'T2', accepted: acc('T1') }, t, 'en', 'DE')).toBe('legal.platformTermsNewVersion|version=T2');
  });
  it('is an extra required item only once something is published', () => {
    const base = { dpa: true, impressum: true, terms: true, withdrawal: true, privacyNotice: true };
    const none = legal({}, base);
    expect(buildLegalGoLiveSummary(build(none), none, t)).toMatchObject({ completeCount: 5, total: 5 });
    const pub = legal({ platformTerms: { currentVersion: 'T1', accepted: null } }, { ...base, platformTermsAccepted: false });
    const r = buildLegalGoLiveSummary(build(pub), pub, t);
    expect(r).toMatchObject({ completeCount: 5, total: 6 });
    expect(r.missing.map((m) => m.key)).toEqual(['platformTerms']);
  });
});

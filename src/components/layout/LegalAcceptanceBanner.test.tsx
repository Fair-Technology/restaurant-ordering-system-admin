// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { GetShopResultDto, ShopLegalWarningDto } from '../../services/api';
import { LegalAcceptanceBanner } from './LegalAcceptanceBanner';

const tMock = vi.hoisted(() => vi.fn<(key: string, opts?: unknown) => string>((key) => key));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: tMock, i18n: { language: 'en', exists: () => false } }),
}));

// item.name from the DTO is English-only and deliberately ignored by the component.
const grace: ShopLegalWarningDto = {
  offlineReason: null,
  items: [
    { document: 'dpa', name: 'Data processing agreement', appliesFrom: '2027-01-01', blocking: false },
    { document: 'privacy_notice', name: 'Privacy notice', appliesFrom: '2027-01-01', blocking: false },
  ],
};
const overdue: ShopLegalWarningDto = {
  offlineReason: 'legal_overdue',
  items: [{ document: 'privacy_notice', name: 'Privacy notice', appliesFrom: '2026-11-01', blocking: true }],
};

const shopOf = (over: Partial<GetShopResultDto>) =>
  ({ id: 's1', countryCode: 'DE', callerRole: 'owner', offlineBySuperadmin: false, isPaused: false, legalWarning: null, ...over }) as GetShopResultDto;
const renderBanner = (shop: GetShopResultDto) =>
  render(
    <MemoryRouter>
      <LegalAcceptanceBanner shop={shop} />
    </MemoryRouter>,
  );

afterEach(() => {
  cleanup();
  tMock.mockClear();
});

describe('LegalAcceptanceBanner', () => {
  it('renders nothing when there is no warning', () => {
    renderBanner(shopOf({ legalWarning: null }));
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('renders nothing when the warning has no items', () => {
    renderBanner(shopOf({ legalWarning: { offlineReason: null, items: [] } }));
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('grace: owner sees the will-be-offline text, dates and the accept link', () => {
    renderBanner(shopOf({ legalWarning: grace }));
    expect(screen.getByText('legalBanner.graceTitle')).toBeTruthy();
    expect(screen.getAllByText('legalBanner.graceItem')).toHaveLength(2);
    expect(screen.getByRole('status').className).toContain('bg-amber-50');
    expect(screen.getByRole('link').getAttribute('href')).toBe('/shops/s1/legal?section=dpa');
    expect(screen.queryByText('legalBanner.staffGraceNotice')).toBeNull();
    const call = tMock.mock.calls.find(([k]) => k === 'legalBanner.graceItem');
    expect(call?.[1]).toMatchObject({ name: 'legal.dpaTitle' });
    expect(typeof (call?.[1] as { date: string }).date).toBe('string');
  });

  const graceNoDate: ShopLegalWarningDto = { offlineReason: null, items: grace.items.map((i) => ({ ...i, appliesFrom: null })) };

  it('grace: running shop, deadline missing uses the no-date line and never an empty date', () => {
    renderBanner(shopOf({ legalWarning: graceNoDate, isPaused: false }));
    expect(screen.getByText('legalBanner.graceTitle')).toBeTruthy();
    expect(screen.getAllByText('legalBanner.graceItemNoDate')).toHaveLength(2);
    expect(screen.queryByText('legalBanner.graceItem')).toBeNull();
    expect(tMock.mock.calls.some(([k, o]) => k === 'legalBanner.graceItem' && (o as { date?: string })?.date === '')).toBe(false);
  });

  it('grace: non-running shop, deadline missing says what is needed to go online', () => {
    renderBanner(shopOf({ legalWarning: graceNoDate, isPaused: true }));
    expect(screen.getByText('legalBanner.needsAcceptanceTitle')).toBeTruthy();
    expect(screen.queryByText('legalBanner.graceTitle')).toBeNull();
    expect(screen.getAllByText('legalBanner.graceItemNoDate')).toHaveLength(2);
  });

  it('grace: non-running shop, deadline present keeps the dated line', () => {
    renderBanner(shopOf({ legalWarning: grace, isPaused: true }));
    expect(screen.getByText('legalBanner.needsAcceptanceTitle')).toBeTruthy();
    expect(screen.queryByText('legalBanner.graceTitle')).toBeNull();
    expect(screen.getAllByText('legalBanner.graceItem')).toHaveLength(2);
  });

  it.each(['manager', 'staff'] as const)('grace: %s sees the ask-the-owner text and no link', (callerRole) => {
    renderBanner(shopOf({ legalWarning: grace, callerRole }));
    expect(screen.getByText('legalBanner.graceTitle')).toBeTruthy();
    expect(screen.getByText('legalBanner.staffGraceNotice')).toBeTruthy();
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('offline: owner sees red banner, per-document line, hint and link', () => {
    renderBanner(shopOf({ legalWarning: overdue }));
    expect(screen.getByRole('status').className).toContain('bg-red-50');
    expect(screen.getByText('legalBanner.offlineTitle')).toBeTruthy();
    expect(screen.getByText('legalBanner.offlineItem')).toBeTruthy();
    expect(screen.getByText('legalBanner.offlineOwnerHint')).toBeTruthy();
    expect(screen.getByRole('link').getAttribute('href')).toBe('/shops/s1/legal?section=privacy');
  });

  it('offline: item without a date uses the no-date line', () => {
    renderBanner(shopOf({ legalWarning: { ...overdue, items: [{ ...overdue.items[0], appliesFrom: null }] } }));
    expect(screen.getByText('legalBanner.offlineItemNoDate')).toBeTruthy();
  });

  it.each(['manager', 'staff'] as const)('offline: %s is told the owner must act, with no link', (callerRole) => {
    renderBanner(shopOf({ legalWarning: overdue, callerRole }));
    expect(screen.getByText('legalBanner.offlineTitle')).toBeTruthy();
    expect(screen.getByText('legalBanner.staffOfflineNotice')).toBeTruthy();
    expect(screen.queryByText('legalBanner.offlineOwnerHint')).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
  });

  it.each([
    ['dpa', 'legal.dpaTitle'],
    ['privacy_notice', 'legal.privacyTitle'],
    ['platform_terms', 'legal.platformTermsTitle'],
  ] as const)('uses the translated title key for %s', (document, key) => {
    renderBanner(shopOf({ legalWarning: { offlineReason: null, items: [{ document, name: 'English name', appliesFrom: '2027-01-01', blocking: false }] } }));
    const call = tMock.mock.calls.find(([k]) => k === 'legalBanner.graceItem');
    expect(call?.[1]).toMatchObject({ name: key });
  });

  it('superadmin takedown wins: renders nothing', () => {
    renderBanner(shopOf({ offlineBySuperadmin: true, legalWarning: overdue }));
    expect(screen.queryByRole('status')).toBeNull();
  });
});

// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { LegalAcceptanceBanner } from './LegalAcceptanceBanner';

const tMock = vi.hoisted(() => vi.fn<(key: string, opts?: unknown) => string>((key) => key));
const q = vi.hoisted(() => ({ data: undefined as unknown }));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: tMock, i18n: { language: 'en', exists: () => false } }),
}));
vi.mock('../../services/legalApi', () => ({ useGetShopLegalQuery: () => ({ data: q.data }) }));

const none = { needsAcceptance: false, appliesFrom: null, blocking: false };
const legal = (over: Record<string, unknown> = {}, callerIsOwner = true) => ({
  callerIsOwner,
  dpa: { currentVersion: '1', ...none },
  privacyNotice: { currentVersion: '1', ...none },
  platformTerms: { currentVersion: '1', ...none },
  ...over,
});
const renderBanner = () =>
  render(
    <MemoryRouter>
      <LegalAcceptanceBanner shopId="s1" canManage countryCode="DE" />
    </MemoryRouter>,
  );

afterEach(() => {
  cleanup();
  tMock.mockClear();
});

describe('LegalAcceptanceBanner', () => {
  it('renders nothing for a non-owner even when something needs acceptance', () => {
    q.data = legal({ dpa: { currentVersion: '1', needsAcceptance: true, appliesFrom: '2027-01-01', blocking: false } }, false);
    renderBanner();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('renders nothing when nothing needs acceptance', () => {
    q.data = legal();
    renderBanner();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('renders nothing without data', () => {
    q.data = undefined;
    renderBanner();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('lists several items in one banner', () => {
    q.data = legal({
      dpa: { currentVersion: '2', needsAcceptance: true, appliesFrom: '2027-01-01', blocking: false },
      privacyNotice: { currentVersion: '2', needsAcceptance: true, appliesFrom: '2027-01-01', blocking: false },
    });
    renderBanner();
    expect(screen.getAllByRole('status')).toHaveLength(1);
    expect(screen.getAllByText(/legalBanner\.item/)).toHaveLength(2);
    expect(screen.getByRole('link').getAttribute('href')).toBe('/shops/s1/legal?section=dpa');
  });

  it('uses the grace sentence for non-blocking and the blocking sentence for blocking items', () => {
    q.data = legal({
      dpa: { currentVersion: '2', needsAcceptance: true, appliesFrom: '2027-01-01', blocking: false },
      privacyNotice: { currentVersion: '2', needsAcceptance: true, appliesFrom: null, blocking: true },
    });
    renderBanner();
    const grace = tMock.mock.calls.find(([key]) => key === 'legalBanner.itemGrace');
    expect(grace?.[1]).toMatchObject({ name: 'legal.dpaTitle' });
    expect(typeof (grace?.[1] as { date: string }).date).toBe('string');
    const blocking = tMock.mock.calls.find(([key]) => key === 'legalBanner.itemBlocking');
    expect(blocking?.[1]).toEqual({ name: 'legal.privacyTitle' });
    expect(screen.getByRole('status').className).toContain('bg-red-50');
  });

  it('excludes platform terms when nothing is published', () => {
    q.data = legal({ platformTerms: { currentVersion: null, needsAcceptance: true, appliesFrom: null, blocking: true } });
    renderBanner();
    expect(screen.queryByRole('status')).toBeNull();
  });
});

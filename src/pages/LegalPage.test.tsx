// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LegalPage } from './LegalPage';
import { badgeClass } from '../components/layout/pageStyles';

const langState = vi.hoisted(() => ({ current: 'en' }));
const platformState = vi.hoisted(() => ({ data: undefined as undefined | { platformName: string; subProcessors: unknown[] } }));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, o?: Record<string, unknown>) => (o && 'platformName' in o ? `${key}|${o.platformName}` : o && 'fields' in o ? `${key}|${o.fields}` : o && 'email' in o ? `${key}|${o.email}` : o && 'count' in o && !('total' in o) ? `${key}|${o.count}` : o && 'total' in o ? `${key}|${o.count}/${o.total}` : key),
    i18n: { language: langState.current },
  }),
}));
vi.mock('../services/api', async (importOriginal) => ({
  // legalApi.ts injects endpoints into the real `api`, so keep it.
  ...(await importOriginal<typeof import('../services/api')>()),
  useGetShopByIdQuery: () => ({
    data: {
      callerPermissions: ['manage_shop'],
      countryCode: 'DE',
      slug: 'shop',
      name: 'Test Shop',
      address: shopAddressState.current,
    },
  }),
}));

const shopAddressState = vi.hoisted(() => ({ current: {} as Record<string, string> }));

const legalState = vi.hoisted(() => ({
  current: null as unknown,
  trigger: undefined as unknown as ReturnType<typeof vi.fn>,
  erase: undefined as unknown as ReturnType<typeof vi.fn>,
  acceptPrivacy: undefined as unknown as ReturnType<typeof vi.fn>,
  preview: undefined as unknown,
  acceptTerms: undefined as unknown as ReturnType<typeof vi.fn>,
  termsDoc: undefined as unknown,
}));

vi.mock('../contexts/ToastContext', () => ({
  useToast: () => ({ success: vi.fn(), error: vi.fn() }),
}));
vi.mock('../services/legalApi', async () => {
  const actual = await vi.importActual<typeof import('../services/legalApi')>('../services/legalApi');
  const idleMutation = () => [vi.fn(), { isLoading: false }];
  return {
    ...actual,
    useGetShopLegalQuery: () => ({ data: legalState.current, isError: false }),
    useUpdateShopLegalMutation: () => [legalState.trigger, { isLoading: false }],
    useAcceptDpaMutation: idleMutation,
    useAcceptPlatformTermsMutation: () => [legalState.acceptTerms, { isLoading: false }],
    useGetPlatformTermsDocumentQuery: (_a: unknown, o?: { skip?: boolean }) => ({ data: o?.skip ? undefined : legalState.termsDoc }),
    useAcceptPrivacyNoticeMutation: () => [legalState.acceptPrivacy, { isLoading: false }],
    useGetShopPrivacyNoticePreviewQuery: (_a: unknown, o?: { skip?: boolean }) => ({ data: o?.skip ? undefined : legalState.preview }),
    useEraseCustomerMutation: () => [legalState.erase, { isLoading: false }],
    useGetDpaDocumentQuery: () => ({ data: undefined, isFetching: false }),
    useGetPlatformLegalQuery: () => ({ data: platformState.data }),
    useLazyGetShopDataExportQuery: () => [vi.fn(), { isFetching: false }],
  };
});

type Extras = {
  managingDirector: string;
  court: string;
  registerNumber: string;
  iban: string;
  bic: string;
};

function legalFixture(invoiceLegalExtras: Extras | null, over: Record<string, unknown> = {}) {
  return {
    impressum: null,
    terms: null,
    withdrawal: null,
    privacyAddition: null,
    missingImpressumFields: [],
    completeness: { dpa: false, impressum: false, terms: false, withdrawal: false, privacyNotice: false, platformTermsAccepted: true },
    platformTerms: { currentVersion: null, accepted: null },
    dpa: { currentVersion: '1', currentIsDraft: false, accepted: null },
    privacyNotice: { currentVersion: '3', currentIsDraft: false, accepted: null },
    platformIdentityComplete: false,
    callerIsOwner: true,
    taxNumber: '',
    invoiceLegalExtras,
    ...over,
  };
}

const FILLED: Extras = {
  managingDirector: 'Jane Doe',
  court: 'Amtsgericht Berlin',
  registerNumber: 'HRB 12345',
  iban: 'DE89370400440532013000',
  bic: 'DEUTDEFF',
};
const EMPTY: Extras = { managingDirector: '', court: '', registerNumber: '', iban: '', bic: '' };

beforeEach(() => {
  legalState.trigger = vi.fn(() => ({ unwrap: () => Promise.resolve({}) }));
  legalState.acceptPrivacy = vi.fn(() => ({ unwrap: () => Promise.resolve({}) }));
  legalState.preview = {
    templateVersion: '3', isDraft: false, available: true,
    sections: { de: [{ heading: 'Überschrift', paragraphs: ['Absatz'] }], en: [{ heading: 'Generated heading', paragraphs: ['Generated paragraph'] }] },
  };
  legalState.acceptTerms = vi.fn(() => ({ unwrap: () => Promise.resolve({}) }));
  legalState.termsDoc = { version: 'T2', text: { en: 'Platform terms body', de: 'AGB Text' }, publishedAt: '', publishedBy: '' };
  legalState.erase = vi.fn(() => ({ unwrap: () => Promise.resolve({ anonymisedOrderCount: 2 }) }));
});

afterEach(() => {
  langState.current = 'en';
  shopAddressState.current = {};
  cleanup();
});

function renderPage(extras: Extras | null, entry = '/shops/s1/legal?section=invoiceExtras', over: Record<string, unknown> = {}) {
  legalState.current = legalFixture(extras, over);
  render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="/shops/:shopId/legal" element={<LegalPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

const input = (key: string) => screen.getByLabelText(`legal.f2.${key}`) as HTMLInputElement;

describe('LegalPage invoice extras card', () => {
  it('renders as its own section reachable from the nav', () => {
    renderPage(null);
    expect(screen.getByRole('heading', { name: 'legal.invoiceExtrasTitle' })).toBeTruthy();
    expect(screen.getByRole('button', { name: /legal\.sections\.invoiceExtras/ }).getAttribute('aria-current')).toBe('page');
  });

  it('saves invoice extras with all fields filled', async () => {
    renderPage(null);
    for (const [key, v] of Object.entries(FILLED)) fireEvent.change(input(key), { target: { value: v } });
    fireEvent.click(screen.getByRole('button', { name: 'legal.invoiceExtrasSave' }));

    await waitFor(() => expect(legalState.trigger).toHaveBeenCalledTimes(1));
    expect(legalState.trigger).toHaveBeenCalledWith({ shopId: 's1', body: { invoiceLegalExtras: FILLED } });
  });

  it('saves invoice extras with all fields left empty', async () => {
    renderPage(null);
    const save = screen.getByRole('button', { name: 'legal.invoiceExtrasSave' }) as HTMLButtonElement;
    expect(save.disabled).toBe(false);
    expect(screen.queryByText('legal.ibanFormatHint')).toBeNull();
    expect(screen.queryByText('legal.bicFormatHint')).toBeNull();
    fireEvent.click(save);

    await waitFor(() => expect(legalState.trigger).toHaveBeenCalledTimes(1));
    expect(legalState.trigger).toHaveBeenCalledWith({ shopId: 's1', body: { invoiceLegalExtras: EMPTY } });
  });

  it('displays previously saved invoice extras', () => {
    renderPage(FILLED);
    for (const [key, v] of Object.entries(FILLED)) expect(input(key).value).toBe(v);
  });

  it('warns about a malformed IBAN without blocking save', async () => {
    renderPage(null);
    expect(input('iban').getAttribute('aria-invalid')).toBeNull();
    fireEvent.change(input('iban'), { target: { value: 'not-an-iban' } });

    const hint = screen.getByText('legal.ibanFormatHint');
    expect(hint.id).toBe('iban-hint-error');
    expect(input('iban').getAttribute('aria-invalid')).toBe('true');
    expect(input('iban').getAttribute('aria-describedby')).toBe('iban-hint-error');
    expect(screen.queryByText('legal.bicFormatHint')).toBeNull();

    const save = screen.getByRole('button', { name: 'legal.invoiceExtrasSave' }) as HTMLButtonElement;
    expect(save.disabled).toBe(false);
    fireEvent.click(save);
    await waitFor(() => expect(legalState.trigger).toHaveBeenCalledTimes(1));
    expect(legalState.trigger).toHaveBeenCalledWith({
      shopId: 's1',
      body: { invoiceLegalExtras: { ...EMPTY, iban: 'not-an-iban' } },
    });
  });

  it('accepts a spaced IBAN and warns on a malformed BIC with its own hint id', () => {
    renderPage(null);
    fireEvent.change(input('iban'), { target: { value: 'DE89 3704 0044 0532 0130 00' } });
    expect(input('iban').getAttribute('aria-invalid')).toBeNull();

    fireEvent.change(input('bic'), { target: { value: 'xx' } });
    expect(screen.getByText('legal.bicFormatHint').id).toBe('bic-hint-error');
    expect(input('bic').getAttribute('aria-describedby')).toBe('bic-hint-error');
  });
});

describe('LegalPage shell', () => {
  it('shows the go-live summary with clickable missing items that switch section', () => {
    renderPage(null, '/shops/s1/legal', { completeness: { dpa: true, impressum: false, terms: true, withdrawal: true, privacyNotice: false } });
    expect(screen.getByText('legal.summary.title|3/5')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'legal.dpaTitle' })).toBeTruthy();
    const link = screen.getByRole('button', { name: /legal\.sections\.impressum: legal\.status\.impressumMissing/ });
    fireEvent.click(link);
    expect(screen.getByRole('heading', { name: 'legal.impressumTitle' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'legal.dpaTitle' })).toBeNull();
  });

  it('shows Ready when everything required is complete', () => {
    renderPage(null, '/shops/s1/legal', { completeness: { dpa: true, impressum: true, terms: true, withdrawal: true, privacyNotice: true } });
    expect(screen.getByText('legal.summary.ready')).toBeTruthy();
  });

  it('honours ?section= and falls back to dpa for unknown values', () => {
    renderPage(null, '/shops/s1/legal?section=impressum');
    expect(screen.getByRole('heading', { name: 'legal.impressumTitle' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'legal.dpaTitle' })).toBeNull();
    cleanup();
    renderPage(null, '/shops/s1/legal?section=bogus');
    expect(screen.getByRole('heading', { name: 'legal.dpaTitle' })).toBeTruthy();
  });

  it('nav status lines: invoice extras never flagged even with empty iban', () => {
    renderPage(EMPTY, '/shops/s1/legal');
    const nav = screen.getByRole('navigation', { name: 'legal.navLabel' });
    expect(nav.textContent).toContain('legal.status.invoiceOptionalNotSet');
    expect(nav.textContent).toContain('legal.status.dpaNotAccepted');
    expect(nav.textContent).toContain('legal.status.missing');
    expect(nav.textContent).toContain('legal.status.privacyNeedsAttention');
  });

  it('shows the three group headings once each, in order, and not as buttons', () => {
    renderPage(EMPTY, '/shops/s1/legal');
    const nav = screen.getByRole('navigation', { name: 'legal.navLabel' });
    const headings = within(nav).getAllByRole('heading').map((h) => h.textContent);
    expect(headings).toEqual(['legal.groups.platform|legal.platformFallbackName', 'legal.groups.customerFacing', 'legal.groups.other']);
    expect(within(nav).queryAllByRole('button')).toHaveLength(8);
  });

  it('uses the real platform name in the first group heading', () => {
    platformState.data = { platformName: 'Acme Platform', subProcessors: [] };
    try {
      renderPage(EMPTY, '/shops/s1/legal');
      const nav = screen.getByRole('navigation', { name: 'legal.navLabel' });
      expect(within(nav).getAllByRole('heading')[0].textContent).toBe('legal.groups.platform|Acme Platform');
    } finally {
      platformState.data = undefined;
    }
  });

  it('nav status lines for complete states', () => {
    renderPage(FILLED, '/shops/s1/legal', { completeness: { dpa: true, impressum: true, terms: true, withdrawal: true, privacyNotice: true } });
    const nav = screen.getByRole('navigation', { name: 'legal.navLabel' });
    expect(nav.textContent).toContain('legal.status.invoiceIbanSet');
    expect(nav.textContent).not.toContain('legal.status.missing');
  });
});

describe('LegalPage erase flow', () => {
  const open = () => {
    renderPage(null, '/shops/s1/legal?section=data');
    fireEvent.change(screen.getByLabelText('legal.eraseEmail'), { target: { value: 'Jane@Example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'legal.eraseButton' }));
  };

  it('requires typing the email, case-insensitively, and never uses window.confirm', async () => {
    const confirmSpy = vi.spyOn(window, 'confirm');
    open();
    expect(legalState.erase).not.toHaveBeenCalled();
    const confirmBtn = screen.getByRole('button', { name: 'legal.eraseConfirmButton' }) as HTMLButtonElement;
    const typed = screen.getByLabelText('legal.eraseTypeToConfirm|Jane@Example.com');
    expect(confirmBtn.disabled).toBe(true);
    fireEvent.change(typed, { target: { value: 'other@example.com' } });
    expect(confirmBtn.disabled).toBe(true);
    fireEvent.change(typed, { target: { value: 'jane@example.com' } });
    expect(confirmBtn.disabled).toBe(false);
    fireEvent.click(confirmBtn);
    await waitFor(() => expect(legalState.erase).toHaveBeenCalledWith({ shopId: 's1', email: 'Jane@Example.com' }));
    expect(confirmSpy).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole('button', { name: 'legal.eraseConfirmButton' })).toBeNull());
    confirmSpy.mockRestore();
  });

  it('cancel closes the panel without erasing', () => {
    open();
    fireEvent.click(screen.getByRole('button', { name: 'legal.eraseCancel' }));
    expect(screen.queryByRole('button', { name: 'legal.eraseConfirmButton' })).toBeNull();
    expect(legalState.erase).not.toHaveBeenCalled();
  });
});

describe('LegalPage impressum country default', () => {
  const country = () => screen.getByLabelText(/^legal\.f\.country/) as HTMLInputElement;

  it('prefills the localized country name (Deutschland) for a German admin with no saved impressum', () => {
    langState.current = 'de';
    renderPage(null, '/shops/s1/legal?section=impressum');
    expect(country().value).toBe('Deutschland');
  });

  it('prefills the English name for an English admin', () => {
    renderPage(null, '/shops/s1/legal?section=impressum');
    expect(country().value).toBe('Germany');
  });

  it('keeps a saved impressum country verbatim', () => {
    langState.current = 'de';
    const saved = { legalName: 'X', legalForm: 'sole_trader', representatives: 'Y', street: 's', postcode: '1', city: 'c', country: 'Germany', phone: '', email: '', registerCourt: '', registerNumber: '', vatId: '', supervisoryAuthority: '' };
    renderPage(null, '/shops/s1/legal?section=impressum', { impressum: saved });
    expect(country().value).toBe('Germany');
  });
});

describe('LegalPage impressum required fields', () => {
  const URL = '/shops/s1/legal?section=impressum';
  const field = (key: string) => screen.getByLabelText(new RegExp(`^legal\\.f\\.${key}( \\*)?$`)) as HTMLInputElement;
  const isRequired = (key: string) => field(key).getAttribute('aria-required') === 'true' && field(key).required;
  const BASE = ['legalName', 'street', 'postcode', 'city', 'country', 'phone', 'email'];
  const saved = (legalForm: string) => ({ legalName: 'X', legalForm, representatives: '', street: 's', postcode: '1', city: 'c', country: 'DE', phone: '', email: '', registerCourt: '', registerNumber: '', vatId: '', supervisoryAuthority: '' });
  const expectRequired = (required: string[]) => {
    for (const k of [...BASE, 'representatives', 'registerCourt', 'registerNumber', 'vatId', 'supervisoryAuthority']) {
      expect(isRequired(k), k).toBe(BASE.includes(k) || required.includes(k));
    }
  };

  it('sole_trader: only base fields required; optional fields still rendered', () => {
    renderPage(null, URL, { impressum: saved('sole_trader') });
    expectRequired([]);
    expect(field('vatId')).toBeTruthy();
    expect(field('supervisoryAuthority')).toBeTruthy();
  });

  it('gbr requires representatives only', () => {
    renderPage(null, URL, { impressum: saved('gbr') });
    expectRequired(['representatives']);
  });

  it('ek requires register fields only', () => {
    renderPage(null, URL, { impressum: saved('ek') });
    expectRequired(['registerCourt', 'registerNumber']);
  });

  it.each(['gmbh', 'ug', 'ohg', 'kg'])('%s requires representatives and register', (f) => {
    renderPage(null, URL, { impressum: saved(f) });
    expectRequired(['representatives', 'registerCourt', 'registerNumber']);
  });

  it('shows a non-colour asterisk marker on required labels only', () => {
    renderPage(null, URL, { impressum: saved('sole_trader') });
    expect(screen.getByText('legal.f.street', { exact: false }).textContent).toContain('*');
    expect(screen.getByText('legal.f.vatId', { exact: false }).textContent).not.toContain('*');
  });

  it('live-updates required markers when the legal form changes', () => {
    renderPage(null, URL, { impressum: saved('sole_trader') });
    expectRequired([]);
    fireEvent.change(screen.getByLabelText('legal.f.legalForm'), { target: { value: 'gmbh' } });
    expectRequired(['representatives', 'registerCourt', 'registerNumber']);
    fireEvent.change(screen.getByLabelText('legal.f.legalForm'), { target: { value: 'ek' } });
    expectRequired(['registerCourt', 'registerNumber']);
  });

  it('always shows the tax-or-VAT note', () => {
    renderPage(null, URL, { impressum: saved('sole_trader') });
    expect(screen.getByText('legal.taxOrVatRequired')).toBeTruthy();
    fireEvent.change(field('vatId'), { target: { value: 'DE123' } });
    expect(screen.getByText('legal.taxOrVatRequired')).toBeTruthy();
    expect(screen.getByText('legal.vatIdOrTaxHint')).toBeTruthy();
  });

  it('prefilled-not-saved: shows notice and lists only genuinely empty fields as missing', () => {
    shopAddressState.current = { street: 'Main 1', postcode: '10115', city: 'Berlin' };
    renderPage(null, URL, { missingImpressumFields: ['street', 'postcode', 'city', 'country', 'phone'] });
    expect(screen.getByText('legal.impressumAddressPrefilled')).toBeTruthy();
    expect(screen.getByText('legal.impressumMissing|legal.f.phone')).toBeTruthy();
  });

  it('no prefilled notice once an impressum is saved', () => {
    shopAddressState.current = { street: 'Main 1', postcode: '10115', city: 'Berlin' };
    renderPage(null, URL, { impressum: saved('sole_trader'), missingImpressumFields: ['phone'] });
    expect(screen.queryByText('legal.impressumAddressPrefilled')).toBeNull();
    expect(screen.getByText('legal.impressumMissing|legal.f.phone')).toBeTruthy();
  });
});

describe('LegalPage privacy notice agreement', () => {
  const ready = { completeness: { dpa: true, impressum: true, terms: true, withdrawal: true, privacyNotice: false }, platformIdentityComplete: true };
  const open = (over: Record<string, unknown> = {}) => renderPage(null, '/shops/s1/legal?section=privacy', { ...ready, ...over });
  const acceptedAt = (version: string) => ({ version, acceptedAt: '2026-01-05T10:00:00Z', acceptedByUserId: 'u1', shopNameAtAcceptance: 'Test Shop' });

  it('hides the warning box until impressum and platform identity are complete', () => {
    open({ completeness: { ...ready.completeness, impressum: false } });
    expect(screen.queryByText('legal.privacyWarningTitle')).toBeNull();
    expect(screen.getByText('legal.privacyUnavailable')).toBeTruthy();
    cleanup();
    open({ platformIdentityComplete: false });
    expect(screen.queryByText('legal.privacyWarningTitle')).toBeNull();
    expect(screen.getByText('legal.privacyPlatformMissing')).toBeTruthy();
  });

  it('keeps the agree button disabled until the checkbox is ticked, then agrees to the current version', async () => {
    open();
    expect(screen.getByText('legal.privacyWarningTitle')).toBeTruthy();
    const btn = screen.getByRole('button', { name: 'legal.privacyAgreeButton' }) as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    fireEvent.click(screen.getByLabelText('legal.privacyAgreeCheckbox'));
    expect(btn.disabled).toBe(false);
    fireEvent.click(btn);
    await waitFor(() => expect(legalState.acceptPrivacy).toHaveBeenCalledWith({ shopId: 's1', version: '3' }));
  });

  it('shows the one-line agreement instead of the box once agreed to the current version', () => {
    open({
      privacyNotice: { currentVersion: '3', currentIsDraft: false, accepted: acceptedAt('3') },
      completeness: { ...ready.completeness, privacyNotice: true },
    });
    expect(screen.getByText('legal.privacyAgreedOn')).toBeTruthy();
    expect(screen.queryByText('legal.privacyWarningTitle')).toBeNull();
    expect(screen.queryByLabelText('legal.privacyAgreeCheckbox')).toBeNull();
  });

  it('shows the box again when the agreed version is stale', () => {
    open({ privacyNotice: { currentVersion: '3', currentIsDraft: false, accepted: acceptedAt('2') } });
    expect(screen.getByText('legal.privacyWarningTitle')).toBeTruthy();
  });

  it('badges the privacy section with the same short wording as the menu when it needs agreement', () => {
    open();
    expect(within(document.getElementById('privacy') as HTMLElement).getByText('legal.status.privacyNotAccepted')).toBeTruthy();
    cleanup();
    open({ completeness: { ...ready.completeness, impressum: false } });
    const section = within(document.getElementById('privacy') as HTMLElement);
    expect(section.getByText('legal.incomplete')).toBeTruthy();
    expect(section.queryByText('legal.status.privacyNotAccepted')).toBeNull();
    cleanup();
    open({
      privacyNotice: { currentVersion: '3', currentIsDraft: false, accepted: acceptedAt('3') },
      completeness: { ...ready.completeness, privacyNotice: true },
    });
    expect(within(document.getElementById('privacy') as HTMLElement).getByText('legal.complete')).toBeTruthy();
  });

  it('hides the draft badge when the current privacy notice is not a draft', () => {
    open();
    expect(within(document.getElementById('privacy') as HTMLElement).queryByText('legal.draftBadge')).toBeNull();
  });

  it('shows the draft badge when the current privacy notice is a draft', () => {
    open({ privacyNotice: { currentVersion: '3', currentIsDraft: true, accepted: null } });
    expect(within(document.getElementById('privacy') as HTMLElement).getByText('legal.draftBadge')).toBeTruthy();
  });

  it('shows a read-only message to non-owners', () => {
    open({ callerIsOwner: false });
    expect(screen.getByText('legal.privacyOwnerOnly')).toBeTruthy();
    expect(screen.queryByLabelText('legal.privacyAgreeCheckbox')).toBeNull();
    expect(screen.queryByRole('button', { name: 'legal.privacyAgreeButton' })).toBeNull();
  });

  it('shows the generated notice immediately and keeps it after agreeing', () => {
    open();
    expect(screen.getByText('Generated heading')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'legal.privacyRead' })).toBeNull();
    cleanup();
    open({
      privacyNotice: { currentVersion: '3', currentIsDraft: false, accepted: acceptedAt('3') },
      completeness: { ...ready.completeness, privacyNotice: true },
    });
    expect(screen.getByText('legal.privacyAgreedOn')).toBeTruthy();
    expect(screen.getByText('Generated heading')).toBeTruthy();
  });

  it('puts the agree controls after the notice text', () => {
    open();
    const notice = screen.getByText('Generated heading');
    const title = screen.getByText('legal.privacyWarningTitle');
    expect(notice.compareDocumentPosition(title) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});

describe('LegalPage privacy addition confirm tick', () => {
  const ready = { completeness: { dpa: true, impressum: true, terms: true, withdrawal: true, privacyNotice: false }, platformIdentityComplete: true };
  const open = () => renderPage(null, '/shops/s1/legal?section=privacy', { ...ready, privacyAddition: { text: 'Old', revision: 1, updatedAt: '2026-01-01T00:00:00Z' } });
  const box = () => screen.getByLabelText('legal.privacyAddition') as HTMLTextAreaElement;
  const save = () => within(document.getElementById('privacy') as HTMLElement).getByRole('button', { name: 'legal.textSave' }) as HTMLButtonElement;
  const tick = () => screen.queryByLabelText('legal.privacyAdditionConfirm') as HTMLInputElement | null;

  it('shows no tick and keeps Save enabled when untouched', () => {
    open();
    expect(tick()).toBeNull();
    expect(save().disabled).toBe(false);
  });

  it('requires the tick after typing, then saves', async () => {
    open();
    fireEvent.change(box(), { target: { value: 'CCTV in the shop' } });
    expect(tick()).toBeTruthy();
    expect(save().disabled).toBe(true);
    fireEvent.click(tick() as HTMLInputElement);
    expect(save().disabled).toBe(false);
    fireEvent.click(save());
    await waitFor(() => expect(legalState.trigger).toHaveBeenCalledWith({ shopId: 's1', body: { privacyAddition: 'CCTV in the shop' } }));
  });

  it('unticks again after a further edit', () => {
    open();
    fireEvent.change(box(), { target: { value: 'One' } });
    fireEvent.click(tick() as HTMLInputElement);
    expect(tick()?.checked).toBe(true);
    fireEvent.change(box(), { target: { value: 'One two' } });
    expect(tick()?.checked).toBe(false);
    expect(save().disabled).toBe(true);
  });

  it('does not require the tick when the box is cleared', () => {
    open();
    fireEvent.change(box(), { target: { value: '' } });
    expect(tick()).toBeNull();
    expect(save().disabled).toBe(false);
  });
});

describe('LegalPage dpa card badge', () => {
  const url = '/shops/s1/legal?section=dpa';
  const acc = (version: string) => ({ version, acceptedAt: '2026-01-01T00:00:00Z', acceptedByUserId: 'u', shopNameAtAcceptance: 'S' });
  const badge = () => within(document.getElementById('dpa') as HTMLElement);

  it('says "needs acceptance" when never accepted', () => {
    renderPage(null, url);
    expect(badge().getByText('legal.status.dpaNeedsAcceptance')).toBeTruthy();
    expect(badge().queryByText('legal.incomplete')).toBeNull();
  });

  it('says "needs acceptance" when a newer version exists', () => {
    renderPage(null, url, {
      dpa: { currentVersion: '2', currentIsDraft: false, accepted: acc('1') },
      completeness: { dpa: false, impressum: true, terms: true, withdrawal: true, privacyNotice: true },
    });
    expect(badge().getByText('legal.status.dpaNeedsAcceptance')).toBeTruthy();
  });

  it('says complete once the current version is accepted', () => {
    renderPage(null, url, {
      dpa: { currentVersion: '2', currentIsDraft: false, accepted: acc('2') },
      completeness: { dpa: true, impressum: true, terms: true, withdrawal: true, privacyNotice: true },
    });
    expect(badge().getByText('legal.complete')).toBeTruthy();
    expect(badge().queryByText('legal.status.dpaNeedsAcceptance')).toBeNull();
  });
});

describe('LegalPage platform terms card', () => {
  const url = '/shops/s1/legal?section=platformTerms';
  const heading = () => screen.queryByRole('heading', { name: 'legal.platformTermsTitle' });

  it('shows only "nothing published" and no controls when nothing is published', () => {
    renderPage(null, url);
    expect(heading()).toBeTruthy();
    expect(screen.getByText('legal.platformTermsNone')).toBeTruthy();
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(screen.queryByRole('button', { name: 'legal.platformTermsRead' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'legal.platformTermsAccept' })).toBeNull();
  });

  it('badges the section neutral "nothing published", not Complete, when nothing is published', () => {
    renderPage(null, url);
    const section = within(document.getElementById('platformTerms') as HTMLElement);
    const badge = section.getByText('legal.status.platformTermsNone');
    expect(badge.className).toContain(badgeClass.neutral);
    expect(badge.className).not.toContain(badgeClass.good);
    expect(section.queryByText('legal.complete')).toBeNull();
  });

  it('keeps good/warn badges when a version is published (tone omitted)', () => {
    renderPage(null, url, {
      platformTerms: { currentVersion: 'T2', accepted: null },
      completeness: { dpa: true, impressum: true, terms: true, withdrawal: true, privacyNotice: true, platformTermsAccepted: false },
    });
    const section = within(document.getElementById('platformTerms') as HTMLElement);
    expect(section.getByText('legal.status.platformTermsNeedsAcceptance').className).toContain(badgeClass.warn);
    cleanup();
    renderPage(null, url, {
      platformTerms: { currentVersion: 'T2', accepted: { version: 'T2', acceptedAt: '2026-01-01T00:00:00Z', acceptedByUserId: 'u', shopNameAtAcceptance: 'S' } },
      completeness: { dpa: true, impressum: true, terms: true, withdrawal: true, privacyNotice: true, platformTermsAccepted: true },
    });
    expect(within(document.getElementById('platformTerms') as HTMLElement).getByText('legal.complete').className).toContain(badgeClass.good);
  });

  it('does not count platform terms in the go-live total while nothing is published', () => {
    renderPage(null, '/shops/s1/legal', { completeness: { dpa: true, impressum: true, terms: true, withdrawal: true, privacyNotice: false, platformTermsAccepted: true } });
    expect(screen.getByText('legal.summary.title|4/5')).toBeTruthy();
  });

  it('lets the owner read, confirm and accept an unaccepted version', async () => {
    renderPage(null, url, {
      platformTerms: { currentVersion: 'T2', accepted: null },
      completeness: { dpa: true, impressum: true, terms: true, withdrawal: true, privacyNotice: true, platformTermsAccepted: false },
    });
    const accept = screen.getByRole('button', { name: 'legal.platformTermsAccept' }) as HTMLButtonElement;
    expect(accept.disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'legal.platformTermsRead' }));
    expect(screen.getByText('Platform terms body')).toBeTruthy();
    fireEvent.click(screen.getByRole('checkbox'));
    expect(accept.disabled).toBe(false);
    fireEvent.click(accept);
    await waitFor(() => expect(legalState.acceptTerms).toHaveBeenCalledWith({ shopId: 's1', version: 'T2' }));
  });

  it('stays readable but has no accept controls once accepted', () => {
    renderPage(null, url, {
      platformTerms: { currentVersion: 'T2', accepted: { version: 'T2', acceptedAt: '2026-01-01T00:00:00Z', acceptedByUserId: 'u', shopNameAtAcceptance: 'S' } },
      completeness: { dpa: true, impressum: true, terms: true, withdrawal: true, privacyNotice: true, platformTermsAccepted: true },
    });
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(screen.queryByRole('button', { name: 'legal.platformTermsAccept' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'legal.platformTermsRead' }));
    expect(screen.getByText('Platform terms body')).toBeTruthy();
  });

  it('shows non-owners a read-only line', () => {
    renderPage(null, url, {
      callerIsOwner: false,
      platformTerms: { currentVersion: 'T2', accepted: null },
      completeness: { dpa: true, impressum: true, terms: true, withdrawal: true, privacyNotice: true, platformTermsAccepted: false },
    });
    expect(screen.getByText('legal.platformTermsOwnerOnly')).toBeTruthy();
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(screen.queryByRole('button', { name: 'legal.platformTermsAccept' })).toBeNull();
  });
});

// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { RouterProvider, createMemoryRouter, useLocation } from 'react-router-dom';
import { ShopSettingsPage } from './ShopSettingsPage';
import en from '../../public/locales/en/common.json';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) => {
      const v = key.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown>)?.[k], en);
      return typeof v === 'string' ? v.replace(/\{\{(\w+)\}\}/g, (_, k) => String(opts?.[k])) : key;
    },
    i18n: { language: h.lang },
  }),
}));
vi.mock('../contexts/ToastContext', () => ({ useToast: () => ({ success: h.toastSuccess, error: vi.fn() }) }));
vi.mock('../features/menu/useShopReferenceLists', () => ({ useShopReferenceLists: () => ({ refs: undefined }) }));
vi.mock('../features/layout/usePageTitle', () => ({ usePageTitle: () => undefined }));
vi.mock('qrcode.react', () => ({ QRCodeCanvas: () => <canvas data-testid="qr" /> }));

const shop = {
  id: 's1',
  name: 'Pasta Place',
  slug: 'pasta',
  isPaused: false,
  callerRole: 'owner',
  callerPermissions: ['manage_shop'],
  openingHours: { mon: [{ open: '09:00', close: '17:00' }], tue: [{ open: '09:00', close: '17:00' }] },
};
const h = vi.hoisted(() => ({ toastSuccess: vi.fn(), logoUrl: null as unknown as ReturnType<typeof vi.fn>, setLogo: null as unknown as ReturnType<typeof vi.fn>, refetch: () => {}, lang: 'en', library: [] as unknown[], shop: null as unknown, updateShop: null as unknown as ReturnType<typeof vi.fn>, requestAddress: null as unknown as ReturnType<typeof vi.fn>, rejectAddress: null as unknown as ReturnType<typeof vi.fn> }));
vi.mock('../services/api', () => {
  const mut = () => [vi.fn(), { isLoading: false }];
  return {
    useGetShopByIdQuery: () => ({ data: h.shop, isLoading: false, isError: false, refetch: () => h.refetch() }),
    useUpdateShopMutation: () => [h.updateShop, { isLoading: false }],
    useGenerateShopLogoUploadUrlMutation: () => [h.logoUrl, { isLoading: false }],
    useSetShopLogoMutation: () => [h.setLogo, { isLoading: false }],
    useRemoveShopLogoMutation: mut,
    useGenerateShopCoverImageUploadUrlMutation: mut,
    useSetShopCoverImageMutation: mut,
    useRemoveShopCoverImageMutation: mut,
    useExecuteListCoverImageLibraryForShopQuery: () => ({ data: { images: h.library }, isLoading: false, isError: false, refetch: vi.fn() }),
    useExecuteUseLibraryCoverImageForShopMutation: mut,
    useRequestShopNameChangeMutation: mut,
    useRejectShopNameChangeMutation: mut,
    useRequestShopAddressChangeMutation: () => [h.requestAddress, { isLoading: false }],
    useRejectShopAddressChangeMutation: () => [h.rejectAddress, { isLoading: false }],
    useDeleteShopMutation: mut,
    useGetPlatformSupportEmailQuery: () => ({ data: { supportEmail: '' } }),
  };
});

// The cards have their own tests and API hooks; here they only mark where they render.
vi.mock('../components/shop/ShopStatusCard', () => ({ ShopStatusCard: () => <section data-testid="card-status" /> }));
vi.mock('../components/shop/PaymentsCard', () => ({ PaymentsCard: () => <section data-testid="card-payments" /> }));
vi.mock('../components/shop/OrderAlertsCard', () => ({
  OrderAlertsCard: ({ onDirtyChange }: { onDirtyChange: (d: boolean) => void }) => (
    <section data-testid="card-alerts">
      <button onClick={() => onDirtyChange(true)}>make-alerts-dirty</button>
      <button onClick={() => onDirtyChange(false)}>make-alerts-clean</button>
    </section>
  ),
}));
vi.mock('../components/shop/AutoAcceptCard', () => ({ AutoAcceptCard: () => <section data-testid="card-autoaccept" /> }));
vi.mock('../components/shop/KitchenTimingCard', () => ({ KitchenTimingCard: () => <section data-testid="card-kitchen" /> }));
vi.mock('../components/shop/DeliveryCard', () => ({ DeliveryCard: () => <section data-testid="card-delivery" /> }));
vi.mock('../components/shop/ClosuresCard', () => ({ ClosuresCard: () => <section data-testid="card-closures" /> }));
vi.mock('../components/shop/ScheduledOrdersCard', () => ({ ScheduledOrdersCard: () => <section data-testid="card-scheduled" /> }));
vi.mock('../components/shop/DineInCard', () => ({ DineInCard: () => <section data-testid="card-dinein" /> }));

function Where() {
  const loc = useLocation();
  return <output data-testid="where">{loc.search}</output>;
}
const renderAt = (url: string) => {
  const router = createMemoryRouter(
    [
      { path: '/shops/:shopId/settings', element: <><ShopSettingsPage /><Where /></> },
      { path: '/elsewhere', element: <p>elsewhere</p> },
    ],
    { initialEntries: [url] },
  );
  render(<RouterProvider router={router} />);
  return router;
};
const nav = () => within(screen.getByRole('navigation', { name: en.shops.settingsPage.navLabel }));

beforeEach(() => {
  h.shop = shop;
  h.lang = 'en';
  h.library = [];
  h.updateShop = vi.fn(() => ({ unwrap: () => Promise.resolve({}) }));
  h.refetch = () => {};
  h.toastSuccess = vi.fn();
  h.logoUrl = vi.fn(() => ({ unwrap: () => Promise.resolve({ uploadUrl: 'https://blob/u', imageId: 'i1', blobUrl: 'https://blob/b' }) }));
  h.setLogo = vi.fn(() => ({ unwrap: () => Promise.resolve({}) }));
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({ ok: true })));
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('ShopSettingsPage sections', () => {
  it('renders seven nav items with status lines and marks the active one', () => {
    renderAt('/shops/s1/settings');
    expect(nav().getAllByRole('button')).toHaveLength(7);
    expect(nav().getByRole('button', { name: /Shop status/ }).getAttribute('aria-current')).toBe('page');
    expect(nav().getByText('2 of 7 days open')).toBeTruthy();
    expect(nav().getByText('Pasta Place · /pasta')).toBeTruthy();
  });

  it('shows only the selected section and writes it to the URL', () => {
    renderAt('/shops/s1/settings');
    expect(screen.getByTestId('card-status')).toBeTruthy();
    expect(screen.queryByTestId('card-alerts')).toBeNull();
    fireEvent.click(nav().getByRole('button', { name: /^Orders/ }));
    expect(screen.queryByTestId('card-status')).toBeNull();
    expect(screen.getByTestId('card-alerts')).toBeTruthy();
    expect(screen.getByTestId('where').textContent).toBe('?section=orders');
  });

  it('restores the section from the URL, and ignores an unknown one', () => {
    renderAt('/shops/s1/settings?section=hours');
    expect(screen.getByTestId('card-closures')).toBeTruthy();
    expect(screen.queryByTestId('card-status')).toBeNull();
    cleanup();
    renderAt('/shops/s1/settings?section=bogus');
    expect(screen.getByTestId('card-status')).toBeTruthy();
  });

  it('keeps every card reachable across the sections', () => {
    const seen: Record<string, string[]> = {
      status: ['card-status'],
      details: ['qr'],
      hours: ['card-closures'],
      orders: ['card-alerts', 'card-autoaccept', 'card-kitchen', 'card-scheduled', 'card-delivery', 'card-dinein'],
      pay: ['card-payments'],
    };
    for (const [key, ids] of Object.entries(seen)) {
      renderAt(`/shops/s1/settings?section=${key}`);
      for (const id of ids) expect(screen.getByTestId(id), `${key}/${id}`).toBeTruthy();
      cleanup();
    }
    const headings = (key: string, titles: string[]) => {
      renderAt(`/shops/s1/settings?section=${key}`);
      const h = screen.getAllByRole('heading', { level: 2 }).map((e) => e.textContent);
      for (const title of titles) expect(h.some((x) => x?.startsWith(title)), `${key}/${title}`).toBe(true);
      cleanup();
    };
    headings('status', [en.shops.settingsPage.storefrontLink]);
    headings('details', [en.shops.detailsTitle, en.shops.addressTitle, 'QR Code']);
    headings('look', [en.shops.logo, en.shops.coverImage, en.shops.accentTitle, en.shops.menuLanguagesTitle]);
    headings('hours', [en.shops.openingHours]);
    headings('pay', [en.shops.taxClassesTitle]);
  });

  describe('logo autosave', () => {
    const pick = () => {
      const input = screen.getByLabelText(en.shops.uploadLogoFile) as HTMLInputElement;
      fireEvent.change(input, { target: { files: [new File(['x'], 'logo.png', { type: 'image/png' })] } });
    };

    it('has no Upload Logo submit button', () => {
      renderAt('/shops/s1/settings?section=look');
      expect(screen.queryByRole('button', { name: /upload logo/i })).toBeNull();
    });

    it('saves at once when a file is chosen and toasts success', async () => {
      renderAt('/shops/s1/settings?section=look');
      pick();
      await waitFor(() => expect(h.setLogo).toHaveBeenCalled());
      expect(h.logoUrl).toHaveBeenCalledWith({ shopId: 's1', body: { contentType: 'image/png' } });
      await waitFor(() => expect(h.toastSuccess).toHaveBeenCalledWith(en.shops.logoSaved));
    });

    it('shows an error and no success toast when the upload fails', async () => {
      h.logoUrl = vi.fn(() => ({ unwrap: () => Promise.reject(new Error('boom')) }));
      renderAt('/shops/s1/settings?section=look');
      pick();
      expect(await screen.findByText(en.shops.failedToUploadLogo)).toBeTruthy();
      expect(h.toastSuccess).not.toHaveBeenCalled();
    });
  });

  it('hides "Choose from our images" when the library is empty', () => {
    renderAt('/shops/s1/settings?section=look');
    expect(screen.queryByRole('button', { name: en.shops.coverLibraryChoose })).toBeNull();
  });

  it('shows "Choose from our images" when the library has images and opens the gallery', () => {
    h.library = [{ id: 'a', name: 'Pasta', imageUrl: 'u', cardImageUrl: 'c', createdAt: '' }];
    renderAt('/shops/s1/settings?section=look');
    fireEvent.click(screen.getByRole('button', { name: en.shops.coverLibraryChoose }));
    expect(screen.getByRole('dialog', { name: en.shops.coverLibraryTitle })).toBeTruthy();
  });

  describe('cover preview', () => {
    const lookImg = () => screen.queryByRole('img', { name: en.shops.coverImage }) as HTMLImageElement | null;
    const branding = (over: Record<string, unknown>) => ({
      logoUrl: null,
      heroImageUrl: null,
      accentColor: null,
      defaultHeroImageUrl: 'https://cdn/default.jpg',
      defaultHeroCardImageUrl: 'https://cdn/default-card.jpg',
      ...over,
    });

    it('shows the platform default and a note when the shop has no own cover', () => {
      h.shop = { ...shop, branding: branding({}) };
      renderAt('/shops/s1/settings?section=look');
      expect(lookImg()?.src).toBe('https://cdn/default.jpg');
      expect(screen.getByText(en.shops.coverImageNote)).toBeTruthy();
      expect(screen.getByText(en.shops.coverDefaultLabel)).toBeTruthy();
      expect(within(screen.getByTestId('cover-preview')).queryByText(en.shops.coverDefaultLabel)).toBeNull();
      expect(screen.getByRole('button', { name: en.shops.addCoverPhoto })).toBeTruthy();
    });

    it('falls back to the bundled default photo, labelled, when there is no platform default either', () => {
      h.shop = { ...shop, branding: null };
      renderAt('/shops/s1/settings?section=look');
      expect(lookImg()?.getAttribute('src')).toBeTruthy();
      expect(screen.queryByText(en.shops.coverImagePlaceholder)).toBeNull();
      expect(screen.getByText(en.shops.coverDefaultLabel)).toBeTruthy();
      expect(screen.getByText(en.shops.coverImageNote)).toBeTruthy();
      expect(screen.getByRole('button', { name: en.shops.addCoverPhoto })).toBeTruthy();
    });

    it('offers "Replace photo" and no default label once the shop has its own cover', () => {
      h.shop = { ...shop, branding: branding({ heroImageUrl: 'https://cdn/own.jpg' }) };
      renderAt('/shops/s1/settings?section=look');
      expect(screen.getByRole('button', { name: en.shops.replaceCoverPhoto })).toBeTruthy();
      expect(screen.queryByText(en.shops.coverDefaultLabel)).toBeNull();
      expect(screen.getByText(en.shops.coverImageNoteOwn)).toBeTruthy();
      expect(screen.queryByText(en.shops.coverImageNote)).toBeNull();
    });

    it('offers "Add logo" with no logo and "Replace logo" with one', () => {
      h.shop = { ...shop, branding: branding({}) };
      renderAt('/shops/s1/settings?section=look');
      expect(screen.getByRole('button', { name: en.shops.addLogo })).toBeTruthy();
      cleanup();
      h.shop = { ...shop, branding: branding({ logoUrl: 'https://cdn/logo.png' }) };
      renderAt('/shops/s1/settings?section=look');
      expect(screen.getByRole('button', { name: en.shops.replaceLogo })).toBeTruthy();
    });

    describe('logo includes name tick', () => {
      const tick = () => screen.queryByRole('switch', { name: en.shops.logoIncludesNameTitle }) as HTMLElement | null;

      it('is absent when the shop has no logo', () => {
        h.shop = { ...shop, branding: branding({}) };
        renderAt('/shops/s1/settings?section=look');
        expect(tick()).toBeNull();
      });

      it('is present and off by default when there is a logo, and reflects a stored true', () => {
        h.shop = { ...shop, branding: branding({ logoUrl: 'https://cdn/logo.png' }) };
        renderAt('/shops/s1/settings?section=look');
        expect(tick()?.getAttribute('aria-checked')).toBe('false');
        cleanup();
        h.shop = { ...shop, branding: branding({ logoUrl: 'https://cdn/logo.png', logoIncludesName: true }) };
        renderAt('/shops/s1/settings?section=look');
        expect(tick()?.getAttribute('aria-checked')).toBe('true');
      });

      it('saves on toggle with the other branding fields unchanged, then toasts and refetches', async () => {
        const refetch = vi.fn();
        h.refetch = refetch;
        h.shop = {
          ...shop,
          branding: branding({ logoUrl: 'https://cdn/logo.png', heroImageUrl: 'https://cdn/own.jpg', accentColor: '#C2410C', showHero: false }),
        };
        renderAt('/shops/s1/settings?section=look');
        fireEvent.click(tick()!);
        await waitFor(() => expect(h.toastSuccess).toHaveBeenCalledWith(en.shops.logoIncludesNameSaved));
        expect(h.updateShop).toHaveBeenCalledWith({
          shopId: 's1',
          body: {
            branding: {
              logoUrl: 'https://cdn/logo.png',
              heroImageUrl: 'https://cdn/own.jpg',
              accentColor: '#C2410C',
              showHero: false,
              logoIncludesName: true,
            },
          },
        });
        expect(refetch).toHaveBeenCalled();
      });

      it('shows an inline error and no toast when the save fails', async () => {
        h.updateShop = vi.fn(() => ({ unwrap: () => Promise.reject(new Error('boom')) }));
        h.shop = { ...shop, branding: branding({ logoUrl: 'https://cdn/logo.png' }) };
        renderAt('/shops/s1/settings?section=look');
        fireEvent.click(tick()!);
        expect(await screen.findByText(en.shops.logoIncludesNameFailed)).toBeTruthy();
        expect(h.toastSuccess).not.toHaveBeenCalled();
      });
    });

    it('shows the own cover, with the own-photo note, even when a default exists', () => {
      h.shop = { ...shop, branding: branding({ heroImageUrl: 'https://cdn/own.jpg' }) };
      renderAt('/shops/s1/settings?section=look');
      expect(lookImg()?.src).toBe('https://cdn/own.jpg');
      expect(screen.getByText(en.shops.coverImageNoteOwn)).toBeTruthy();
      expect(screen.queryByText(en.shops.coverImageNote)).toBeNull();
    });

    it('accent hex input never carries w-full (would fight its narrow width)', () => {
      h.shop = { ...shop, branding: branding({}) };
      renderAt('/shops/s1/settings?section=look');
      const input = screen.getAllByLabelText(en.shops.accentTitle).find((e) => (e as HTMLInputElement).type === 'text')!;
      expect(input).toBeTruthy();
      expect(input.className.includes('w-full')).toBe(false);
    });
  });

  it('delete confirm in the danger zone needs the exact shop name', () => {
    renderAt('/shops/s1/settings?section=danger');
    fireEvent.click(screen.getByRole('button', { name: en.shops.deleteShop.open }));
    const dialog = screen.getByRole('dialog');
    const confirm = within(dialog).getByRole('button', { name: en.shops.deleteShop.confirm }) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
    const input = dialog.querySelector('input')!;
    fireEvent.change(input, { target: { value: 'pasta place' } });
    expect(confirm.disabled).toBe(true);
    fireEvent.change(input, { target: { value: 'Pasta Place' } });
    expect(confirm.disabled).toBe(false);
  });
});

describe('address card', () => {
  const fullAddress = { street: '1 Main St', city: 'London', state: '', postcode: 'N1 1AA', country: 'United Kingdom' };
  const withAddress = (extra: Record<string, unknown>) => {
    h.shop = { ...shop, countryCode: 'GB', address: fullAddress, ...extra };
  };
  const open = () => renderAt('/shops/s1/settings?section=details');
  const save = () => fireEvent.click(screen.getByRole('button', { name: en.shops.addressSave }));
  const input = (label: string) => screen.getByLabelText(label) as HTMLInputElement;

  it('always shows the country read-only, even before the address is locked', () => {
    open();
    expect(input(en.shops.addressCountry).disabled).toBe(true);
    expect(input(en.shops.addressStreet).disabled).toBe(false);
    expect(screen.getByText(en.shops.addressOneTimeNotice)).toBeTruthy();
  });

  it('shows the country localized for display but saves the stored English string', async () => {
    withAddress({ addressLocked: false, countryCode: 'DE', address: { ...fullAddress, state: 'Berlin', country: 'Germany' } });
    h.lang = 'de';
    open();
    expect(input(en.shops.addressCountry).value).toBe('Deutschland');
    cleanup();
    h.lang = 'en';
    open();
    expect(input(en.shops.addressCountry).value).toBe('Germany');
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    save();
    await waitFor(() => expect(h.updateShop).toHaveBeenCalledTimes(1));
    expect(JSON.stringify(h.updateShop.mock.calls[0])).toContain('"country":"Germany"');
  });

  it('falls back to the stored country for an unknown country code', () => {
    withAddress({ countryCode: 'GB' });
    h.lang = 'de';
    open();
    expect(input(en.shops.addressCountry).value).toBe('United Kingdom');
  });

  it('asks for confirmation before saving a complete address, and only saves when confirmed', async () => {
    withAddress({ addressLocked: false });
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    open();
    save();
    expect(confirm).toHaveBeenCalledWith(en.shops.addressConfirmLock);
    expect(h.updateShop).not.toHaveBeenCalled();
    confirm.mockReturnValue(true);
    save();
    await waitFor(() => expect(h.updateShop).toHaveBeenCalledTimes(1));
  });

  it('saves an incomplete address without the confirm prompt', async () => {
    withAddress({ addressLocked: false, address: { ...fullAddress, street: '' } });
    const confirm = vi.spyOn(window, 'confirm');
    open();
    save();
    await waitFor(() => expect(h.updateShop).toHaveBeenCalledTimes(1));
    expect(confirm).not.toHaveBeenCalled();
  });

  describe('locked address', () => {
    const ok = () => vi.fn(() => ({ unwrap: () => Promise.resolve({}) }));
    beforeEach(() => {
      h.requestAddress = ok();
      h.rejectAddress = ok();
    });
    const requestBtn = () => screen.getByRole('button', { name: en.shops.addressChangeRequest });

    it('renders plain text lines and a request button, no disabled inputs or support notice', () => {
      withAddress({ addressLocked: true, pendingAddressChange: null });
      open();
      expect(screen.getByText('1 Main St')).toBeTruthy();
      expect(screen.getByText('N1 1AA London')).toBeTruthy();
      expect(screen.getByText('United Kingdom')).toBeTruthy();
      expect(requestBtn()).toBeTruthy();
      expect(screen.queryByText(en.shops.addressLockedNotice)).toBeNull();
      expect(screen.queryByLabelText(en.shops.addressStreet)).toBeNull();
      expect(screen.queryByRole('button', { name: en.shops.addressSave })).toBeNull();
      expect(screen.queryByText(en.shops.addressOneTimeNotice)).toBeNull();
    });

    it('opens a draft form and submits the request with the right body', async () => {
      withAddress({ addressLocked: true, pendingAddressChange: null });
      open();
      fireEvent.click(requestBtn());
      expect(input(en.shops.addressCountry).disabled).toBe(true);
      fireEvent.change(input(en.shops.addressStreet), { target: { value: '2 High St' } });
      fireEvent.change(input(en.shops.addressPostcode), { target: { value: 'E1 6AN' } });
      fireEvent.change(input(en.shops.addressCity), { target: { value: 'Leeds' } });
      fireEvent.click(screen.getByRole('button', { name: en.shops.addressChangeSubmit }));
      await waitFor(() => expect(h.requestAddress).toHaveBeenCalledTimes(1));
      expect(h.requestAddress).toHaveBeenCalledWith({
        shopId: 's1',
        body: { street: '2 High St', city: 'Leeds', postcode: 'E1 6AN', country: 'United Kingdom' },
      });
    });

    it('does not submit an incomplete draft, and Cancel closes it', () => {
      withAddress({ addressLocked: true, pendingAddressChange: null });
      open();
      fireEvent.click(requestBtn());
      fireEvent.change(input(en.shops.addressStreet), { target: { value: '' } });
      fireEvent.click(screen.getByRole('button', { name: en.shops.addressChangeSubmit }));
      expect(h.requestAddress).not.toHaveBeenCalled();
      expect(screen.getByText(en.shops.addressChangeIncomplete)).toBeTruthy();
      fireEvent.click(screen.getByRole('button', { name: en.shops.detailsCancel }));
      expect(requestBtn()).toBeTruthy();
    });

    it('shows the pending banner with the requested address and cancels it', async () => {
      withAddress({
        addressLocked: true,
        pendingAddressChange: {
          requestedAddress: { street: '9 New Rd', city: 'York', postcode: 'Y1 1AA', country: 'United Kingdom' },
          requestedBy: 'u1',
          requestedAt: '2026-01-01T00:00:00Z',
        },
      });
      open();
      expect(screen.getByText(en.shops.addressChangePending)).toBeTruthy();
      expect(screen.getByText('9 New Rd')).toBeTruthy();
      expect(screen.getByText('Y1 1AA York')).toBeTruthy();
      expect(screen.queryByRole('button', { name: en.shops.addressChangeRequest })).toBeNull();
      fireEvent.click(screen.getByRole('button', { name: en.shops.addressChangeCancelRequest }));
      await waitFor(() => expect(h.rejectAddress).toHaveBeenCalledWith({ shopId: 's1' }));
    });

    it('leaves an unlocked address editable with a save button', () => {
      withAddress({ addressLocked: false });
      open();
      expect(input(en.shops.addressStreet).disabled).toBe(false);
      expect(screen.getByRole('button', { name: en.shops.addressSave })).toBeTruthy();
      expect(screen.queryByRole('button', { name: en.shops.addressChangeRequest })).toBeNull();
    });
  });

  it('shows the locked message when the server refuses with SHOP_ADDRESS_LOCKED', async () => {
    withAddress({ addressLocked: false });
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    h.updateShop = vi.fn(() => ({
      unwrap: () => Promise.reject({ status: 403, data: { code: 'SHOP_ADDRESS_LOCKED', error: 'locked' } }),
    }));
    open();
    save();
    expect(await screen.findByText(en.shops.addressLockedError)).toBeTruthy();
    expect(screen.queryByText(en.shops.addressFailedToSave)).toBeNull();
  });
});

describe('unsaved changes', () => {
  const NOT_SAVED = en.shops.notSavedYet;
  const street = () => screen.getByLabelText(en.shops.addressStreet) as HTMLInputElement;
  const withAddress = () => {
    h.shop = {
      ...shop,
      countryCode: 'GB',
      addressLocked: false,
      address: { street: '1 Main St', city: 'London', state: '', postcode: 'N1 1AA', country: 'United Kingdom' },
    };
  };
  const dirtyViaCard = () => {
    renderAt('/shops/s1/settings?section=orders');
    fireEvent.click(screen.getByText('make-alerts-dirty'));
  };

  it('shows "Not saved yet" for an edited address and hides it when typed back', () => {
    withAddress();
    renderAt('/shops/s1/settings?section=details');
    expect(screen.queryByText(NOT_SAVED)).toBeNull();
    fireEvent.change(street(), { target: { value: '2 Side St' } });
    expect(screen.getByText(NOT_SAVED)).toBeTruthy();
    fireEvent.change(street(), { target: { value: '1 Main St' } });
    expect(screen.queryByText(NOT_SAVED)).toBeNull();
  });

  it('hides the badge once the saved value comes back from the server', async () => {
    withAddress();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const router = renderAt('/shops/s1/settings?section=details');
    fireEvent.change(street(), { target: { value: '2 Side St' } });
    h.refetch = () => {
      h.shop = { ...(h.shop as object), address: { ...(h.shop as { address: object }).address, street: '2 Side St' } };
      // Navigating to the same page re-renders it, which re-reads the mocked query.
      void router.navigate('/shops/s1/settings?section=details&r=1', { replace: true });
    };
    fireEvent.click(screen.getByRole('button', { name: en.shops.addressSave }));
    await waitFor(() => expect(screen.queryByText(NOT_SAVED)).toBeNull());
  });

  it('shows the badge for the colour, language and hours sections too', () => {
    renderAt('/shops/s1/settings?section=look');
    expect(screen.queryByText(NOT_SAVED)).toBeNull();
    const boxes = screen.getAllByRole('checkbox') as HTMLInputElement[];
    const box = boxes.find((b) => b.closest('div')?.textContent?.includes(en.shops.languageName.de))!;
    fireEvent.click(box);
    expect(screen.getByText(NOT_SAVED)).toBeTruthy();
    fireEvent.click(box);
    expect(screen.queryByText(NOT_SAVED)).toBeNull();
  });

  it('registers one beforeunload handler and removes it on unmount', () => {
    const add = vi.spyOn(window, 'addEventListener');
    const remove = vi.spyOn(window, 'removeEventListener');
    renderAt('/shops/s1/settings');
    const added = add.mock.calls.filter(([type]) => type === 'beforeunload');
    expect(added).toHaveLength(1);
    cleanup();
    expect(remove.mock.calls.filter(([type]) => type === 'beforeunload').map((c) => c[1])).toEqual([added[0][1]]);
  });

  it('only blocks a reload while there are unsaved changes', () => {
    renderAt('/shops/s1/settings?section=orders');
    const fire = () => {
      const e = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(e);
      return e.defaultPrevented;
    };
    expect(fire()).toBe(false);
    fireEvent.click(screen.getByText('make-alerts-dirty'));
    expect(fire()).toBe(true);
    fireEvent.click(screen.getByText('make-alerts-clean'));
    expect(fire()).toBe(false);
  });

  it('asks before switching Settings tabs with unsaved changes, and only switches when confirmed', () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    dirtyViaCard();
    fireEvent.click(nav().getByRole('button', { name: /Shop status/ }));
    expect(confirm).toHaveBeenCalledWith(en.shops.unsavedChangesText);
    expect(screen.getByTestId('where').textContent).toBe('?section=orders');
    confirm.mockReturnValue(true);
    fireEvent.click(nav().getByRole('button', { name: /Shop status/ }));
    expect(screen.getByTestId('where').textContent).toBe('?section=status');
  });

  it('does not ask when switching tabs with nothing unsaved', () => {
    const confirm = vi.spyOn(window, 'confirm');
    renderAt('/shops/s1/settings');
    fireEvent.click(nav().getByRole('button', { name: /^Orders/ }));
    expect(confirm).not.toHaveBeenCalled();
  });

  it('lets in-app navigation through when nothing is unsaved', async () => {
    const router = renderAt('/shops/s1/settings');
    await act(() => router.navigate('/elsewhere'));
    expect(screen.getByText('elsewhere')).toBeTruthy();
  });

  it('blocks in-app navigation with a dialog; Stay keeps the page, Discard leaves', async () => {
    const router = renderAt('/shops/s1/settings?section=orders');
    fireEvent.click(screen.getByText('make-alerts-dirty'));
    await act(() => router.navigate('/elsewhere'));
    const dialog = screen.getByRole('dialog', { name: en.shops.unsavedChangesTitle });
    expect(within(dialog).getByText(en.shops.unsavedChangesText)).toBeTruthy();
    expect(router.state.location.pathname).toBe('/shops/s1/settings');

    fireEvent.click(within(dialog).getByRole('button', { name: en.shops.unsavedChangesStay }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(router.state.location.pathname).toBe('/shops/s1/settings');

    await act(() => router.navigate('/elsewhere'));
    fireEvent.click(screen.getByRole('button', { name: en.shops.unsavedChangesDiscard }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/elsewhere'));
    expect(screen.getByText('elsewhere')).toBeTruthy();
  });
});

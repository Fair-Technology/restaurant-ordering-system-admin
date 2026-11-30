import { useCallback, useEffect, useMemo, useState, useRef } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { useBlocker, useParams, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  useGetShopByIdQuery,
  useGenerateShopLogoUploadUrlMutation,
  useSetShopLogoMutation,
  useRemoveShopLogoMutation,
  useGenerateShopCoverImageUploadUrlMutation,
  useSetShopCoverImageMutation,
  useRemoveShopCoverImageMutation,
  useExecuteListCoverImageLibraryForShopQuery,
  useUpdateShopMutation,
  useRequestShopNameChangeMutation,
  useRejectShopNameChangeMutation,
  useRejectShopAddressChangeMutation,
  useRequestShopAddressChangeMutation,
} from '../services/api';
import { checkCoverImageFile, uploadCoverImage } from '../features/shops/coverImage';
import { COVER_IMAGE_RULE, isWrongSizeError } from '../features/images/imageRules';
import { ImageCropDialog } from '../components/ui/ImageCropDialog';
import { CoverImageLibraryDialog } from '../components/shop/CoverImageLibraryDialog';
import { MySwitch } from '../components/ui/MySwitch';
import { bannerShownOf, brandingWithBanner } from '../features/shops/bannerSwitch';
import { brandingWithLogoIncludesName, logoIncludesNameOf } from '../features/shops/logoIncludesName';
import { MyCard } from '../components/ui/MyCard';
import { PageHeader, Section } from '../components/layout/Page';
import { badgeClass } from '../components/layout/pageStyles';
import { SettingsSectionNav } from '../components/shop/SettingsSectionNav';
import { buildSettingsSections, parseSettingsSection, type SettingsSectionKey } from '../features/shops/settingsSections';
import { useNow } from '../features/orders/useNow';
import { canDeleteShop } from '../features/shops/deleteShop';
import { MySpinner } from '../components/ui/MySpinner';
import { MyButton } from '../components/ui/MyButton';
import { CompactSettingsRow } from '../components/ui/CompactSettingsRow';
import { UnsavedBadge } from '../components/ui/UnsavedBadge';
import { UnsavedChangesDialog } from '../components/shop/UnsavedChangesDialog';
import { MyInput } from '../components/ui/MyInput';
import { MySelect } from '../components/ui/MySelect';
import { stateFieldFor } from '../features/shops/addressState';
import { countryDisplayName } from '../features/shops/openedCountries';
// Byte-identical copy of rs-storefront's src/assets/default-cover.jpg, kept in sync manually
// because the two apps share no package; if it drifts, update both together.
import BUNDLED_DEFAULT_COVER_URL from '../assets/default-cover.jpg';
import { useToast } from '../contexts/ToastContext';
import { PaymentsCard } from '../components/shop/PaymentsCard';
import { OrderAlertsCard } from '../components/shop/OrderAlertsCard';
import { AutoAcceptCard } from '../components/shop/AutoAcceptCard';
import { KitchenTimingCard } from '../components/shop/KitchenTimingCard';
import { DeliveryCard } from '../components/shop/DeliveryCard';
import { MinOrderCard } from '../components/shop/MinOrderCard';
import { ClosuresCard } from '../components/shop/ClosuresCard';
import { ScheduledOrdersCard } from '../components/shop/ScheduledOrdersCard';
import { DeleteShopCard } from '../components/shop/DeleteShopCard';
import { ShopStatusCard } from '../components/shop/ShopStatusCard';
import { DineInCard } from '../components/shop/DineInCard';
import { accentContrastOnWhite, contrastRatio } from '../utils/contrast';
import { useShopReferenceLists } from '../features/menu/useShopReferenceLists';
import { formatRate, labelFor } from '../features/menu/foodInfo';
import type { MenuLanguage } from '../services/api';
import { menuLanguagesOf } from '../features/menu/translations';
import { nameChangeValidationError, SHOP_NAME_MAX_LENGTH } from '../features/shops/nameChange';
import { usePageTitle } from '../features/layout/usePageTitle';
import { serverErrorInfo, translateServerError } from '../features/api/serverErrorMessage';

const MENU_LANGUAGES: MenuLanguage[] = ['de', 'en'];

type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
type TimeSlot = { open: string; close: string };
type OpeningHoursState = Record<DayKey, TimeSlot[]>;

const ALL_DAYS: DayKey[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const DEFAULT_SLOT: TimeSlot = { open: '09:00', close: '17:00' };

const DIRTY_CARD_IDS = [
  'orderAlerts',
  'autoAccept',
  'kitchenTiming',
  'scheduledOrders',
  'minOrder',
  'delivery',
  'dineIn',
  'closures',
] as const;

function buildInitialHours(shopHours: Record<string, unknown> | undefined): OpeningHoursState {
  const result = {} as OpeningHoursState;
  for (const day of ALL_DAYS) {
    const slots = shopHours?.[day];
    result[day] = Array.isArray(slots) ? (slots as TimeSlot[]) : [];
  }
  return result;
}

const inputClass = 'h-10 w-full rounded-[10px] border border-[#e3d9ce] bg-white px-3 text-sm text-ink focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink';

const FOOTER_CLASS = 'mt-5 flex flex-wrap items-center gap-2 border-t border-line-soft pt-4';
const ERROR_CLASS = 'text-sm text-[#b42318]';

interface AddressLinesProps {
  address?: { street?: string; city?: string; state?: string; postcode?: string; country?: string };
  countryCode?: string | null;
  className?: string;
}

/** Plain-text address: street / "postcode city" / "state, country" (state omitted when absent). */
function AddressLines({ address, countryCode, className }: AddressLinesProps) {
  const { i18n } = useTranslation();
  if (!address) return null;
  const country = countryDisplayName(countryCode, i18n.language) || (address.country ?? '');
  const state = stateFieldFor(countryCode, address.state).kind === 'select' ? address.state?.trim() : '';
  return (
    <address className={`text-sm not-italic ${className ?? ''}`}>
      <div>{address.street}</div>
      <div>{`${address.postcode} ${address.city}`}</div>
      <div>{state ? `${state}, ${country}` : country}</div>
    </address>
  );
}
const PICK_BUTTON_CLASS =
  'h-9 flex-shrink-0 self-start rounded-full border-[1.5px] border-control bg-white px-4 text-sm font-semibold hover:bg-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563eb] disabled:cursor-not-allowed disabled:opacity-50';

export function ShopSettingsPage() {
  usePageTitle('nav.settings');
  const { shopId } = useParams<{ shopId: string }>();
  const { t, i18n } = useTranslation();
  const shopFieldLabel = (k: string) => (k === 'name' ? t('shops.labelName') : k === 'slug' ? t('shops.labelSlug') : undefined);
  const toast = useToast();
  const { data: shop, isLoading, isError, refetch } = useGetShopByIdQuery(
    { shopId: shopId! },
    { refetchOnMountOrArgChange: true },
  );

  const [searchParams, setSearchParams] = useSearchParams();
  const nowMs = useNow(30_000);
  const [generateShopLogoUploadUrl] = useGenerateShopLogoUploadUrlMutation();
  const [setShopLogo] = useSetShopLogoMutation();
  const [removeShopLogo] = useRemoveShopLogoMutation();
  const [generateShopCoverImageUploadUrl] = useGenerateShopCoverImageUploadUrlMutation();
  const [setShopCoverImage] = useSetShopCoverImageMutation();
  const [removeShopCoverImage] = useRemoveShopCoverImageMutation();
  const { data: coverLibrary } = useExecuteListCoverImageLibraryForShopQuery(
    { shopId: shopId! },
    { skip: !shopId || !(shop?.callerPermissions ?? []).includes('manage_shop') },
  );
  const hasCoverLibrary = (coverLibrary?.images.length ?? 0) > 0;
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [updateShop] = useUpdateShopMutation();
  const [requestShopNameChange] = useRequestShopNameChangeMutation();
  const [cancelShopNameChange, { isLoading: isCancellingNameChange }] = useRejectShopNameChangeMutation();
  const [requestShopAddressChange] = useRequestShopAddressChangeMutation();
  const [cancelShopAddressChange, { isLoading: isCancellingAddressChange }] = useRejectShopAddressChangeMutation();
  const { refs } = useShopReferenceLists(shopId!);

  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isRemovingLogo, setIsRemovingLogo] = useState(false);
  const [logoRemoveError, setLogoRemoveError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [isRemovingCover, setIsRemovingCover] = useState(false);
  const [coverError, setCoverError] = useState<string | null>(null);
  const [isSavingBanner, setIsSavingBanner] = useState(false);
  const [isSavingLogoIncludesName, setIsSavingLogoIncludesName] = useState(false);
  const [logoIncludesNameError, setLogoIncludesNameError] = useState<string | null>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const qrRef = useRef<HTMLCanvasElement>(null);

  const [hoursState, setHoursState] = useState<OpeningHoursState | null>(null);
  const [isSavingHours, setIsSavingHours] = useState(false);
  const [hoursError, setHoursError] = useState<string | null>(null);

  const [accentState, setAccentState] = useState<string | null>(null);
  const [isSavingColors, setIsSavingColors] = useState(false);
  const [colorsError, setColorsError] = useState<string | null>(null);

  const [nameChangeState, setNameChangeState] = useState<{ requestedName: string } | null>(null);
  const [isRequestingNameChange, setIsRequestingNameChange] = useState(false);
  const [nameChangeError, setNameChangeError] = useState<string | null>(null);

  const [addressChangeState, setAddressChangeState] = useState<{
    street: string;
    city: string;
    state: string;
    postcode: string;
  } | null>(null);
  const [isRequestingAddressChange, setIsRequestingAddressChange] = useState(false);
  const [addressChangeError, setAddressChangeError] = useState<string | null>(null);

  const [addressState, setAddressState] = useState<{
    street: string;
    city: string;
    state: string;
    postcode: string;
    country: string;
  } | null>(null);
  const [isSavingAddress, setIsSavingAddress] = useState(false);
  const [addressError, setAddressError] = useState<string | null>(null);

  const [languagesState, setLanguagesState] = useState<MenuLanguage[] | null>(null);
  const [isSavingLanguages, setIsSavingLanguages] = useState(false);

  // Cards report their own unsaved drafts; the inline sections below compute theirs each render.
  const [dirtyIds, setDirtyIds] = useState<Set<string>>(new Set());
  const setDirty = useCallback((id: string, dirty: boolean) => {
    setDirtyIds((prev) => {
      if (dirty === prev.has(id)) return prev;
      const next = new Set(prev);
      if (dirty) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);
  // Stable per-card callbacks: the cards re-run their report effect whenever the callback identity changes.
  const dirtyHandlers = useMemo(
    () =>
      Object.fromEntries(DIRTY_CARD_IDS.map((id) => [id, (dirty: boolean) => setDirty(id, dirty)])) as Record<
        (typeof DIRTY_CARD_IDS)[number],
        (dirty: boolean) => void
      >,
    [setDirty],
  );
  const hasUnsavedRef = useRef(false);

  // Reload / close tab.
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (hasUnsavedRef.current) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, []);

  // In-app navigation away (sidebar links, browser back/forward). Switching Settings tabs only changes the
  // ?section= param (same pathname): that is a router navigation too, but selectSection asks for it itself.
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      hasUnsavedRef.current && currentLocation.pathname !== nextLocation.pathname,
  );

  if (isLoading) return <MySpinner label={t('shops.loadingSettings')} />;
  if (isError || !shop) return <p className="text-[#b42318]">{t('shops.failedToLoadShop')}</p>;

  const canManageShop = (shop.callerPermissions ?? []).includes('manage_shop');

  if (!canManageShop) {
    return (
      <div className="max-w-3xl">
        <PageHeader eyebrow={t('nav.group.shop')} title={t('nav.settings')} />
        <MyCard className="p-5">
          <p className="text-sm text-[#4a413b]">{t('shops.membersAccessDenied')}</p>
        </MyCard>
      </div>
    );
  }

  const currentHours = hoursState ?? buildInitialHours(shop.openingHours as Record<string, unknown> | undefined);

  const currentAccent = accentState ?? shop.branding?.accentColor ?? '#C2410C';
  const accentCheck = accentContrastOnWhite(currentAccent);
  const accentOnColor = accentCheck && contrastRatio(currentAccent, '#000000') > contrastRatio(currentAccent, '#FFFFFF')
    ? '#000000'
    : '#FFFFFF';

  const currentAddress = addressState ?? {
    street: shop.address?.street ?? '',
    city: shop.address?.city ?? '',
    state: shop.address?.state ?? '',
    postcode: shop.address?.postcode ?? '',
    country: shop.address?.country ?? '',
  };

  const addressDirty =
    JSON.stringify(currentAddress) !==
    JSON.stringify({
      street: shop.address?.street ?? '',
      city: shop.address?.city ?? '',
      state: shop.address?.state ?? '',
      postcode: shop.address?.postcode ?? '',
      country: shop.address?.country ?? '',
    });
  const colorsDirty = currentAccent !== (shop.branding?.accentColor ?? '#C2410C');
  const hoursDirty =
    JSON.stringify(currentHours) !==
    JSON.stringify(buildInitialHours(shop.openingHours as Record<string, unknown> | undefined));

  const originalLanguage: MenuLanguage = menuLanguagesOf(shop)[0];
  // The backend go-live gate keys the state rule off shop.countryCode, not the free-text country.
  const stateField = stateFieldFor(shop.countryCode, currentAddress.state);
  const currentLanguages = languagesState ?? menuLanguagesOf(shop);
  const languagesDirty =
    JSON.stringify([...currentLanguages].sort()) !== JSON.stringify([...menuLanguagesOf(shop)].sort());
  const hasUnsaved = dirtyIds.size > 0 || addressDirty || colorsDirty || languagesDirty || hoursDirty;
  // Read by the beforeunload / router guards at the moment they fire. hasUnsaved only exists after the early
  // returns above, so it cannot be synced from a hook declared before them.
  // eslint-disable-next-line react-hooks/refs
  hasUnsavedRef.current = hasUnsaved;

  const handleSaveLanguages = async () => {
    setIsSavingLanguages(true);
    try {
      await updateShop({
        shopId: shopId!,
        body: { menuLanguages: currentLanguages },
      }).unwrap();
      refetch();
      toast.success(t('shops.menuLanguagesSaved'));
    } catch {
      toast.error(t('shops.menuLanguagesFailed'));
    } finally {
      setIsSavingLanguages(false);
    }
  };

  const DAYS: { key: DayKey; label: string }[] = [
    { key: 'mon', label: t('shops.ohMon') },
    { key: 'tue', label: t('shops.ohTue') },
    { key: 'wed', label: t('shops.ohWed') },
    { key: 'thu', label: t('shops.ohThu') },
    { key: 'fri', label: t('shops.ohFri') },
    { key: 'sat', label: t('shops.ohSat') },
    { key: 'sun', label: t('shops.ohSun') },
  ];

  function toggleDay(day: DayKey) {
    const next = { ...currentHours };
    next[day] = next[day].length > 0 ? [] : [{ ...DEFAULT_SLOT }];
    setHoursState(next);
  }

  function updateSlot(day: DayKey, idx: number, field: 'open' | 'close', value: string) {
    const next = { ...currentHours };
    next[day] = next[day].map((slot, i) => (i === idx ? { ...slot, [field]: value } : slot));
    setHoursState(next);
  }

  function addSlot(day: DayKey) {
    const next = { ...currentHours };
    next[day] = [...next[day], { ...DEFAULT_SLOT }];
    setHoursState(next);
  }

  function removeSlot(day: DayKey, idx: number) {
    const next = { ...currentHours };
    next[day] = next[day].filter((_, i) => i !== idx);
    setHoursState(next);
  }

  const handleSaveHours = async () => {
    const hasOpenDay = ALL_DAYS.some((d) => currentHours[d].length > 0);
    if (!hasOpenDay) {
      setHoursError(t('shops.ohAtLeastOneDay'));
      return;
    }
    setIsSavingHours(true);
    setHoursError(null);
    try {
      await updateShop({
        shopId: shopId!,
        body: { openingHours: currentHours },
      }).unwrap();
      toast.success(t('shops.ohHoursSaved'));
      refetch();
    } catch {
      setHoursError(t('shops.ohFailedToSave'));
    } finally {
      setIsSavingHours(false);
    }
  };

  const handleSaveColors = async () => {
    setIsSavingColors(true);
    setColorsError(null);
    try {
      await updateShop({
        shopId: shopId!,
        body: {
          branding: {
            ...brandingWithBanner(shop.branding, bannerShownOf(shop.branding)),
            accentColor: currentAccent,
          },
        },
      }).unwrap();
      toast.success(t('shops.colorsSaved'));
      refetch();
    } catch {
      setColorsError(t('shops.colorsFailedToSave'));
    } finally {
      setIsSavingColors(false);
    }
  };

  const handleRequestNameChange = async () => {
    if (!nameChangeState) return;
    const nameError = nameChangeValidationError(nameChangeState.requestedName, shop.name);
    if (nameError) {
      setNameChangeError(t(nameError));
      return;
    }
    setIsRequestingNameChange(true);
    setNameChangeError(null);
    try {
      await requestShopNameChange({
        shopId: shopId!,
        body: { requestedName: nameChangeState.requestedName.trim() },
      }).unwrap();
      setNameChangeState(null);
      toast.success(t('shops.nameChangeSubmitted'));
      refetch();
    } catch (err) {
      setNameChangeError(translateServerError(err, t, t('shops.nameChangeFailed'), shopFieldLabel));
    } finally {
      setIsRequestingNameChange(false);
    }
  };

  const handleCancelNameChange = async () => {
    try {
      await cancelShopNameChange({ shopId: shopId! }).unwrap();
      toast.success(t('shops.nameChangeCancelled'));
      refetch();
    } catch (err) {
      toast.error(translateServerError(err, t, t('shops.nameChangeCancelFailed'), shopFieldLabel));
    }
  };

  const changeStateField = addressChangeState
    ? stateFieldFor(shop.countryCode, addressChangeState.state)
    : null;

  const handleRequestAddressChange = async () => {
    if (!addressChangeState || !changeStateField) return;
    const d = addressChangeState;
    if (!d.street.trim() || !d.postcode.trim() || !d.city.trim()) {
      setAddressChangeError(t('shops.addressChangeIncomplete'));
      return;
    }
    if (changeStateField.kind === 'select' && !d.state.trim()) {
      setAddressChangeError(t('shops.addressStateRequired'));
      return;
    }
    setIsRequestingAddressChange(true);
    setAddressChangeError(null);
    try {
      await requestShopAddressChange({
        shopId: shopId!,
        body: {
          street: d.street.trim(),
          city: d.city.trim(),
          ...(changeStateField.kind === 'select' ? { state: d.state.trim() } : {}),
          postcode: d.postcode.trim(),
          country: shop.address?.country ?? '',
        },
      }).unwrap();
      setAddressChangeState(null);
      toast.success(t('shops.addressChangeSubmitted'));
      refetch();
    } catch (err) {
      if (serverErrorInfo(err).code === 'SHOP_ADDRESS_COUNTRY_LOCKED') {
        setAddressChangeError(t('shops.addressChangeCountryLocked'));
      } else {
        setAddressChangeError(translateServerError(err, t, t('shops.addressChangeFailed'), shopFieldLabel));
        // A pending request that already exists (CONFLICT) resolves itself on refetch.
        refetch();
      }
    } finally {
      setIsRequestingAddressChange(false);
    }
  };

  const handleCancelAddressChange = async () => {
    try {
      await cancelShopAddressChange({ shopId: shopId! }).unwrap();
      toast.success(t('shops.addressChangeCancelled'));
      refetch();
    } catch (err) {
      toast.error(translateServerError(err, t, t('shops.addressChangeCancelFailed'), shopFieldLabel));
    }
  };

  const handleSaveAddress = async () => {
    setAddressError(null);
    if (stateField.kind === 'select' && !currentAddress.state.trim()) {
      setAddressError(t('shops.addressStateRequired'));
      return;
    }
    // Same completeness rule as the backend: once complete, the address locks on save.
    const willLock =
      !!currentAddress.street.trim() &&
      !!currentAddress.city.trim() &&
      !!currentAddress.postcode.trim() &&
      !!currentAddress.country.trim() &&
      (stateField.kind !== 'select' || !!currentAddress.state.trim());
    if (willLock && !window.confirm(t('shops.addressConfirmLock'))) return;
    setIsSavingAddress(true);
    try {
      await updateShop({
        shopId: shopId!,
        body: { address: currentAddress },
      }).unwrap();
      toast.success(t('shops.addressSaved'));
      refetch();
    } catch (err) {
      const code = (err as { data?: { code?: string } })?.data?.code;
      setAddressError(code === 'SHOP_ADDRESS_LOCKED' ? t('shops.addressLockedError') : t('shops.addressFailedToSave'));
      // A stale editable view corrects itself once the server reports the address as locked.
      refetch();
    } finally {
      setIsSavingAddress(false);
    }
  };

  const handleLogoUpload = async (file: File) => {
    setIsUploading(true);
    setUploadError(null);
    try {
      const contentType = file.type as 'image/jpeg' | 'image/png' | 'image/webp';
      const uploadData = await generateShopLogoUploadUrl({
        shopId: shopId!,
        body: { contentType },
      }).unwrap();
      await fetch(uploadData.uploadUrl, {
        method: 'PUT',
        headers: { 'x-ms-blob-type': 'BlockBlob', 'Content-Type': contentType },
        body: file,
      });
      await setShopLogo({
        shopId: shopId!,
        body: { imageId: uploadData.imageId, url: uploadData.blobUrl },
      }).unwrap();
      toast.success(t('shops.logoSaved'));
      refetch();
    } catch {
      setUploadError(t('shops.failedToUploadLogo'));
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
      setIsUploading(false);
    }
  };

  const handleBannerSwitch = async (show: boolean) => {
    setIsSavingBanner(true);
    setCoverError(null);
    try {
      await updateShop({
        shopId: shopId!,
        body: { branding: brandingWithBanner(shop.branding, show) },
      }).unwrap();
      toast.success(t(show ? 'shops.bannerShownSaved' : 'shops.bannerHiddenSaved'));
      refetch();
    } catch {
      setCoverError(t('shops.bannerFailedToSave'));
    } finally {
      setIsSavingBanner(false);
    }
  };

  const handleLogoIncludesNameSwitch = async (value: boolean) => {
    setIsSavingLogoIncludesName(true);
    setLogoIncludesNameError(null);
    try {
      await updateShop({
        shopId: shopId!,
        body: { branding: brandingWithLogoIncludesName(shop.branding, value) },
      }).unwrap();
      toast.success(t('shops.logoIncludesNameSaved'));
      refetch();
    } catch {
      setLogoIncludesNameError(t('shops.logoIncludesNameFailed'));
    } finally {
      setIsSavingLogoIncludesName(false);
    }
  };

  const closeCoverDialog = () => {
    setCoverFile(null);
    if (coverInputRef.current) coverInputRef.current.value = '';
  };

  const handleCoverUpload = async (cropped: Blob) => {
    setIsUploadingCover(true);
    setCoverError(null);
    try {
      await uploadCoverImage(cropped, {
        generateUploadUrl: (contentType) =>
          generateShopCoverImageUploadUrl({
            shopId: shopId!,
            body: { contentType },
          }).unwrap() as Promise<{ imageId: string; uploadUrl: string; blobUrl: string }>,
        putBlob: (uploadUrl, file, contentType) =>
          fetch(uploadUrl, {
            method: 'PUT',
            headers: { 'x-ms-blob-type': 'BlockBlob', 'Content-Type': contentType },
            body: file,
          }),
        setCoverImage: (imageId, url) =>
          setShopCoverImage({
            shopId: shopId!,
            body: { imageId, url },
          }).unwrap(),
      });
      setCoverFile(null);
      if (coverInputRef.current) coverInputRef.current.value = '';
      toast.success(t('shops.coverImageSaved'));
      refetch();
    } catch (err) {
      setCoverError(t(isWrongSizeError(err) ? 'shops.coverImageWrongSize' : 'shops.failedToUploadCoverImage'));
      closeCoverDialog();
    } finally {
      setIsUploadingCover(false);
    }
  };

  const handleCoverRemove = async () => {
    setIsRemovingCover(true);
    setCoverError(null);
    try {
      await removeShopCoverImage({ shopId: shopId! }).unwrap();
      toast.success(t('shops.coverImageRemoved'));
      refetch();
    } catch {
      setCoverError(t('shops.failedToRemoveCoverImage'));
    } finally {
      setIsRemovingCover(false);
    }
  };

  const handleLogoRemove = async () => {
    setIsRemovingLogo(true);
    setLogoRemoveError(null);
    try {
      await removeShopLogo({ shopId: shopId! }).unwrap();
      toast.success(t('shops.logoRemoved'));
      refetch();
    } catch {
      setLogoRemoveError(t('shops.failedToRemoveLogo'));
    } finally {
      setIsRemovingLogo(false);
    }
  };

  const previewSlug = shop.slug;

  const shopUrl = `${import.meta.env.VITE_SHOP_BASE_URL ?? 'https://www.example.com'}/shops/${previewSlug}`;

  const handleDownloadQr = () => {
    const canvas = qrRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `${previewSlug}-qr.png`;
    a.click();
  };

  const infoRows = [
    { label: t('shops.labelSlug'), value: `/${previewSlug}`, mono: true },
  ];

  const currentLogoUrl = shop.branding?.logoUrl;
  const currentCoverUrl = shop.branding?.heroImageUrl || null;
  const defaultCoverUrl = currentCoverUrl
    ? null
    : shop.branding?.defaultHeroImageUrl || BUNDLED_DEFAULT_COVER_URL;
  const bannerShown = bannerShownOf(shop.branding);

  const openDays = ALL_DAYS.filter((d) => currentHours[d].length > 0).length;
  const showDanger = canDeleteShop(shop.callerRole);
  const sections = buildSettingsSections({ shop, openDays, nowMs, t, showDanger });
  const requested = parseSettingsSection(searchParams.get('section'));
  const active: SettingsSectionKey = sections.some((s) => s.key === requested) ? requested : 'status';
  const selectSection = (key: SettingsSectionKey) => {
    if (hasUnsaved && !window.confirm(t('shops.unsavedChangesText'))) return;
    setSearchParams({ section: key }, { replace: true });
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shopUrl);
      toast.success(t('shops.settingsPage.linkCopied'));
    } catch {
      toast.error(t('shops.settingsPage.linkCopyFailed'));
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow={t('nav.group.shop')}
        title={t('nav.settings')}
        description={t('shops.settingsPage.intro')}
      />
      <div className="md:flex md:items-start md:gap-8">
        <SettingsSectionNav
          label={t('shops.settingsPage.navLabel')}
          sections={sections}
          activeKey={active}
          onSelect={selectSection}
        />
        <div className="flex max-w-[720px] min-w-0 flex-1 flex-col gap-4 [&>section]:mb-0">
          {active === 'status' && (
            <>
              <ShopStatusCard shop={shop} onRefetch={refetch} />
              <Section
                title={t('shops.settingsPage.storefrontLink')}
                description={t('shops.settingsPage.storefrontLinkDescription')}
                padded
              >
                <div className="flex flex-wrap items-center gap-3">
                  <p className="min-w-0 flex-1 font-mono text-xs break-all text-muted">{shopUrl}</p>
                  <MyButton type="button" variant="secondary" size="sm" onClick={handleCopyLink}>
                    {t('shops.settingsPage.copyLink')}
                  </MyButton>
                </div>
              </Section>
            </>
          )}
          {active === 'details' && (
            <>
          <Section
            title={t('shops.detailsTitle')}
            description={t('shops.settingsPage.detailsDescription')}
            padded
          >
            <dl className="divide-y divide-line-soft">
              {infoRows.map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-4 py-2.5 first:pt-0">
                  <dt className="text-[13px] text-muted">{row.label}</dt>
                  <dd className={`min-w-0 truncate text-sm text-ink ${row.mono ? 'font-mono' : 'font-medium'}`}>
                    {row.value}
                  </dd>
                </div>
              ))}
              {/* Shop name — read-only; changes require a request */}
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5">
                <dt className="text-[13px] text-muted">{t('shops.detailsName')}</dt>
                <dd className="flex min-w-0 items-center gap-2">
                  <span className="truncate text-sm font-medium text-ink">{shop.name}</span>
                  {!shop.pendingNameChange && !nameChangeState && (
                    <MyButton
                      variant="secondary"
                      size="sm"
                      onClick={() => setNameChangeState({ requestedName: '' })}
                    >
                      {t('shops.nameChangeRequest')}
                    </MyButton>
                  )}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-2.5">
                <dt className="text-[13px] text-muted">{t('shops.detailsCurrency')}</dt>
                <dd className="text-sm text-[#4a413b]">{shop.currency ?? '—'}</dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-2.5">
                <dt className="text-[13px] text-muted">{t('shops.detailsTimezone')}</dt>
                <dd className="text-sm text-[#4a413b]">{shop.timezone ?? '—'}</dd>
              </div>
            </dl>

            {/* Pending name change banner */}
            {shop.pendingNameChange && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#f1dfae] bg-[#fff6e0] px-4 py-3">
                <p className="text-sm text-[#8a5a00]">
                  {t('shops.nameChangePending', { name: shop.pendingNameChange.requestedName })}
                </p>
                <MyButton variant="secondary" size="sm" isPending={isCancellingNameChange} onClick={handleCancelNameChange}>
                  {t('shops.nameChangeCancelRequest')}
                </MyButton>
              </div>
            )}

            {/* Inline name change request form */}
            {nameChangeState && !shop.pendingNameChange && (
              <div className="mt-3 space-y-3 rounded-xl border border-line bg-cream p-4">
                <MyInput
                  label={t('shops.nameChangeRequestedName')}
                  value={nameChangeState.requestedName}
                  placeholder={t('shops.detailsName')}
                  maxLength={SHOP_NAME_MAX_LENGTH}
                  onChange={(e) => {
                    setNameChangeState({ requestedName: e.target.value });
                    setNameChangeError(null);
                  }}
                />
                {nameChangeError && <p className={ERROR_CLASS}>{nameChangeError}</p>}
                <div className="flex flex-wrap gap-2">
                  <MyButton
                    size="sm"
                    onClick={handleRequestNameChange}
                    isPending={isRequestingNameChange}
                    disabled={nameChangeValidationError(nameChangeState.requestedName, shop.name) !== null}
                  >
                    {isRequestingNameChange ? t('shops.nameChangeSubmitting') : t('shops.nameChangeSubmit')}
                  </MyButton>
                  <MyButton
                    variant="ghost"
                    size="sm"
                    onClick={() => { setNameChangeState(null); setNameChangeError(null); }}
                    disabled={isRequestingNameChange}
                  >
                    {t('shops.detailsCancel')}
                  </MyButton>
                </div>
              </div>
            )}
          </Section>

          <Section
            title={t('shops.addressTitle')}
            description={t('shops.settingsPage.addressDescription')}
            padded
          >
            {shop.addressLocked ? (
              <>
                {shop.pendingAddressChange ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#f1dfae] bg-[#fff6e0] px-4 py-3">
                    <div className="text-sm text-[#8a5a00]">
                      <p>{t('shops.addressChangePending')}</p>
                      <AddressLines
                        address={shop.pendingAddressChange.requestedAddress}
                        countryCode={shop.countryCode}
                        className="mt-1 font-medium"
                      />
                    </div>
                    <MyButton
                      variant="secondary"
                      size="sm"
                      isPending={isCancellingAddressChange}
                      onClick={handleCancelAddressChange}
                    >
                      {t('shops.addressChangeCancelRequest')}
                    </MyButton>
                  </div>
                ) : addressChangeState && changeStateField ? (
                  <div className="space-y-3 rounded-xl border border-line bg-cream p-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <MyInput
                          label={t('shops.addressStreet')}
                          value={addressChangeState.street}
                          onChange={(e) => {
                            setAddressChangeState({ ...addressChangeState, street: e.target.value });
                            setAddressChangeError(null);
                          }}
                        />
                      </div>
                      <MyInput
                        label={t('shops.addressPostcode')}
                        value={addressChangeState.postcode}
                        onChange={(e) => {
                          setAddressChangeState({ ...addressChangeState, postcode: e.target.value });
                          setAddressChangeError(null);
                        }}
                      />
                      <MyInput
                        label={t('shops.addressCity')}
                        value={addressChangeState.city}
                        onChange={(e) => {
                          setAddressChangeState({ ...addressChangeState, city: e.target.value });
                          setAddressChangeError(null);
                        }}
                      />
                      {changeStateField.kind === 'select' && (
                        <MySelect
                          label={t('shops.addressState')}
                          value={changeStateField.value}
                          onChange={(e) => {
                            setAddressChangeState({ ...addressChangeState, state: e.target.value });
                            setAddressChangeError(null);
                          }}
                        >
                          <option value="">{t('shops.addressStatePlaceholder')}</option>
                          {changeStateField.options.map((o) => (
                            <option key={o.value} value={o.value}>
                              {o.label}
                            </option>
                          ))}
                        </MySelect>
                      )}
                      <div className={changeStateField.kind === 'hidden' ? 'sm:col-span-2' : ''}>
                        <MyInput
                          label={t('shops.addressCountry')}
                          value={countryDisplayName(shop.countryCode, i18n.language) || (shop.address?.country ?? '')}
                          disabled
                        />
                      </div>
                    </div>
                    {addressChangeError && <p className={ERROR_CLASS}>{addressChangeError}</p>}
                    <div className="flex flex-wrap gap-2">
                      <MyButton size="sm" onClick={handleRequestAddressChange} isPending={isRequestingAddressChange}>
                        {isRequestingAddressChange ? t('shops.addressChangeSubmitting') : t('shops.addressChangeSubmit')}
                      </MyButton>
                      <MyButton
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setAddressChangeState(null);
                          setAddressChangeError(null);
                        }}
                        disabled={isRequestingAddressChange}
                      >
                        {t('shops.detailsCancel')}
                      </MyButton>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <AddressLines
                      address={shop.address ?? undefined}
                      countryCode={shop.countryCode}
                      className="text-ink"
                    />
                    <MyButton
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        setAddressChangeState({
                          street: shop.address?.street ?? '',
                          city: shop.address?.city ?? '',
                          state: shop.address?.state ?? '',
                          postcode: shop.address?.postcode ?? '',
                        })
                      }
                    >
                      {t('shops.addressChangeRequest')}
                    </MyButton>
                  </div>
                )}
              </>
            ) : (
              <>
            <p className="mb-3 text-xs text-muted">{t('shops.addressOneTimeNotice')}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <MyInput
                  label={t('shops.addressStreet')}
                  value={currentAddress.street}
                  onChange={(e) => setAddressState({ ...currentAddress, street: e.target.value })}
                />
              </div>
              <MyInput
                label={t('shops.addressPostcode')}
                value={currentAddress.postcode}
                onChange={(e) => setAddressState({ ...currentAddress, postcode: e.target.value })}
              />
              <MyInput
                label={t('shops.addressCity')}
                value={currentAddress.city}
                onChange={(e) => setAddressState({ ...currentAddress, city: e.target.value })}
              />
              {stateField.kind === 'select' && (
                <div className="flex flex-col gap-1.5">
                  <MySelect
                    label={t('shops.addressState')}
                    value={stateField.value}
                    aria-describedby={stateField.isLegacy ? 'address-state-legacy-hint' : undefined}
                    onChange={(e) => setAddressState({ ...currentAddress, state: e.target.value })}
                  >
                    <option value="">{t('shops.addressStatePlaceholder')}</option>
                    {stateField.options.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </MySelect>
                  {stateField.isLegacy && (
                    <p id="address-state-legacy-hint" className="text-xs text-muted">
                      {t('shops.addressStateLegacy', { state: stateField.value })}
                    </p>
                  )}
                </div>
              )}
              <div className={stateField.kind === 'hidden' ? 'sm:col-span-2' : ''}>
                <MyInput
                  label={t('shops.addressCountry')}
                  value={countryDisplayName(shop.countryCode, i18n.language) || currentAddress.country}
                  disabled
                />
              </div>
            </div>
            {addressError && <p className={`mt-3 ${ERROR_CLASS}`}>{addressError}</p>}
            <div className={FOOTER_CLASS}>
              <MyButton onClick={handleSaveAddress} isPending={isSavingAddress}>
                {isSavingAddress ? t('shops.addressSaving') : t('shops.addressSave')}
              </MyButton>
              <UnsavedBadge show={addressDirty} />
            </div>
              </>
            )}
          </Section>

          <Section title="QR Code" description={t('shops.settingsPage.qrDescription')} padded>
            <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
              <div className="rounded-xl border border-line bg-white p-2">
                <QRCodeCanvas ref={qrRef} value={shopUrl} size={160} marginSize={1} />
              </div>
              <div className="min-w-0 flex-1 space-y-3 text-center sm:text-left">
                <p className="font-mono text-xs break-all text-muted">{shopUrl}</p>
                <MyButton type="button" variant="secondary" size="sm" onClick={handleDownloadQr}>
                  {t('shops.downloadQr')}
                </MyButton>
              </div>
            </div>
          </Section>
            </>
          )}
          {active === 'look' && (
            <>
          <CompactSettingsRow
            title={t('shops.logo')}
            description={t('shops.settingsPage.logoDescription')}
            leading={
              currentLogoUrl ? (
                <img
                  src={currentLogoUrl}
                  alt={t('shops.logoAlt')}
                  className="h-14 w-14 rounded-xl border border-line object-contain"
                />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-line bg-sand px-1 text-center">
                  <span className="text-[10px] leading-tight text-muted">{t('shops.logoPlaceholder')}</span>
                </div>
              )
            }
            controls={
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  aria-label={t('shops.uploadLogoFile')}
                  accept="image/jpeg,image/png,image/webp"
                  disabled={isUploading || isRemovingLogo}
                  onChange={(e) => {
                    const f = e.target.files?.[0] ?? null;
                    setUploadError(null);
                    if (f) void handleLogoUpload(f);
                  }}
                  className="sr-only"
                  tabIndex={-1}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading || isRemovingLogo}
                  className={PICK_BUTTON_CLASS}
                >
                  {currentLogoUrl ? t('shops.replaceLogo') : t('shops.addLogo')}
                </button>
                {isUploading && (
                  <span role="status" aria-label={t('shops.logoUploading')} className="h-4 w-4 animate-spin rounded-full border-2 border-line border-t-ink" />
                )}
                {currentLogoUrl && (
                  <MyButton
                    type="button"
                    variant="danger"
                    size="sm"
                    className="flex-shrink-0"
                    onClick={handleLogoRemove}
                    isPending={isRemovingLogo}
                    disabled={isUploading}
                  >
                    {isRemovingLogo ? t('shops.removingLogo') : t('shops.removeLogo')}
                  </MyButton>
                )}
              </>
            }
            footer={(uploadError || logoRemoveError) && <p className={ERROR_CLASS}>{uploadError ?? logoRemoveError}</p>}
          />

          {currentLogoUrl && (
            <CompactSettingsRow
              title={<span id="logo-includes-name-label">{t('shops.logoIncludesNameTitle')}</span>}
              controls={
                <MySwitch
                  checked={logoIncludesNameOf(shop.branding)}
                  isPending={isSavingLogoIncludesName}
                  onChange={handleLogoIncludesNameSwitch}
                  labelledBy="logo-includes-name-label"
                />
              }
              footer={logoIncludesNameError && <p className={ERROR_CLASS}>{logoIncludesNameError}</p>}
            />
          )}

          <CompactSettingsRow
            title={
              <span className="inline-flex flex-wrap items-center gap-1.5">
                {t('shops.coverImage')}
                {defaultCoverUrl && (
                  <span className={`!px-1.5 !py-0 text-[10px] ${badgeClass.neutral}`}>{t('shops.coverDefaultLabel')}</span>
                )}
              </span>
            }
            titleColumnClassName="sm:min-w-[200px]"
            rowClassName="sm:flex-wrap"
            description={t('shops.coverImageHelp')}
            leading={
              <div className="relative w-36 sm:w-44" data-testid="cover-preview">
                {currentCoverUrl || defaultCoverUrl ? (
                  <img
                    src={currentCoverUrl || defaultCoverUrl || undefined}
                    alt={t('shops.coverImage')}
                    style={{ aspectRatio: COVER_IMAGE_RULE.aspect }}
                    className={`w-full rounded-lg border border-line object-cover ${bannerShown ? '' : 'opacity-40 grayscale'}`}
                  />
                ) : (
                  <div style={{ aspectRatio: COVER_IMAGE_RULE.aspect }} className="flex w-full items-center justify-center rounded-lg border border-line bg-sand px-1 text-center">
                    <span className="text-[10px] leading-tight text-muted">{t('shops.coverImagePlaceholder')}</span>
                  </div>
                )}
                {!bannerShown && (
                  <span className="absolute inset-0 flex items-center justify-center">
                    <span className="rounded-full bg-ink/80 px-2 py-0.5 text-[10px] font-medium text-white">
                      {t('shops.bannerHiddenNote')}
                    </span>
                  </span>
                )}
              </div>
            }
            controls={
              <>
                <div className="flex items-center gap-2">
                  <span id="banner-switch-label" className="text-sm font-semibold text-ink">{t('shops.bannerShowLabel')}</span>
                  <MySwitch
                    checked={bannerShown}
                    isPending={isSavingBanner}
                    onChange={handleBannerSwitch}
                    labelledBy="banner-switch-label"
                    describedBy="banner-switch-help"
                  />
                </div>
                <input
                  ref={coverInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  aria-label={t('shops.uploadCoverImage')}
                  onChange={(e) => {
                    const f = e.target.files?.[0] ?? null;
                    const err = f ? checkCoverImageFile(f) : null;
                    setCoverError(err ? t(`shops.${err}`) : null);
                    setCoverFile(f && !err ? f : null);
                    if (err && coverInputRef.current) coverInputRef.current.value = '';
                  }}
                  disabled={isUploadingCover || isRemovingCover}
                  className="sr-only"
                  tabIndex={-1}
                />
                <button
                  type="button"
                  onClick={() => coverInputRef.current?.click()}
                  disabled={isUploadingCover || isRemovingCover}
                  className={PICK_BUTTON_CLASS}
                >
                  {currentCoverUrl ? t('shops.replaceCoverPhoto') : t('shops.addCoverPhoto')}
                </button>
                {hasCoverLibrary && (
                  <MyButton
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="flex-shrink-0"
                    onClick={() => setLibraryOpen(true)}
                    disabled={isUploadingCover || isRemovingCover}
                  >
                    {t('shops.coverLibraryChoose')}
                  </MyButton>
                )}
                {currentCoverUrl && (
                  <MyButton
                    type="button"
                    variant="danger"
                    size="sm"
                    className="flex-shrink-0"
                    onClick={handleCoverRemove}
                    isPending={isRemovingCover}
                    disabled={isUploadingCover}
                  >
                    {isRemovingCover ? t('shops.removingCoverImage') : t('shops.removeCoverImage')}
                  </MyButton>
                )}
              </>
            }
            footer={
              <>
                <p id="banner-switch-help" className="text-[13px] text-muted">{currentCoverUrl ? t('shops.coverImageNoteOwn') : t('shops.coverImageNote')}</p>
                {coverError && <p className={`mt-2 ${ERROR_CLASS}`}>{coverError}</p>}
                {libraryOpen && (
                  <CoverImageLibraryDialog
                    shopId={shopId!}
                    onClose={() => setLibraryOpen(false)}
                    onSaved={() => {
                      setLibraryOpen(false);
                      setCoverError(null);
                      toast.success(t('shops.coverImageSaved'));
                      refetch();
                    }}
                  />
                )}
                {coverFile && (
                  <ImageCropDialog
                    file={coverFile}
                    rule={COVER_IMAGE_RULE}
                    title={t('shops.coverCropTitle')}
                    hint={t('shops.coverCropHint')}
                    safeAreaLabel={t('shops.coverVisibleOnPhones')}
                    tooSmallMessage={t('shops.coverImageTooSmall')}
                    previews={[
                      { label: t('shops.coverPreviewDesktop'), aspect: COVER_IMAGE_RULE.aspect },
                      { label: t('shops.coverPreviewPhone'), aspect: COVER_IMAGE_RULE.safeAspect },
                    ]}
                    busy={isUploadingCover}
                    onCancel={closeCoverDialog}
                    onConfirm={handleCoverUpload}
                  />
                )}
              </>
            }
          />

          <CompactSettingsRow
            title={t('shops.accentTitle')}
            description={t('shops.accentHelp')}
            titleColumnClassName="sm:min-w-[200px]"
            rowClassName="sm:flex-wrap"
            controlsClassName="sm:gap-x-2"
            leading={
              <input
                type="color"
                value={currentAccent}
                aria-label={t('shops.accentTitle')}
                onChange={(e) => setAccentState(e.target.value)}
                className="h-10 w-10 shrink-0 cursor-pointer rounded-[10px] border border-[#e3d9ce] bg-white p-1"
              />
            }
            controls={
              <>
                <input
                  type="text"
                  value={currentAccent}
                  maxLength={7}
                  aria-label={t('shops.accentTitle')}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (/^#[0-9a-fA-F]{0,6}$/.test(val)) {
                      setAccentState(val);
                    }
                  }}
                  className="h-10 w-[12ch] shrink-0 rounded-[10px] border border-[#e3d9ce] bg-white px-2 font-mono text-sm text-ink focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink"
                />
                <span
                  aria-hidden="true"
                  className="inline-flex h-10 shrink-0 items-center rounded-[8px] px-4 text-sm font-medium"
                  style={{ backgroundColor: currentAccent, color: accentOnColor }}
                >
                  {t('shops.accentPreviewSample')}
                </span>
                <MyButton onClick={handleSaveColors} isPending={isSavingColors} disabled={!accentCheck?.ok}>
                  {isSavingColors ? t('shops.colorsSaving') : t('shops.colorsSave')}
                </MyButton>
              </>
            }
            footer={
              <>
                {accentCheck && !accentCheck.ok && (
                  <p className={ERROR_CLASS}>{t('shops.accentTooLight', { ratio: accentCheck.ratio.toFixed(2) })}</p>
                )}
                {colorsError && <p className={ERROR_CLASS}>{colorsError}</p>}
                <UnsavedBadge show={colorsDirty} />
              </>
            }
          />

          <CompactSettingsRow
            title={t('shops.menuLanguagesTitle')}
            description={t('shops.menuLanguagesOriginal', { language: t(`shops.languageName.${originalLanguage}`) })}
            controls={
              <>
                {MENU_LANGUAGES.filter((lang) => lang !== originalLanguage).map((lang) => (
                  <label key={lang} className="flex cursor-pointer items-center gap-2 text-sm font-medium text-ink">
                    <input
                      type="checkbox"
                      checked={currentLanguages.includes(lang)}
                      onChange={(e) =>
                        setLanguagesState(
                          e.target.checked
                            ? [...currentLanguages, lang]
                            : currentLanguages.filter((l) => l !== lang),
                        )
                      }
                      className="h-4 w-4 accent-ink"
                    />
                    {t(`shops.languageName.${lang}`)}
                  </label>
                ))}
                <MyButton onClick={handleSaveLanguages} isPending={isSavingLanguages}>
                  {isSavingLanguages ? t('shops.menuLanguagesSaving') : t('shops.menuLanguagesSave')}
                </MyButton>
              </>
            }
            footer={
              <>
                <p className="text-[13px] text-muted">
                  {t('shops.menuLanguagesHelp', { original: t(`shops.languageName.${originalLanguage}`) })}
                </p>
                <UnsavedBadge show={languagesDirty} />
              </>
            }
          />
            </>
          )}
          {active === 'hours' && (
            <>
        <Section
          title={t('shops.openingHours')}
          description={t('shops.settingsPage.hoursDescription')}
        >
          <div>
            {DAYS.map(({ key, label }) => {
              const slots = currentHours[key];
              const isOpen = slots.length > 0;
              return (
                <div key={key} className="border-b border-line-soft px-4 py-3 last:border-b-0 sm:px-5">
                  <div className="flex items-center justify-between gap-3">
                    <span className={`text-sm ${isOpen ? 'font-semibold text-ink' : 'text-muted'}`}>{label}</span>
                    <button
                      type="button"
                      aria-pressed={isOpen}
                      onClick={() => toggleDay(key)}
                      className={`h-8 rounded-full border px-3 text-xs font-semibold transition-colors ${
                        isOpen
                          ? 'border-ink bg-ink text-white'
                          : 'border-[#e3d9ce] bg-white text-[#4a413b] hover:bg-sand'
                      }`}
                    >
                      {isOpen ? t('shops.ohOpen') : t('shops.ohClosed')}
                    </button>
                  </div>
                  {isOpen && (
                    <div className="mt-2.5 space-y-2">
                      {slots.map((slot, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            type="time"
                            value={slot.open}
                            aria-label={t('shops.ohOpenAria', { day: label })}
                            onChange={(e) => updateSlot(key, idx, 'open', e.target.value)}
                            className={`${inputClass} w-28`}
                          />
                          <span className="text-xs text-muted">{t('shops.ohTo')}</span>
                          <input
                            type="time"
                            value={slot.close}
                            aria-label={t('shops.ohCloseAria', { day: label })}
                            onChange={(e) => updateSlot(key, idx, 'close', e.target.value)}
                            className={`${inputClass} w-28`}
                          />
                          {slots.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeSlot(key, idx)}
                              className="flex h-8 w-8 items-center justify-center rounded-full text-base leading-none text-[#8a7f77] transition-colors hover:bg-[#fdeceb] hover:text-[#b42318]"
                              aria-label={t('shops.ohRemoveSlot')}
                            >
                              ×
                            </button>
                          )}
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => addSlot(key)}
                        className="text-xs font-semibold text-[#4a413b] underline-offset-2 hover:text-ink hover:underline"
                      >
                        {t('shops.ohAddSlot')}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <div className="border-t border-line-soft p-4 sm:px-5">
            {hoursError && <p className={`mb-3 ${ERROR_CLASS}`}>{hoursError}</p>}
            <div className="flex flex-wrap items-center gap-2">
              <MyButton onClick={handleSaveHours} isPending={isSavingHours}>
                {isSavingHours ? t('shops.ohSavingHours') : t('shops.ohSaveHours')}
              </MyButton>
              <UnsavedBadge show={hoursDirty} />
            </div>
          </div>
        </Section>
              <ClosuresCard shop={shop} onRefetch={refetch} onDirtyChange={dirtyHandlers.closures} />
            </>
          )}
          {active === 'orders' && (
            <>
          <OrderAlertsCard shop={shop} onRefetch={refetch} onDirtyChange={dirtyHandlers.orderAlerts} />
          <AutoAcceptCard shop={shop} onRefetch={refetch} onDirtyChange={dirtyHandlers.autoAccept} />
          <KitchenTimingCard shop={shop} onRefetch={refetch} onDirtyChange={dirtyHandlers.kitchenTiming} />
          <ScheduledOrdersCard shop={shop} onRefetch={refetch} onDirtyChange={dirtyHandlers.scheduledOrders} />
          <MinOrderCard shop={shop} onRefetch={refetch} onDirtyChange={dirtyHandlers.minOrder} />
          <DeliveryCard shop={shop} refs={refs} onRefetch={refetch} onDirtyChange={dirtyHandlers.delivery} />
          <DineInCard shop={shop} onRefetch={refetch} onDirtyChange={dirtyHandlers.dineIn} />
            </>
          )}
          {active === 'pay' && (
            <>
          <PaymentsCard shop={shop} onRefetch={refetch} />

          <Section
            title={t('shops.taxClassesTitle')}
            description={t('shops.settingsPage.taxClassesDescription')}
            padded
          >
            {!refs || refs.taxClasses.filter((c) => c.isActive).length === 0 ? (
              <p className="text-sm text-[#8a7f77]">{t('shops.taxClassesEmpty', { country: shop.countryCode ?? '' })}</p>
            ) : refs.taxRatesUniformAcrossModes ? (
              <div>
                {refs.taxClasses.filter((c) => c.isActive).map((c) => {
                  const rates = refs.currentTaxRates.find((r) => r.taxClassId === c.id)?.rates;
                  return (
                    <div
                      key={c.id}
                      className="flex items-center justify-between gap-3 border-t border-line-soft py-2.5 first:border-t-0 first:pt-0"
                    >
                      <span className="text-sm text-ink">{labelFor(c.labels, i18n.language)}</span>
                      <span className={`${badgeClass.neutral} font-mono`}>
                        {formatRate(rates?.collection ?? null)}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs text-[#8a7f77]">
                      <th className="py-1.5 text-left font-semibold" />
                      <th className="py-1.5 text-right font-semibold">{t('shops.taxModeCollection')}</th>
                      <th className="py-1.5 text-right font-semibold">{t('shops.taxModeDelivery')}</th>
                      <th className="py-1.5 text-right font-semibold">{t('shops.taxModeDineIn')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {refs.taxClasses.filter((c) => c.isActive).map((c) => {
                      const rates = refs.currentTaxRates.find((r) => r.taxClassId === c.id)?.rates;
                      return (
                        <tr key={c.id} className="border-t border-line-soft">
                          <td className="py-2 text-ink">{labelFor(c.labels, i18n.language)}</td>
                          <td className="py-2 text-right font-mono text-xs text-[#4a413b]">{formatRate(rates?.collection ?? null)}</td>
                          <td className="py-2 text-right font-mono text-xs text-[#4a413b]">{formatRate(rates?.delivery ?? null)}</td>
                          <td className="py-2 text-right font-mono text-xs text-[#4a413b]">{formatRate(rates?.dine_in ?? null)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            {shop.countryCode && (
              <p className="mt-3 text-[13px] text-muted">
                {t('shops.taxClassesNote', { country: shop.countryCode })}
              </p>
            )}
          </Section>
            </>
          )}
          {active === 'danger' && showDanger && (
            <DeleteShopCard shopId={shop.id ?? shopId!} shopName={shop.name ?? ''} callerRole={shop.callerRole} />
          )}
        {import.meta.env.DEV && (
          <details className="mt-2 rounded-2xl border border-line bg-white">
            <summary className="cursor-pointer px-4 py-3 text-[13px] font-semibold text-[#8a7f77]">{t('shops.debugLabel')}</summary>
            <pre className="overflow-x-auto border-t border-line-soft p-4 text-xs whitespace-pre-wrap text-[#8a7f77]">
              {JSON.stringify(shop, null, 2)}
            </pre>
          </details>
        )}
        </div>
      </div>
      {blocker.state === 'blocked' && (
        <UnsavedChangesDialog onStay={() => blocker.reset()} onDiscard={() => blocker.proceed()} />
      )}
    </div>
  );
}

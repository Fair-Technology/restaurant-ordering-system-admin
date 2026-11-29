import { useEffect, useRef, useState } from 'react';
import { useBlocker } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useUpdateProductAvailabilityMutation } from '../../services/api';
import type { CategoryDto, GetShopResultDto, MenuLanguage, ProductDto } from '../../services/api';
import { useCreateComboMutation } from '../../services/combosApi';
import { useToast } from '../../contexts/ToastContext';
import { formatCents } from '../../utils/money';
import { isWrongSizeError } from '../../features/images/imageRules';
import { useUploadProductImage } from '../../features/menu/useUploadProductImage';
import { createDishWithPhoto } from '../../features/menu/productImage';
import { menuLanguagesOf, resolveActiveLanguage, withTranslation } from '../../features/menu/translations';
import {
  comboFormToBody,
  comboPhotoMissing,
  emptyComboForm,
  isComboImageRequiredToEnableError,
  type ComboForm,
  type ComboFormError,
} from '../../features/combos/combos';
import {
  COMBO_SECTIONS,
  addComboNavStatus,
  addComboRequiredChecklist,
  addComboRequiredLeftCount,
  comboFormDirty,
  comboTranslationMissing,
  dishesByCategory,
  firstIncompleteAddComboSection,
  type ComboNavStatus,
  type ComboSection,
} from '../../features/combos/comboForm';
import { EditorShell, LanguageToggle, editorFocusRing, type EditorSection } from '../editor/EditorShell';
import { PendingButton } from '../ui/PendingButton';
import { MyInput, MyTextarea } from '../ui/MyInput';
import { DishPhotoField } from '../menu/DishPhotoField';
import { selectClass } from '../../features/menu/useIsWide';
import { ComboChoicesSection } from './ComboChoicesSection';
import { ComboTaxSection, SectionTitle } from './ComboSectionParts';
import { translateServerError } from '../../features/api/serverErrorMessage';

interface Props {
  shop: GetShopResultDto;
  shopId: string;
  products: ProductDto[];
  categories: CategoryDto[];
  /** The combo was created: close the panel. */
  onDone: () => void;
  /** Close without creating (the close button / Cancel). */
  onClose?: () => void;
}

const errorClass = 'mt-1 text-xs text-[#b42318]';

/**
 * AddComboPanel — the New combo path, modelled on the Add dish panel: it keeps the new combo locally, never
 * disables its primary button (while something is missing it jumps to it and says what), has no
 * availability switch (a combo that does not exist yet is never "on the menu") and no "saved" status.
 */
export function AddComboPanel({ shop, shopId, products, categories, onDone, onClose }: Props) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const [createCombo, { isLoading: creating }] = useCreateComboMutation();
  const [updateProductAvailability, { isLoading: togglingAvailability }] = useUpdateProductAvailabilityMutation();
  const uploadProductImage = useUploadProductImage();
  // The blank form the panel opened with: what the leave guard compares against
  const [initial] = useState<ComboForm>(() => ({ ...emptyComboForm(), isAvailable: false }));
  const [form, setForm] = useState<ComboForm>(initial);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [section, setSection] = useState<ComboSection>('basics');
  const [tried, setTried] = useState(false);
  const [formError, setFormError] = useState<ComboFormError | null>(null);
  const [uploading, setUploading] = useState(false);
  // Set once the combo exists but a later step failed: the next press only retries that step, never creates a second combo.
  const [createdComboId, setCreatedComboId] = useState<string | null>(null);
  const isGermany = shop.countryCode === 'DE';

  const languages = menuLanguagesOf(shop);
  const originalLanguage = languages[0];
  const extraLanguage = languages[1];
  const [pickedLanguage, setPickedLanguage] = useState<MenuLanguage | undefined>();
  const activeLanguage = resolveActiveLanguage(languages, pickedLanguage);
  const translating = extraLanguage !== undefined && activeLanguage === extraLanguage ? extraLanguage : undefined;
  const langName = (l: MenuLanguage) => t(`shops.languageName.${l}`);

  const money = (cents: number) => formatCents(cents, shop.currency ?? 'EUR', i18n.language);
  const set = (patch: Partial<ComboForm>) => setForm((f) => ({ ...f, ...patch }));
  const categoriesWithDishes = dishesByCategory(products);

  const dirty = comboFormDirty(initial, form, imageFile);
  // Warn before a partly filled form is thrown away. Creating closes the panel on purpose, so it skips the guard.
  const skipLeaveGuard = useRef(false);
  const blocker = useBlocker(() => dirty && !skipLeaveGuard.current);
  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    if (window.confirm(t('combos.editor.confirmLeave'))) blocker.proceed();
    else blocker.reset();
  }, [blocker, t]);
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);
  const finish = () => {
    skipLeaveGuard.current = true;
    onDone();
  };

  const serverMessage = (err: unknown): string =>
    translateServerError(err, t, t('combos.saveFailed'), (k) => (k === 'name' ? t('combos.name') : undefined));

  const photoMissing = comboPhotoMissing(imageFile, null);
  const checklist = addComboRequiredChecklist(form);
  const requiredLeft = addComboRequiredLeftCount(checklist);
  const missing = (id: (typeof checklist)[number]['id']) => tried && !checklist.find((c) => c.id === id)?.done;
  const enableNeedsPhotoToast = () => t('combos.enableNeedsPhoto', { name: form.name.trim() || t('combos.name') });

  const jumpTo = (target: ComboSection) => {
    if (target === 'basics') setPickedLanguage(originalLanguage);
    setSection(target);
  };

  const submit = async () => {
    setTried(true);
    if (requiredLeft > 0) {
      jumpTo(firstIncompleteAddComboSection(checklist) ?? 'basics');
      return;
    }
    // The checklist does not cover everything (e.g. translation length): the real validation decides
    const body = comboFormToBody(form);
    if ('error' in body) {
      setFormError(body.error);
      if (body.error === 'groups') setSection('choices');
      else {
        setSection('basics');
        if (body.error !== 'translation') setPickedLanguage(originalLanguage);
      }
      return;
    }
    setFormError(null);
    // A combo can always be created, but without a photo it stays off: turning it on needs one.
    try {
      const result = await createDishWithPhoto({
        existingProductId: createdComboId,
        createDish: async () => (await createCombo({ shopId, body: { ...body, isAvailable: false } }).unwrap()).id,
        uploadPhoto: async (comboId) => {
          if (!imageFile) return;
          setUploading(true);
          try {
            await uploadProductImage(shopId, comboId, imageFile);
          } finally {
            setUploading(false);
          }
        },
      });
      if (result.status === 'photo-failed') {
        setCreatedComboId(result.productId);
        toast.error(t(isWrongSizeError(result.error) ? 'products.productImageWrongSize' : 'combos.photoUploadFailed'));
        return;
      }
      // The backend refuses a combo created ON (it has no photo yet): switch it on now that the photo is in place.
      if (!photoMissing) {
        // Keep the id first so a retry only retries the switch-on instead of creating a second combo
        setCreatedComboId(result.productId);
        await updateProductAvailability({ productId: result.productId, body: { shopId, isAvailable: true } }).unwrap();
      }
      toast.success(photoMissing ? t('combos.savedOffNoPhoto', { name: form.name.trim() || t('combos.name') }) : t('combos.saved'));
      finish();
    } catch (err) {
      toast.error(isComboImageRequiredToEnableError(err) ? enableNeedsPhotoToast() : serverMessage(err));
    }
  };

  const busy = creating || uploading || togglingAvailability;

  const navText = (st: ComboNavStatus) =>
    st.key === 'choices' || st.key === 'requiredLeft' ? t(`combos.nav.${st.key}`, { count: st.count }) : t(`combos.nav.${st.key}`);
  const sections: EditorSection<ComboSection>[] = COMBO_SECTIONS.map((s) => {
    const st = addComboNavStatus(s, form, checklist, { photoMissing, isGermany }, tried);
    return { key: s, label: t(`combos.sections.${s}`), status: { text: navText(st), tone: st.tone } };
  });

  const translationMissing = comboTranslationMissing(form, extraLanguage);

  const headerExtra =
    extraLanguage && activeLanguage ? (
      <LanguageToggle
        languages={languages}
        active={activeLanguage}
        onChange={setPickedLanguage}
        groupLabel={t('dishForm.language')}
        langName={langName}
        renderBadge={(l) =>
          l === extraLanguage && translationMissing ? (
            <span role="img" aria-label={t('dishForm.translationMissingDot')} className="h-2 w-2 rounded-full bg-warn-accent" />
          ) : null
        }
      />
    ) : undefined;

  const footer = (
    <>
      <button
        type="button"
        onClick={onClose ?? onDone}
        className={`ml-auto h-12 rounded-full border-[1.5px] border-control bg-white px-6 text-[15px] font-semibold hover:bg-cream ${editorFocusRing}`}
      >
        {t('combos.cancel')}
      </button>
      <PendingButton
        type="button"
        isPending={busy}
        onClick={() => void submit()}
        className={`h-12 rounded-full border-2 border-ink px-7 text-[15px] font-bold disabled:opacity-40 ${editorFocusRing} ${
          requiredLeft > 0 ? 'bg-white text-ink hover:bg-cream' : 'bg-ink text-white hover:bg-black'
        }`}
      >
        {uploading
          ? t('products.uploadingImage')
          : createdComboId
            ? t('combos.retryPhotoUpload')
            : requiredLeft > 0
              ? t('combos.add.requiredLeft', { count: requiredLeft })
              : t('combos.create')}
      </PendingButton>
    </>
  );

  // Basics: name and description are the translatable fields (the other fields are shared by both languages)
  const nameValue = translating ? form.nameTranslations[translating] ?? '' : form.name;
  const descValue = translating ? form.descriptionTranslations[translating] ?? '' : form.description;
  const descMissingHere = translating !== undefined && form.description.trim() !== '' && descValue.trim() === '';
  const nameMissingHere = translating !== undefined && form.name.trim() !== '' && nameValue.trim() === '';
  const withBadge = (label: string) => `${label} · ${t('combos.add.requiredBadge')}`;

  const basics = (
    <>
      <SectionTitle>{t('combos.sections.basics')}</SectionTitle>
      <div className="flex flex-col gap-7 sm:flex-row sm:items-start">
        <DishPhotoField
          large
          imageFile={imageFile}
          setImageFile={setImageFile}
          existingImageUrl={null}
          photoError={false}
          label={t('combos.photo')}
          requiredNote={t('combos.photoNote')}
          errorText={t('combos.enableNeedsPhotoInline')}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-[18px]">
          <div>
            <MyInput
              label={
                translating
                  ? t('dishForm.nameLabel', { language: langName(translating) })
                  : withBadge(t('combos.name'))
              }
              value={nameValue}
              placeholder={translating ? form.name : undefined}
              onChange={(e) =>
                translating
                  ? set({ nameTranslations: withTranslation(form.nameTranslations, translating, e.target.value) })
                  : set({ name: e.target.value })
              }
              className={`h-12 text-base! ${nameMissingHere || (!translating && missing('name')) ? 'border-warn!' : ''}`}
            />
            {!translating && missing('name') && (
              <p role="alert" className={errorClass}>
                {t('combos.add.errors.name')}
              </p>
            )}
          </div>
          <div>
            <MyTextarea
              label={translating ? t('dishForm.descriptionLabel', { language: langName(translating) }) : t('combos.description')}
              rows={3}
              value={descValue}
              placeholder={translating ? form.description : undefined}
              onChange={(e) =>
                translating
                  ? set({ descriptionTranslations: withTranslation(form.descriptionTranslations, translating, e.target.value) })
                  : set({ description: e.target.value })
              }
              className={`text-base! leading-6 ${descMissingHere ? 'border-warn!' : ''}`}
            />
            {translating && (nameMissingHere || descMissingHere) && (
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 text-[13px] leading-[18px]">
                <span className="font-semibold text-warn">{t('dishForm.missingTranslation')}</span>
                <button
                  type="button"
                  onClick={() =>
                    set({
                      nameTranslations: withTranslation(form.nameTranslations, translating, nameValue.trim() ? nameValue : form.name),
                      descriptionTranslations: withTranslation(
                        form.descriptionTranslations,
                        translating,
                        descValue.trim() ? descValue : form.description,
                      ),
                    })
                  }
                  className={`min-h-11 text-[13px] font-semibold text-warn-accent underline ${editorFocusRing}`}
                >
                  {t('dishForm.useGerman', { language: langName(originalLanguage ?? translating) })}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2">
        <div>
          <MyInput
            label={withBadge(t('combos.price'))}
            inputMode="decimal"
            value={form.price}
            onChange={(e) => set({ price: e.target.value })}
            className={`h-12 text-base! font-semibold ${missing('price') ? 'border-warn!' : ''}`}
          />
          {missing('price') && (
            <p role="alert" className={errorClass}>
              {t('combos.add.errors.price', { amount: money(0) })}
            </p>
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="combo-category" className="text-[13px] font-semibold text-[#4a413b]">
            {withBadge(t('combos.category'))}
          </label>
          <select
            id="combo-category"
            value={form.categoryId}
            onChange={(e) => set({ categoryId: e.target.value })}
            className={`${selectClass} h-12 text-base`}
          >
            <option value="">{t('combos.categoryPick')}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {missing('category') && (
            <p role="alert" className="text-xs text-[#b42318]">
              {t('combos.add.errors.category')}
            </p>
          )}
        </div>
      </div>
    </>
  );

  const availability = (
    <>
      <SectionTitle>{t('combos.sections.availability')}</SectionTitle>
      <div className="flex flex-col gap-0.5 border-t border-line-soft py-3">
        <span className="text-[15px] font-semibold leading-[21px]">
          {t(photoMissing ? 'combos.nav.offNoPhoto' : 'combos.nav.willSwitchOn')}
        </span>
        <span className="text-[13px] leading-[19px] text-muted">{t(photoMissing ? 'combos.availableHelpNoPhoto' : 'combos.availableHelp')}</span>
      </div>
    </>
  );

  return (
    <EditorShell
      onClose={onClose ?? onDone}
      closeLabel={t('combos.editor.close')}
      title={form.name.trim() || t('combos.new')}
      subtitle={t('combos.new')}
      headerExtra={headerExtra}
      navLabel={t('combos.sectionsLabel')}
      sections={sections}
      activeSection={section}
      onSectionChange={setSection}
      footer={footer}
    >
      {createdComboId && (
        <div role="alert" className="rounded-xl border border-[#f1dfae] bg-[#fff6e0] p-3">
          <p className="text-sm text-[#8a5a00]">{t('combos.createdWithoutPhoto')}</p>
        </div>
      )}
      {formError && (
        <p role="alert" className="rounded-xl border border-[#f5c2bd] bg-[#fdeceb] p-3 text-sm text-[#b42318]">
          {t(`combos.formError.${formError}`)}
        </p>
      )}
      {section === 'basics' && basics}
      {section === 'choices' && (
        <>
          <SectionTitle>{t('combos.sections.choices')}</SectionTitle>
          {missing('choices') && (
            <p role="alert" className="text-xs text-[#b42318]">
              {t('combos.add.errors.choices')}
            </p>
          )}
          <ComboChoicesSection
            groups={form.groups}
            onChange={(groups) => set({ groups })}
            categories={categoriesWithDishes}
            translating={translating}
            originalLanguage={originalLanguage}
            langName={langName}
            money={money}
          />
        </>
      )}
      {section === 'tax' && <ComboTaxSection form={form} isGermany={isGermany} set={set} />}
      {section === 'availability' && availability}
    </EditorShell>
  );
}

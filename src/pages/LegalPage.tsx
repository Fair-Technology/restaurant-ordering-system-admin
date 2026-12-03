import { useEffect, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Download } from 'lucide-react';
import { useGetShopByIdQuery } from '../services/api';
import {
  EMPTY_INVOICE_LEGAL_EXTRAS,
  LEGAL_FORMS,
  LEGAL_TEXT_MAX_CHARS,
  MIN_LEGAL_TEXT_CHARS,
  useAcceptDpaMutation,
  useAcceptPlatformTermsMutation,
  useAcceptPrivacyNoticeMutation,
  useEraseCustomerMutation,
  useGetDpaDocumentQuery,
  useGetPlatformTermsDocumentQuery,
  useGetPlatformLegalQuery,
  useGetShopLegalQuery,
  useGetShopPrivacyNoticePreviewQuery,
  useLazyGetShopDataExportQuery,
  useUpdateShopLegalMutation,
} from '../services/legalApi';
import type {
  ImpressumFieldKey,
  ImpressumFields,
  InvoiceLegalExtras,
  LegalForm,
  LegalLanguage,
  LegalSection,
  LegalTextDto,
  ShopLegalSettingsDto,
  UpdateShopLegalBody,
} from '../services/legalApi';
import { PageHeader, Section } from '../components/layout/Page';
import { badgeClass } from '../components/layout/pageStyles';
import { MyButton } from '../components/ui/MyButton';
import { MyInput, MyTextarea } from '../components/ui/MyInput';
import { MySpinner } from '../components/ui/MySpinner';
import { useToast } from '../contexts/ToastContext';
import { formatShopDate } from '../utils/locale';
import { countryDisplayName } from '../features/shops/openedCountries';
import { SettingsSectionNav } from '../components/shop/SettingsSectionNav';
import { translateLegalError } from '../features/legal/legalErrorMessage';
import { isEraseEmailMatch } from '../features/legal/eraseConfirm';
import { requiredImpressumKeys } from '../features/legal/impressumRequired';
import {
  buildLegalSections,
  dpaStatusLine,
  platformTermsStatusLine,
  parseLegalSection,
  type LegalSectionKey,
} from '../features/legal/legalSections';
import { buildCustomersCsv, buildOrdersCsv } from '../features/legal/exportCsv';
import { usePageTitle } from '../features/layout/usePageTitle';
import { getShopBaseUrl } from '../config/runtimeConfig';

const IMPRESSUM_TEXT_FIELDS: ImpressumFieldKey[] = [
  'legalName', 'representatives', 'street', 'postcode', 'city', 'country', 'phone', 'email',
  'registerCourt', 'registerNumber', 'vatId', 'supervisoryAuthority',
];

// Loose, non-blocking format hints for the invoice extras (save is always allowed).
const IBAN_PATTERN = /^[A-Z]{2}[0-9A-Z]{2,30}$/;
const BIC_PATTERN = /^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/;

const TERMS_GUIDE_COUNT = 6;
const WITHDRAWAL_GUIDE_COUNT = 4;

const SELECT_CLASS =
  'h-10 w-full rounded-[10px] border border-[#e3d9ce] bg-white px-3 text-sm text-ink focus:border-ink focus:outline-none';

function errorMessage(err: unknown, fallback: string): string {
  return (err as { data?: { error?: string } })?.data?.error ?? fallback;
}

function downloadFile(name: string, content: string, mime: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function StatusBadge({ complete, label, tone }: { complete: boolean; label?: string; tone?: 'good' | 'warn' | 'neutral' }) {
  const { t } = useTranslation();
  return (
    <span className={badgeClass[tone ?? (complete ? 'good' : 'warn')]}>
      {label ?? (complete ? t('legal.complete') : t('legal.incomplete'))}
    </span>
  );
}

function DraftBadge() {
  const { t } = useTranslation();
  return (
    <span className={`inline-block ${badgeClass.warn}`}>
      {t('legal.draftBadge')}
    </span>
  );
}

function DocumentSections({ sections }: { sections: LegalSection[] }) {
  return (
    <div className="max-h-96 space-y-3 overflow-y-auto rounded-xl border border-line-soft bg-cream p-4">
      {sections.map((s) => (
        <div key={s.heading}>
          <h4 className="text-sm font-bold">{s.heading}</h4>
          {s.paragraphs.map((p) => (
            <p key={p} className="mt-1 text-sm text-[#4a413b]">{p}</p>
          ))}
        </div>
      ))}
    </div>
  );
}

// ── DPA ────────────────────────────────────────────────────────────────────

function DpaCard({ shopId, shopName, legal, lang, countryCode }: {
  shopId: string;
  countryCode: string;
  shopName: string;
  legal: ShopLegalSettingsDto;
  lang: LegalLanguage;
}) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const [showDoc, setShowDoc] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const { data: doc } = useGetDpaDocumentQuery({}, { skip: !showDoc });
  const { data: platform } = useGetPlatformLegalQuery();
  const [acceptDpa, { isLoading }] = useAcceptDpaMutation();

  const { accepted, currentVersion, currentIsDraft } = legal.dpa;
  const status = dpaStatusLine(legal.dpa, t, i18n.language, countryCode);
  const needsAcceptance = accepted?.version !== currentVersion;

  const handleAccept = async () => {
    try {
      await acceptDpa({ shopId, version: currentVersion }).unwrap();
      setConfirmed(false);
      toast.success(t('legal.saved'));
    } catch (err) {
      toast.error(errorMessage(err, t('legal.saveFailed')));
    }
  };

  return (
    <Section id="dpa" title={t('legal.dpaTitle')} hint={<StatusBadge complete={legal.completeness.dpa} label={needsAcceptance ? t('legal.status.dpaNeedsAcceptance') : undefined} />} padded>
      <div className="space-y-4">
        <p className="text-sm text-muted">{t('legal.dpaIntro')}</p>
        <p className="text-sm font-medium text-ink">{status}</p>
        {currentIsDraft && <DraftBadge />}
        <div>
          <MyButton
            type="button"
            variant="secondary"
            size="sm"
            aria-expanded={showDoc}
            aria-controls="dpa-document"
            onClick={() => setShowDoc((v) => !v)}
          >
            {showDoc ? t('legal.dpaHide') : t('legal.dpaRead')}
          </MyButton>
        </div>
        {showDoc && doc && (
          <div id="dpa-document">
            <DocumentSections sections={doc.sections[lang]} />
          </div>
        )}
        {platform && (
          <div>
            <h3 className="text-sm font-bold mb-1">{t('legal.subProcessorsTitle')}</h3>
            <ul className="text-sm text-[#4a413b] space-y-1 list-disc pl-5">
              {platform.subProcessors.map((sp) => (
                <li key={sp.id}>{sp.name} — {sp.purpose[lang]} ({sp.location[lang]})</li>
              ))}
            </ul>
          </div>
        )}
        {needsAcceptance &&
          (legal.callerIsOwner ? (
            <div className="space-y-3 pt-2 border-t border-line-soft">
              <label className="flex items-start gap-2 text-sm text-[#4a413b]">
                <input
                  type="checkbox"
                  className="mt-0.5"
                  checked={confirmed}
                  onChange={(e) => setConfirmed(e.target.checked)}
                />
                {t('legal.dpaConfirm', { name: shopName })}
              </label>
              <MyButton type="button" isPending={isLoading} disabled={!confirmed} onClick={handleAccept}>
                {isLoading ? t('legal.dpaAccepting') : t('legal.dpaAccept')}
              </MyButton>
            </div>
          ) : (
            <p className="text-sm text-muted">{t('legal.dpaOwnerOnly')}</p>
          ))}
      </div>
    </Section>
  );
}

// ── Platform terms and conditions ──────────────────────────────────────────

function PlatformTermsCard({ shopId, shopName, legal, lang, countryCode }: {
  shopId: string;
  countryCode: string;
  shopName: string;
  legal: ShopLegalSettingsDto;
  lang: LegalLanguage;
}) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const [showDoc, setShowDoc] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const { data: doc } = useGetPlatformTermsDocumentQuery({}, { skip: !showDoc });
  const [acceptTerms, { isLoading }] = useAcceptPlatformTermsMutation();

  const { accepted, currentVersion } = legal.platformTerms;
  const status = platformTermsStatusLine(legal.platformTerms, t, i18n.language, countryCode);
  const needsAcceptance = currentVersion !== null && accepted?.version !== currentVersion;

  const handleAccept = async () => {
    if (currentVersion === null) return;
    try {
      await acceptTerms({ shopId, version: currentVersion }).unwrap();
      setConfirmed(false);
      toast.success(t('legal.saved'));
    } catch (err) {
      toast.error(errorMessage(err, t('legal.saveFailed')));
    }
  };

  if (currentVersion === null) {
    return (
      <Section id="platformTerms" title={t('legal.platformTermsTitle')} hint={<StatusBadge complete={false} tone="neutral" label={t('legal.status.platformTermsNone')} />} padded>
        <p className="text-sm text-muted">{t('legal.platformTermsNone')}</p>
      </Section>
    );
  }

  return (
    <Section id="platformTerms" title={t('legal.platformTermsTitle')} hint={<StatusBadge complete={legal.completeness.platformTermsAccepted} label={needsAcceptance ? t('legal.status.platformTermsNeedsAcceptance') : undefined} />} padded>
      <div className="space-y-4">
        <p className="text-sm text-muted">{t('legal.platformTermsIntro')}</p>
        <p className="text-sm font-medium text-ink">{status}</p>
        <div>
          <MyButton
            type="button"
            variant="secondary"
            size="sm"
            aria-expanded={showDoc}
            aria-controls="platform-terms-document"
            onClick={() => setShowDoc((v) => !v)}
          >
            {showDoc ? t('legal.platformTermsHide') : t('legal.platformTermsRead')}
          </MyButton>
        </div>
        {showDoc && doc && (
          <div id="platform-terms-document" className="max-h-96 overflow-y-auto whitespace-pre-wrap text-sm text-[#4a413b]">
            {doc.text[lang]}
          </div>
        )}
        {needsAcceptance &&
          (legal.callerIsOwner ? (
            <div className="space-y-3 pt-2 border-t border-line-soft">
              <label className="flex items-start gap-2 text-sm text-[#4a413b]">
                <input
                  type="checkbox"
                  className="mt-0.5"
                  checked={confirmed}
                  onChange={(e) => setConfirmed(e.target.checked)}
                />
                {t('legal.platformTermsConfirm', { name: shopName })}
              </label>
              <MyButton type="button" isPending={isLoading} disabled={!confirmed} onClick={handleAccept}>
                {isLoading ? t('legal.platformTermsAccepting') : t('legal.platformTermsAccept')}
              </MyButton>
            </div>
          ) : (
            <p className="text-sm text-muted">{t('legal.platformTermsOwnerOnly')}</p>
          ))}
      </div>
    </Section>
  );
}

// ── Impressum ──────────────────────────────────────────────────────────────

function ImpressumCard({ shopId, legal, shopAddress, countryCode }: {
  shopId: string;
  countryCode: string | null | undefined;
  legal: ShopLegalSettingsDto;
  shopAddress: { street?: string; postcode?: string; city?: string; country?: string } | undefined;
}) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const [updateLegal, { isLoading }] = useUpdateShopLegalMutation();
  const [draft, setDraft] = useState<ImpressumFields | null>(null);
  const [taxDraft, setTaxDraft] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const loaded: ImpressumFields = legal.impressum ?? {
    legalName: '', legalForm: 'sole_trader', representatives: '',
    street: shopAddress?.street ?? '', postcode: shopAddress?.postcode ?? '',
    city: shopAddress?.city ?? '', country: countryDisplayName(countryCode, i18n.language) || (shopAddress?.country ?? ''),
    phone: '', email: '', registerCourt: '', registerNumber: '', vatId: '', supervisoryAuthority: '',
  };
  const value = draft ?? loaded;
  const taxNumber = taxDraft ?? legal.taxNumber;
  const set = (key: ImpressumFieldKey, v: string) => setDraft({ ...value, [key]: v });
  const requiredKeys = requiredImpressumKeys(value.legalForm);
  // Nothing saved yet, but the form already holds an address taken from the shop.
  const addressPrefilled = legal.impressum === null
    && (['street', 'postcode', 'city', 'country'] as const).some((k) => loaded[k].trim() !== '');
  // Presentation only: hide fields the form already fills (server completeness is unchanged).
  const missingFields = legal.missingImpressumFields.filter((k) => value[k].trim() === '');

  const handleSave = async () => {
    setServerError(null);
    try {
      await updateLegal({ shopId, body: { impressum: value, taxNumber: taxNumber.trim() } }).unwrap();
      toast.success(t('legal.saved'));
    } catch (err) {
      const message = translateLegalError(err, t, t('legal.saveFailed'));
      setServerError(message);
      toast.error(message);
    }
  };

  const fieldInput = (key: ImpressumFieldKey) => (
    <MyInput
      key={key}
      label={t(`legal.f.${key}`)}
      type={key === 'email' ? 'email' : 'text'}
      maxLength={300}
      value={value[key]}
      markRequired={requiredKeys.has(key)}
      hint={key === 'vatId' ? t('legal.vatIdOrTaxHint') : undefined}
      onChange={(e) => set(key, e.target.value)}
    />
  );

  return (
    <Section id="impressum" title={t('legal.impressumTitle')} hint={<StatusBadge complete={legal.completeness.impressum} />} padded>
      <div className="space-y-4">
        <p className="text-sm text-muted">{t('legal.impressumHelp')}</p>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="legal-form" className="text-[13px] font-semibold text-[#4a413b]">{t('legal.f.legalForm')}</label>
          <select
            id="legal-form"
            className={SELECT_CLASS}
            value={value.legalForm}
            onChange={(e) => set('legalForm', e.target.value as LegalForm)}
          >
            {LEGAL_FORMS.map((f) => (
              <option key={f} value={f}>{t(`legal.form.${f}`)}</option>
            ))}
          </select>
        </div>
        {addressPrefilled && (
          <p className="text-sm text-[#8a5a00]">{t('legal.impressumAddressPrefilled')}</p>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {IMPRESSUM_TEXT_FIELDS.map(fieldInput)}
          <div className="flex flex-col gap-1">
            <MyInput
              label={t('legal.taxNumber')}
              maxLength={30}
              value={taxNumber}
              onChange={(e) => setTaxDraft(e.target.value)}
            />
            <p className="text-xs text-muted">{t('legal.taxNumberHelp')}</p>
            <p className="text-xs text-muted">{t('legal.taxOrVatRequired')}</p>
          </div>
        </div>
        {value.vatId.trim() === '' && taxNumber.trim() === '' && (
          <p className="text-sm text-[#8a5a00]">{t('legal.taxIdMissing')}</p>
        )}
        {missingFields.length > 0 && (
          <p className="text-sm text-[#8a5a00]">
            {t('legal.impressumMissing', {
              fields: missingFields.map((k) => t(`legal.f.${k}`)).join(', '),
            })}
          </p>
        )}
        {serverError && <p className="text-sm text-[#b42318]">{serverError}</p>}
        <MyButton type="button" onClick={handleSave} isPending={isLoading}>
          {isLoading ? t('legal.saving') : t('legal.impressumSave')}
        </MyButton>
      </div>
    </Section>
  );
}

function InvoiceLegalExtrasCard({ shopId, legal }: { shopId: string; legal: ShopLegalSettingsDto }) {
  const { t } = useTranslation();
  const toast = useToast();
  const [updateLegal, { isLoading }] = useUpdateShopLegalMutation();
  const [draft, setDraft] = useState<InvoiceLegalExtras | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const loaded = legal.invoiceLegalExtras ?? EMPTY_INVOICE_LEGAL_EXTRAS;
  const value = draft ?? loaded;
  const set = (key: keyof InvoiceLegalExtras, v: string) => setDraft({ ...value, [key]: v });

  const iban = value.iban.replace(/\s+/g, '').toUpperCase();
  const bic = value.bic.trim().toUpperCase();
  const ibanValid = iban === '' || IBAN_PATTERN.test(iban);
  const bicValid = bic === '' || BIC_PATTERN.test(bic);

  const handleSave = async () => {
    setServerError(null);
    try {
      await updateLegal({ shopId, body: { invoiceLegalExtras: value } }).unwrap();
      toast.success(t('legal.saved'));
    } catch (err) {
      const message = translateLegalError(err, t, t('legal.saveFailed'));
      setServerError(message);
      toast.error(message);
    }
  };

  const textField = (key: 'managingDirector' | 'court' | 'registerNumber') => (
    <MyInput
      key={key}
      label={t(`legal.f2.${key}`)}
      maxLength={300}
      value={value[key]}
      onChange={(e) => set(key, e.target.value)}
    />
  );

  return (
    <Section id="invoiceExtras" title={t('legal.invoiceExtrasTitle')} padded>
      <div className="space-y-4">
        <p className="text-sm text-muted">{t('legal.invoiceExtrasHelp')}</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {textField('managingDirector')}
          {textField('court')}
          {textField('registerNumber')}
          <div className="flex flex-col gap-1">
            <MyInput
              label={t('legal.f2.iban')}
              maxLength={300}
              value={value.iban}
              aria-invalid={ibanValid ? undefined : 'true'}
              aria-describedby={ibanValid ? undefined : 'iban-hint-error'}
              onChange={(e) => set('iban', e.target.value)}
            />
            {!ibanValid && <p id="iban-hint-error" className="text-sm text-[#8a5a00]">{t('legal.ibanFormatHint')}</p>}
          </div>
          <div className="flex flex-col gap-1">
            <MyInput
              label={t('legal.f2.bic')}
              maxLength={300}
              value={value.bic}
              aria-invalid={bicValid ? undefined : 'true'}
              aria-describedby={bicValid ? undefined : 'bic-hint-error'}
              onChange={(e) => set('bic', e.target.value)}
            />
            {!bicValid && <p id="bic-hint-error" className="text-sm text-[#8a5a00]">{t('legal.bicFormatHint')}</p>}
          </div>
        </div>
        {serverError && <p className="text-sm text-[#b42318]">{serverError}</p>}
        <MyButton type="button" onClick={handleSave} isPending={isLoading}>
          {isLoading ? t('legal.saving') : t('legal.invoiceExtrasSave')}
        </MyButton>
      </div>
    </Section>
  );
}

// ── Free-text documents ────────────────────────────────────────────────────

function TextEditor({ label, hint, confirmLabel, saved, max, minLength, onSave, saveLabel, countryCode }: {
  countryCode: string;
  label?: string;
  hint?: string;
  confirmLabel?: string;
  saved: LegalTextDto | null;
  max: number;
  minLength?: number;
  onSave: (text: string) => Promise<void>;
  saveLabel: string;
}) {
  const { t, i18n } = useTranslation();
  const [draft, setDraft] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const value = draft ?? saved?.text ?? '';
  const trimmedLength = value.trim().length;
  const [confirmed, setConfirmed] = useState(false);
  const hasChanged = draft !== null && draft !== (saved?.text ?? '');
  const needsConfirm = Boolean(confirmLabel) && hasChanged && value.trim().length > 0;

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onSave(value);
      setConfirmed(false);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-2">
      <MyTextarea
        label={label}
        hint={hint}
        rows={12}
        className="max-h-[420px] overflow-y-auto"
        maxLength={max}
        value={value}
        onChange={(e) => {
          setDraft(e.target.value);
          setConfirmed(false);
        }}
      />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
        <span>{t('legal.charCount', { count: value.length, max })}</span>
        {minLength !== undefined && trimmedLength < minLength && (
          <span className="text-[#8a5a00]">{t('legal.minLength', { min: minLength })}</span>
        )}
        {saved && (
          <span>
            {t('legal.revision', {
              revision: saved.revision,
              date: formatShopDate(saved.updatedAt, i18n.language, countryCode),
            })}
          </span>
        )}
      </div>
      {needsConfirm && (
        <label className="flex items-start gap-2 text-sm text-[#4a413b]">
          <input type="checkbox" className="mt-0.5" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
          {confirmLabel}
        </label>
      )}
      <MyButton type="button" onClick={handleSave} isPending={isSaving} disabled={needsConfirm && !confirmed}>
        {isSaving ? t('legal.saving') : saveLabel}
      </MyButton>
    </div>
  );
}

function useSaveLegal(shopId: string) {
  const { t } = useTranslation();
  const toast = useToast();
  const [updateLegal] = useUpdateShopLegalMutation();
  return async (body: UpdateShopLegalBody) => {
    try {
      await updateLegal({ shopId, body }).unwrap();
      toast.success(t('legal.saved'));
    } catch (err) {
      toast.error(translateLegalError(err, t, t('legal.saveFailed')));
    }
  };
}

function TextCard({ id, kind, title, complete, saved, guideCount, shopId, countryCode }: {
  countryCode: string;
  id: string;
  kind: 'terms' | 'withdrawal';
  title: string;
  complete: boolean;
  saved: LegalTextDto | null;
  guideCount: number;
  shopId: string;
}) {
  const { t } = useTranslation();
  const [showGuide, setShowGuide] = useState(false);
  const save = useSaveLegal(shopId);
  const guideKey = kind === 'terms' ? 'legal.termsGuide' : 'legal.withdrawalGuide';

  return (
    <Section id={id} title={title} hint={<StatusBadge complete={complete} />} padded>
      <div className="space-y-4">
        <div>
          <button
            type="button"
            aria-expanded={showGuide}
            className="text-sm font-semibold text-[#4a413b] underline"
            onClick={() => setShowGuide((v) => !v)}
          >
            {t('legal.showGuide')}
          </button>
          {showGuide && (
            <div className="mt-2 space-y-2">
              <ul className="text-sm text-[#4a413b] space-y-1 list-disc pl-5">
                {Array.from({ length: guideCount }, (_, i) => (
                  <li key={i}>{t(`${guideKey}.${i + 1}`)}</li>
                ))}
              </ul>
              <p className="text-xs text-[#8a7f77]">{t('legal.notLegalAdvice')}</p>
            </div>
          )}
        </div>
        <TextEditor
          countryCode={countryCode}
          saved={saved}
          max={LEGAL_TEXT_MAX_CHARS[kind]}
          minLength={MIN_LEGAL_TEXT_CHARS}
          saveLabel={t('legal.textSave')}
          onSave={(text) => save({ [kind]: text })}
        />
      </div>
    </Section>
  );
}

// ── Privacy ────────────────────────────────────────────────────────────────

function PrivacyCard({ shopId, slug, legal, lang, countryCode }: { shopId: string; slug: string; legal: ShopLegalSettingsDto; lang: LegalLanguage; countryCode: string }) {
  const { t, i18n } = useTranslation();
  const toast = useToast();
  const save = useSaveLegal(shopId);
  const base = getShopBaseUrl();
  const [confirmed, setConfirmed] = useState(false);
  const canGenerate = legal.completeness.impressum && legal.platformIdentityComplete;
  const { data: doc } = useGetShopPrivacyNoticePreviewQuery({ shopId }, { skip: !canGenerate });
  const [acceptPrivacyNotice, { isLoading }] = useAcceptPrivacyNoticeMutation();

  const { accepted, currentVersion, currentIsDraft } = legal.privacyNotice;
  const needsAgreement = accepted?.version !== currentVersion;

  const handleAgree = async () => {
    try {
      await acceptPrivacyNotice({ shopId, version: currentVersion }).unwrap();
      setConfirmed(false);
      toast.success(t('legal.saved'));
    } catch (err) {
      toast.error(errorMessage(err, t('legal.saveFailed')));
    }
  };

  return (
    <Section id="privacy" title={t('legal.privacyTitle')} hint={<StatusBadge complete={legal.completeness.privacyNotice} label={canGenerate && needsAgreement ? t('legal.status.privacyNotAccepted') : undefined} />} padded>
      <div className="space-y-4">
        <p className="text-sm text-muted">{t('legal.privacyHelp')}</p>
        {currentIsDraft && <DraftBadge />}
        {!legal.completeness.impressum ? (
          <p className="text-sm text-[#8a5a00]">{t('legal.privacyUnavailable')}</p>
        ) : !legal.platformIdentityComplete ? (
          <p className="text-sm text-[#8a5a00]">{t('legal.privacyPlatformMissing')}</p>
        ) : (
          <>
            {doc?.available && (
              <div id="privacy-document">
                <DocumentSections sections={doc.sections[lang]} />
              </div>
            )}
            {needsAgreement ? (
              <div className="space-y-3 rounded-xl border border-[#f1dfae] bg-[#fff6e0] p-4">
                <h3 className="text-sm font-bold text-[#5c3c00]">{t('legal.privacyWarningTitle')}</h3>
                <p className="text-sm text-[#5c3c00]">{t('legal.privacyWarningBody')}</p>
                {legal.callerIsOwner ? (
                  <>
                    <label className="flex items-start gap-2 text-sm text-[#5c3c00]">
                      <input type="checkbox" className="mt-0.5" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
                      {t('legal.privacyAgreeCheckbox')}
                    </label>
                    <MyButton type="button" isPending={isLoading} disabled={!confirmed} onClick={handleAgree}>
                      {isLoading ? t('legal.privacyAgreeing') : t('legal.privacyAgreeButton')}
                    </MyButton>
                  </>
                ) : (
                  <p className="text-sm text-[#5c3c00]">{t('legal.privacyOwnerOnly')}</p>
                )}
              </div>
            ) : (
              <p className="text-sm font-medium text-ink">
                {t('legal.privacyAgreedOn', {
                  date: formatShopDate(accepted.acceptedAt, i18n.language, countryCode),
                  name: accepted.shopNameAtAcceptance,
                })}
              </p>
            )}
          </>
        )}
        {canGenerate && (
          <a
            href={`${base}/shops/${slug}/legal/privacy`}
            target="_blank"
            rel="noreferrer"
            className="text-sm font-medium text-ink underline"
          >
            {t('legal.viewOnStorefront')}
          </a>
        )}
        <TextEditor
          countryCode={countryCode}
          label={t('legal.privacyAddition')}
          saved={legal.privacyAddition}
          max={LEGAL_TEXT_MAX_CHARS.privacyAddition}
          saveLabel={t('legal.textSave')}
          hint={t('legal.privacyAdditionHint')}
          confirmLabel={t('legal.privacyAdditionConfirm')}
          // The confirmation tick is a UI-only gate: updateShopLegal has no "confirmed" concept.
          // Backend follow-up (additive): optional `privacyAdditionConfirmed?: boolean` in UpdateShopLegalBody.
          onSave={(text) => save({ privacyAddition: text })}
        />
      </div>
    </Section>
  );
}

// ── Data export and erasure ────────────────────────────────────────────────

function DataCard({ shopId, slug, legal }: { shopId: string; slug: string; legal: ShopLegalSettingsDto }) {
  const { t } = useTranslation();
  const toast = useToast();
  const [fetchExport] = useLazyGetShopDataExportQuery();
  const [eraseCustomer, { isLoading: isErasing }] = useEraseCustomerMutation();
  const [exportingKind, setExportingKind] = useState<'json' | 'orders' | 'customers' | null>(null);
  const exporting = exportingKind !== null;
  const [email, setEmail] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [confirmTyped, setConfirmTyped] = useState('');

  const handleExport = async (kind: 'json' | 'orders' | 'customers') => {
    setExportingKind(kind);
    try {
      const data = await fetchExport({ shopId }).unwrap();
      const day = new Date().toISOString().slice(0, 10);
      if (kind === 'json') {
        downloadFile(`${slug}-export-${day}.json`, JSON.stringify(data, null, 2), 'application/json');
      } else if (kind === 'orders') {
        downloadFile(`${slug}-orders-${day}.csv`, buildOrdersCsv(data), 'text/csv;charset=utf-8');
      } else {
        downloadFile(`${slug}-customers-${day}.csv`, buildCustomersCsv(data), 'text/csv;charset=utf-8');
      }
    } catch {
      toast.error(t('legal.exportFailed'));
    } finally {
      setExportingKind(null);
    }
  };

  const handleErase = async () => {
    const trimmed = email.trim();
    if (!trimmed) return;
    try {
      const result = await eraseCustomer({ shopId, email: trimmed }).unwrap();
      toast.success(t('legal.eraseDone', { count: result.anonymisedOrderCount }));
      setEmail('');
      setConfirmOpen(false);
      setConfirmTyped('');
    } catch (err) {
      toast.error(errorMessage(err, t('legal.eraseFailed')));
    }
  };

  return (
    <Section id="data" title={t('legal.dataTitle')} padded>
      <div className="space-y-6">
        {!legal.callerIsOwner ? (
          <p className="text-sm text-muted">{t('legal.ownerOnly')}</p>
        ) : (
          <>
            <div className="space-y-3">
              <p className="text-sm text-muted">{t('legal.dataHelp')}</p>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ['json', 'legal.exportJson'],
                    ['orders', 'legal.exportOrders'],
                    ['customers', 'legal.exportCustomers'],
                  ] as const
                ).map(([kind, label]) => (
                  <MyButton
                    key={kind}
                    type="button"
                    variant="secondary"
                    isPending={exportingKind === kind}
                    disabled={exporting}
                    onClick={() => handleExport(kind)}
                  >
                    <Download size={14} className="mr-1.5" />
                    {t(label)}
                  </MyButton>
                ))}
              </div>
              {exporting && <p className="text-xs text-[#8a7f77]">{t('legal.exporting')}</p>}
            </div>
            <div className="space-y-3 pt-4 border-t border-line-soft">
              <h3 className="text-sm font-bold">{t('legal.eraseTitle')}</h3>
              <p className="text-sm text-muted">{t('legal.eraseHelp')}</p>
              <MyInput
                label={t('legal.eraseEmail')}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <MyButton type="button" variant="danger" disabled={!email.trim()} onClick={() => setConfirmOpen(true)}>
                {t('legal.eraseButton')}
              </MyButton>
              {confirmOpen && (
                <div className="space-y-3 rounded-xl bg-[#fbe6dc] p-4">
                  <MyInput
                    label={t('legal.eraseTypeToConfirm', { email: email.trim() })}
                    aria-label={t('legal.eraseTypeToConfirm', { email: email.trim() })}
                    value={confirmTyped}
                    onChange={(e) => setConfirmTyped(e.target.value)}
                  />
                  <div className="flex flex-wrap gap-2">
                    <MyButton
                      type="button"
                      variant="danger"
                      isPending={isErasing}
                      disabled={!isEraseEmailMatch(confirmTyped, email)}
                      onClick={handleErase}
                    >
                      {t('legal.eraseConfirmButton')}
                    </MyButton>
                    <MyButton
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        setConfirmOpen(false);
                        setConfirmTyped('');
                      }}
                    >
                      {t('legal.eraseCancel')}
                    </MyButton>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </Section>
  );
}

// ── Page ───────────────────────────────────────────────────────────────────

export function LegalPage() {
  usePageTitle('nav.legal');
  const { shopId } = useParams<{ shopId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { t, i18n } = useTranslation();
  const { data: shop } = useGetShopByIdQuery({ shopId: shopId! });
  const canManage = (shop?.callerPermissions ?? []).includes('manage_shop');
  const { data: legal, isError } = useGetShopLegalQuery({ shopId: shopId! }, { skip: !canManage });
  const { data: platform } = useGetPlatformLegalQuery();
  const lang: LegalLanguage = i18n.language.startsWith('de') ? 'de' : 'en';
  const pageToast = useToast();

  // Once the last overdue document is accepted the shop refetches and the offline reason clears;
  // tell the owner they can switch the shop back on.
  const offlineReason = shop?.legalWarning?.offlineReason ?? null;
  const prevOfflineReason = useRef(offlineReason);
  useEffect(() => {
    if (prevOfflineReason.current === 'legal_overdue' && offlineReason === null) {
      pageToast.success(t('legal.canGoOnlineNow'));
    }
    prevOfflineReason.current = offlineReason;
  }, [offlineReason, pageToast, t]);

  if (shop && !canManage) {
    return (
      <div className="max-w-3xl">
        <PageHeader eyebrow={t('nav.group.shop')} title={t('nav.legal')} />
        <Section padded>
          <p className="text-sm text-[#4a413b]">{t('legal.accessDenied')}</p>
        </Section>
      </div>
    );
  }

  if (isError) return <p className="text-sm text-[#b42318]">{t('legal.loadError')}</p>;
  if (!legal || !shop) return <MySpinner label={t('legal.loading')} />;

  const sections = buildLegalSections({ legal, t, lang, countryCode: shop.countryCode, platformName: platform?.platformName });
  const requested = parseLegalSection(searchParams.get('section'));
  const active: LegalSectionKey = sections.some((s) => s.key === requested) ? requested : 'dpa';
  const selectSection = (key: LegalSectionKey) => {
    setSearchParams({ section: key }, { replace: true });
  };

  return (
    <div>
      <PageHeader eyebrow={t('nav.group.shop')} title={t('nav.legal')} description={t('legal.subtitle')} />
      <div className="md:flex md:items-start md:gap-8">
        <SettingsSectionNav<LegalSectionKey>
          label={t('legal.navLabel')}
          sections={sections}
          activeKey={active}
          onSelect={selectSection}
        />
        <div className="flex max-w-[720px] min-w-0 flex-1 flex-col gap-4">
          {active === 'platformTerms' && (
            <PlatformTermsCard shopId={shopId!} shopName={shop.name ?? ''} legal={legal} lang={lang} countryCode={shop.countryCode} />
          )}
          {active === 'dpa' && (
            <DpaCard shopId={shopId!} shopName={shop.name ?? ''} legal={legal} lang={lang} countryCode={shop.countryCode} />
          )}
          {active === 'impressum' && <ImpressumCard shopId={shopId!} legal={legal} shopAddress={shop.address} countryCode={shop.countryCode} />}
          {active === 'terms' && (
            <TextCard
              id="terms" kind="terms" title={t('legal.termsTitle')} shopId={shopId!} countryCode={shop.countryCode}
              complete={legal.completeness.terms} saved={legal.terms} guideCount={TERMS_GUIDE_COUNT}
            />
          )}
          {active === 'withdrawal' && (
            <TextCard
              id="withdrawal" kind="withdrawal" title={t('legal.withdrawalTitle')} shopId={shopId!} countryCode={shop.countryCode}
              complete={legal.completeness.withdrawal} saved={legal.withdrawal} guideCount={WITHDRAWAL_GUIDE_COUNT}
            />
          )}
          {active === 'privacy' && <PrivacyCard shopId={shopId!} slug={shop.slug ?? ''} legal={legal} lang={lang} countryCode={shop.countryCode} />}
          {active === 'invoiceExtras' && <InvoiceLegalExtrasCard shopId={shopId!} legal={legal} />}
          {active === 'data' && <DataCard shopId={shopId!} slug={shop.slug ?? ''} legal={legal} />}
        </div>
      </div>
    </div>
  );
}

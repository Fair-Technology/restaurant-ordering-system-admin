import { api } from './api';
import type { MenuLanguage } from './api';

export type LegalLanguage = MenuLanguage;

export const LEGAL_FORMS = ['sole_trader', 'ek', 'gbr', 'ohg', 'kg', 'gmbh', 'ug', 'other'] as const;
export type LegalForm = (typeof LEGAL_FORMS)[number];

export interface ImpressumFields {
  legalName: string;
  legalForm: LegalForm;
  representatives: string;
  street: string;
  postcode: string;
  city: string;
  country: string;
  phone: string;
  email: string;
  registerCourt: string;
  registerNumber: string;
  vatId: string;
  supervisoryAuthority: string;
}
export type ImpressumFieldKey = keyof ImpressumFields;

// Mirrors rs-backend/src/domain/legal/impressum.ts (source of truth) — keep in sync.
export const FORMS_NEEDING_REPRESENTATIVES: readonly LegalForm[] = ['gbr', 'ohg', 'kg', 'gmbh', 'ug'];
export const FORMS_NEEDING_REGISTER: readonly LegalForm[] = ['ek', 'ohg', 'kg', 'gmbh', 'ug'];
export const BASE_REQUIRED_IMPRESSUM_KEYS: readonly ImpressumFieldKey[] = ['legalName', 'street', 'postcode', 'city', 'country', 'phone', 'email'];

/** Optional, invoice-only details; never shown in the public Impressum. '' = not given. */
export interface InvoiceLegalExtras {
  managingDirector: string;
  court: string;
  registerNumber: string;
  iban: string;
  bic: string;
}

export const EMPTY_INVOICE_LEGAL_EXTRAS: InvoiceLegalExtras = {
  managingDirector: '',
  court: '',
  registerNumber: '',
  iban: '',
  bic: '',
};

export const LEGAL_TEXT_MAX_CHARS = { terms: 20000, withdrawal: 10000, privacyAddition: 5000 } as const;
export const MIN_LEGAL_TEXT_CHARS = 50;

export interface DpaAcceptance {
  version: string;
  acceptedAt: string;
  acceptedByUserId: string;
  shopNameAtAcceptance: string;
}

export interface PrivacyNoticeAcceptance {
  version: string;
  acceptedAt: string;
  acceptedByUserId: string;
  shopNameAtAcceptance: string;
}

export interface PlatformTermsAcceptance {
  version: string;
  acceptedAt: string;
  acceptedByUserId: string;
  shopNameAtAcceptance: string;
}

/** Superadmin-authored, flat text per language (no sections). */
export interface PlatformTermsDocument {
  version: string;
  text: Record<LegalLanguage, string>;
  publishedAt: string;
  publishedBy: string;
  publishedByLabel: string;
  versionLabel: string;
}

export interface LegalTextDto {
  text: string;
  revision: number;
  updatedAt: string;
}

export interface ShopLegalSettingsDto {
  impressum: ImpressumFields | null;
  terms: LegalTextDto | null;
  withdrawal: LegalTextDto | null;
  privacyAddition: LegalTextDto | null;
  missingImpressumFields: ImpressumFieldKey[];
  completeness: { dpa: boolean; impressum: boolean; terms: boolean; withdrawal: boolean; privacyNotice: boolean; platformTermsAccepted: boolean };
  dpa: { currentVersion: string; currentIsDraft: boolean; accepted: DpaAcceptance | null; needsAcceptance: boolean; appliesFrom: string | null; blocking: boolean };
  privacyNotice: { currentVersion: string; currentIsDraft: boolean; accepted: PrivacyNoticeAcceptance | null; needsAcceptance: boolean; appliesFrom: string | null; blocking: boolean };
  platformTerms: { currentVersion: string | null; currentVersionLabel: string | null; accepted: PlatformTermsAcceptance | null; needsAcceptance: boolean; appliesFrom: string | null; blocking: boolean };
  platformIdentityComplete: boolean;
  callerIsOwner: boolean;
  taxNumber: string;
  invoiceLegalExtras: InvoiceLegalExtras | null;
}

export interface UpdateShopLegalBody {
  impressum?: ImpressumFields;
  terms?: string;
  withdrawal?: string;
  privacyAddition?: string;
  taxNumber?: string;
  invoiceLegalExtras?: InvoiceLegalExtras;
}

export interface LegalSection {
  heading: string;
  paragraphs: string[];
}

export interface ShopPrivacyNoticePreviewDto {
  templateVersion: string;
  isDraft: boolean;
  available: boolean;
  sections: Record<LegalLanguage, LegalSection[]>;
}

export interface PlatformDocument {
  version: string;
  isDraft: boolean;
  publishedAt: string;
  title: Record<LegalLanguage, string>;
  sections: Record<LegalLanguage, LegalSection[]>;
}

export interface SubProcessor {
  id: 'azure' | 'entra' | 'acs';
  name: string;
  purpose: Record<LegalLanguage, string>;
  location: Record<LegalLanguage, string>;
}

export interface PlatformLegalPublicDto {
  platformName: string;
  salesSiteUrl: string | null;
  operator: { legalName: string; address: string; email: string };
  euRepresentative: { name: string; address: string; email: string } | null;
  subProcessors: SubProcessor[];
  currentDpaVersion: string;
  currentDpaIsDraft: boolean;
}

export interface ExportCustomer {
  name: string;
  email: string;
  phone: string;
  orderCount: number;
  firstOrderAt: string;
  lastOrderAt: string;
}

export interface ExportOrderItem {
  productName: string;
  quantity: number;
}

// The export mirrors the backend's stored order minus customerNotes. Only the
// fields the CSV needs are typed; the JSON download passes the rest through.
export interface ExportOrder {
  id: string;
  orderRef: string;
  createdAt: string;
  state: string;
  fulfilmentMode: string;
  payment: { method: string; status: string; stripePaymentIntentId: string | null };
  currency: string;
  subtotalCents: number;
  totalCents?: number;
  charges?: { kind: string; grossCents: number }[];
  discount?: { code: string; cents: number } | null;
  deliveryAddress?: { street: string; postcode: string; city: string } | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerAddress?: { street: string; postcode: string; city: string; country: string } | null;
  items: ExportOrderItem[];
}

export interface ShopDataExportDto {
  formatVersion: 1;
  exportedAt: string;
  shop: {
    id: string;
    slug: string;
    name: string;
    countryCode: string;
    currency: string;
    timezone: string;
    address: unknown;
    openingHours: unknown;
    menuLanguages: MenuLanguage[];
    impressum: ImpressumFields | null;
    terms: string | null;
    withdrawal: string | null;
    privacyAddition: string | null;
  };
  categories: unknown[];
  products: unknown[];
  orders: ExportOrder[];
  customers: ExportCustomer[];
}

export interface EraseCustomerResultDto {
  anonymisedOrderCount: number;
}

export const legalApi = api.injectEndpoints({
  endpoints: (build) => ({
    getShopLegal: build.query<ShopLegalSettingsDto, { shopId: string }>({
      query: ({ shopId }) => ({ url: `/shops/${shopId}/legal` }),
      providesTags: (_r, _e, { shopId }) => [{ type: 'Legal' as const, id: shopId }],
    }),
    updateShopLegal: build.mutation<ShopLegalSettingsDto, { shopId: string; body: UpdateShopLegalBody }>({
      query: ({ shopId, body }) => ({ url: `/shops/${shopId}/legal`, method: 'PATCH', body }),
      invalidatesTags: (_r, _e, { shopId }) => [
        { type: 'Legal' as const, id: shopId },
        'Shops' as const,
      ],
    }),
    acceptDpa: build.mutation<ShopLegalSettingsDto, { shopId: string; version: string }>({
      query: ({ shopId, version }) => ({
        url: `/shops/${shopId}/dpa-acceptance`,
        method: 'POST',
        body: { version },
      }),
      invalidatesTags: (_r, _e, { shopId }) => [
        { type: 'Legal' as const, id: shopId },
        'Shops' as const,
      ],
    }),
    acceptPrivacyNotice: build.mutation<ShopLegalSettingsDto, { shopId: string; version: string }>({
      query: ({ shopId, version }) => ({
        url: `/shops/${shopId}/privacy-notice-acceptance`,
        method: 'POST',
        body: { version },
      }),
      invalidatesTags: (_r, _e, { shopId }) => [
        { type: 'Legal' as const, id: shopId },
        'Shops' as const,
      ],
    }),
    getShopPrivacyNoticePreview: build.query<ShopPrivacyNoticePreviewDto, { shopId: string }>({
      query: ({ shopId }) => ({ url: `/shops/${shopId}/legal/privacy-notice-preview` }),
    }),
    getDpaDocument: build.query<PlatformDocument, { version?: string }>({
      query: ({ version }) => ({ url: '/legal/dpa', params: version ? { version } : undefined }),
    }),
    getPlatformTermsDocument: build.query<PlatformTermsDocument | null, { version?: string }>({
      query: ({ version }) => ({ url: '/legal/platform-terms', params: version ? { version } : undefined }),
      providesTags: ['Legal' as const],
    }),
    acceptPlatformTerms: build.mutation<ShopLegalSettingsDto, { shopId: string; version: string }>({
      query: ({ shopId, version }) => ({
        url: `/shops/${shopId}/platform-terms-acceptance`,
        method: 'POST',
        body: { version },
      }),
      invalidatesTags: (_r, _e, { shopId }) => [
        { type: 'Legal' as const, id: shopId },
        'Shops' as const,
      ],
    }),
    getPlatformLegal: build.query<PlatformLegalPublicDto, void>({
      query: () => ({ url: '/legal/platform' }),
    }),
    getShopDataExport: build.query<ShopDataExportDto, { shopId: string }>({
      query: ({ shopId }) => ({ url: `/shops/${shopId}/data-export` }),
      keepUnusedDataFor: 0,
    }),
    eraseCustomer: build.mutation<EraseCustomerResultDto, { shopId: string; email: string }>({
      query: ({ shopId, email }) => ({
        url: `/shops/${shopId}/customer-erasure`,
        method: 'POST',
        body: { email },
      }),
    }),
  }),
  // The generated client (api.ts) already registers these names with
  // OpenAPI body shapes (queryArg.body / queryArg.<name>Body). Without
  // overrideExisting RTK keeps the generated definition and our payloads
  // are dropped, so the request goes out with an empty body.
  overrideExisting: true,
});

export const {
  useGetShopLegalQuery,
  useUpdateShopLegalMutation,
  useAcceptDpaMutation,
  useAcceptPrivacyNoticeMutation,
  useGetShopPrivacyNoticePreviewQuery,
  useGetDpaDocumentQuery,
  useGetPlatformTermsDocumentQuery,
  useAcceptPlatformTermsMutation,
  useGetPlatformLegalQuery,
  useLazyGetShopDataExportQuery,
  useEraseCustomerMutation,
} = legalApi;

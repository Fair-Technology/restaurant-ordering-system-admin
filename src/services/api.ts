import { baseApi as api } from "./baseApi";
export const addTagTypes = [
  "Orders",
  "Legal",
  "Reports",
  "Plans",
  "Platform",
  "Content Reports",
  "Cover Image Library",
  "Reference Lists",
  "Products",
  "Shops",
  "Audit",
  "Catalog",
  "Categories",
  "Combos",
  "Shop Cover Image",
  "Data Privacy",
  "Promotions",
  "Shop Logo",
  "OptionGroups",
  "Usage",
  "Product Images",
  "Staff",
  "Stripe",
  "Subscriptions",
  "Users",
  "Webhooks",
] as const;
const injectedRtkApi = api
  .enhanceEndpoints({
    addTagTypes,
  })
  .injectEndpoints({
    endpoints: (build) => ({
      cancelCustomerOrder: build.mutation<
        CancelCustomerOrderApiResponse,
        CancelCustomerOrderApiArg
      >({
        query: (queryArg) => ({
          url: `/customer-orders/${queryArg.orderId}/cancel`,
          method: "POST",
          body: queryArg.body,
        }),
        invalidatesTags: ["Orders"],
      }),
      viewCustomerDocument: build.mutation<
        ViewCustomerDocumentApiResponse,
        ViewCustomerDocumentApiArg
      >({
        query: (queryArg) => ({
          url: `/customer-orders/${queryArg.orderId}/documents/${queryArg.documentId}`,
          method: "POST",
          body: queryArg.body,
        }),
        invalidatesTags: ["Orders"],
      }),
      viewCustomerOrder: build.mutation<
        ViewCustomerOrderApiResponse,
        ViewCustomerOrderApiArg
      >({
        query: (queryArg) => ({
          url: `/customer-orders/${queryArg.orderId}/view`,
          method: "POST",
          body: queryArg.body,
        }),
        invalidatesTags: ["Orders"],
      }),
      getDpaDocument: build.query<
        GetDpaDocumentApiResponse,
        GetDpaDocumentApiArg
      >({
        query: (queryArg) => ({
          url: `/legal/dpa`,
          params: {
            version: queryArg.version,
          },
        }),
        providesTags: ["Legal"],
      }),
      getPlatformLegal: build.query<
        GetPlatformLegalApiResponse,
        GetPlatformLegalApiArg
      >({
        query: () => ({ url: `/legal/platform` }),
        providesTags: ["Legal"],
      }),
      getPlatformTermsDocument: build.query<
        GetPlatformTermsDocumentApiResponse,
        GetPlatformTermsDocumentApiArg
      >({
        query: (queryArg) => ({
          url: `/legal/platform-terms`,
          params: {
            version: queryArg.version,
          },
        }),
        providesTags: ["Legal"],
      }),
      createOrder: build.mutation<CreateOrderApiResponse, CreateOrderApiArg>({
        query: (queryArg) => ({
          url: `/orders`,
          method: "POST",
          body: queryArg.checkoutRequestDto,
        }),
        invalidatesTags: ["Orders"],
      }),
      getOrderByPaymentIntent: build.query<
        GetOrderByPaymentIntentApiResponse,
        GetOrderByPaymentIntentApiArg
      >({
        query: (queryArg) => ({
          url: `/orders/by-payment-intent/${queryArg.paymentIntentId}`,
        }),
        providesTags: ["Orders"],
      }),
      quoteBasket: build.mutation<QuoteBasketApiResponse, QuoteBasketApiArg>({
        query: (queryArg) => ({
          url: `/orders/quote`,
          method: "POST",
          body: queryArg.quoteBasketRequestDto,
        }),
        invalidatesTags: ["Orders"],
      }),
      getOwnerOverview: build.query<
        GetOwnerOverviewApiResponse,
        GetOwnerOverviewApiArg
      >({
        query: () => ({ url: `/owner/overview` }),
        providesTags: ["Reports"],
      }),
      createPlan: build.mutation<CreatePlanApiResponse, CreatePlanApiArg>({
        query: (queryArg) => ({
          url: `/plans`,
          method: "POST",
          body: queryArg.createPlanRequestDto,
        }),
        invalidatesTags: ["Plans"],
      }),
      getPlans: build.query<GetPlansApiResponse, GetPlansApiArg>({
        query: (queryArg) => ({
          url: `/plans`,
          params: {
            includeHidden: queryArg.includeHidden,
          },
        }),
        providesTags: ["Plans"],
      }),
      getPlan: build.query<GetPlanApiResponse, GetPlanApiArg>({
        query: (queryArg) => ({ url: `/plans/${queryArg.planId}` }),
        providesTags: ["Plans"],
      }),
      updatePlan: build.mutation<UpdatePlanApiResponse, UpdatePlanApiArg>({
        query: (queryArg) => ({
          url: `/plans/${queryArg.planId}`,
          method: "PATCH",
          body: queryArg.updatePlanRequestDto,
        }),
        invalidatesTags: ["Plans"],
      }),
      getPlanPricing: build.query<
        GetPlanPricingApiResponse,
        GetPlanPricingApiArg
      >({
        query: (queryArg) => ({ url: `/plans/${queryArg.planId}/pricing` }),
        providesTags: ["Plans"],
      }),
      setPlanPricing: build.mutation<
        SetPlanPricingApiResponse,
        SetPlanPricingApiArg
      >({
        query: (queryArg) => ({
          url: `/plans/${queryArg.planId}/pricing`,
          method: "POST",
          body: queryArg.setPlanPricingRequestDto,
        }),
        invalidatesTags: ["Plans"],
      }),
      getSystemConfig: build.query<
        GetSystemConfigApiResponse,
        GetSystemConfigApiArg
      >({
        query: () => ({ url: `/platform/config` }),
        providesTags: ["Platform"],
      }),
      updateSystemConfig: build.mutation<
        UpdateSystemConfigApiResponse,
        UpdateSystemConfigApiArg
      >({
        query: (queryArg) => ({
          url: `/platform/config`,
          method: "PATCH",
          body: queryArg.updateSystemConfigRequestDto,
        }),
        invalidatesTags: ["Platform"],
      }),
      previewAuditLogRetention: build.query<
        PreviewAuditLogRetentionApiResponse,
        PreviewAuditLogRetentionApiArg
      >({
        query: (queryArg) => ({
          url: `/platform/config/audit-log-retention-preview`,
          params: {
            days: queryArg.days,
          },
        }),
        providesTags: ["Platform"],
      }),
      listContentReports: build.query<
        ListContentReportsApiResponse,
        ListContentReportsApiArg
      >({
        query: (queryArg) => ({
          url: `/platform/content-reports`,
          params: {
            status: queryArg.status,
            page: queryArg.page,
            pageSize: queryArg.pageSize,
          },
        }),
        providesTags: ["Content Reports"],
      }),
      decideContentReport: build.mutation<
        DecideContentReportApiResponse,
        DecideContentReportApiArg
      >({
        query: (queryArg) => ({
          url: `/platform/content-reports/${queryArg.reportId}/decision`,
          method: "POST",
          body: queryArg.decideContentReportBody,
        }),
        invalidatesTags: ["Content Reports"],
      }),
      executeListCoverImageLibraryForPlatform: build.query<
        ExecuteListCoverImageLibraryForPlatformApiResponse,
        ExecuteListCoverImageLibraryForPlatformApiArg
      >({
        query: () => ({ url: `/platform/cover-images` }),
        providesTags: ["Cover Image Library"],
      }),
      executeRegisterCoverLibraryImage: build.mutation<
        ExecuteRegisterCoverLibraryImageApiResponse,
        ExecuteRegisterCoverLibraryImageApiArg
      >({
        query: (queryArg) => ({
          url: `/platform/cover-images`,
          method: "POST",
          body: queryArg.registerCoverLibraryImageRequestDto,
        }),
        invalidatesTags: ["Cover Image Library"],
      }),
      executeDeleteCoverLibraryImage: build.mutation<
        ExecuteDeleteCoverLibraryImageApiResponse,
        ExecuteDeleteCoverLibraryImageApiArg
      >({
        query: (queryArg) => ({
          url: `/platform/cover-images/${queryArg.imageId}`,
          method: "DELETE",
        }),
        invalidatesTags: ["Cover Image Library"],
      }),
      executeRenameCoverLibraryImage: build.mutation<
        ExecuteRenameCoverLibraryImageApiResponse,
        ExecuteRenameCoverLibraryImageApiArg
      >({
        query: (queryArg) => ({
          url: `/platform/cover-images/${queryArg.imageId}`,
          method: "PATCH",
          body: queryArg.body,
        }),
        invalidatesTags: ["Cover Image Library"],
      }),
      executeSetDefaultCoverLibraryImage: build.mutation<
        ExecuteSetDefaultCoverLibraryImageApiResponse,
        ExecuteSetDefaultCoverLibraryImageApiArg
      >({
        query: (queryArg) => ({
          url: `/platform/cover-images/${queryArg.imageId}/default`,
          method: "POST",
        }),
        invalidatesTags: ["Cover Image Library"],
      }),
      executeGenerateCoverLibraryUploadUrl: build.mutation<
        ExecuteGenerateCoverLibraryUploadUrlApiResponse,
        ExecuteGenerateCoverLibraryUploadUrlApiArg
      >({
        query: (queryArg) => ({
          url: `/platform/cover-images/upload-url`,
          method: "POST",
          body: queryArg.generateCoverLibraryUploadUrlRequestDto,
        }),
        invalidatesTags: ["Cover Image Library"],
      }),
      getDashboardAttention: build.query<
        GetDashboardAttentionApiResponse,
        GetDashboardAttentionApiArg
      >({
        query: () => ({ url: `/platform/dashboard/attention` }),
        providesTags: ["Platform"],
      }),
      getPlatformLegalIdentity: build.query<
        GetPlatformLegalIdentityApiResponse,
        GetPlatformLegalIdentityApiArg
      >({
        query: () => ({ url: `/platform/legal-identity` }),
        providesTags: ["Legal"],
      }),
      updatePlatformLegalIdentity: build.mutation<
        UpdatePlatformLegalIdentityApiResponse,
        UpdatePlatformLegalIdentityApiArg
      >({
        query: (queryArg) => ({
          url: `/platform/legal-identity`,
          method: "PUT",
          body: queryArg.body,
        }),
        invalidatesTags: ["Legal"],
      }),
      listOwners: build.query<ListOwnersApiResponse, ListOwnersApiArg>({
        query: (queryArg) => ({
          url: `/platform/owners`,
          params: {
            search: queryArg.search,
            page: queryArg.page,
            pageSize: queryArg.pageSize,
          },
        }),
        providesTags: ["Platform"],
      }),
      updateReferenceLists: build.mutation<
        UpdateReferenceListsApiResponse,
        UpdateReferenceListsApiArg
      >({
        query: (queryArg) => ({
          url: `/platform/reference-lists/${queryArg.countryCode}`,
          method: "PUT",
          body: queryArg.body,
        }),
        invalidatesTags: ["Reference Lists"],
      }),
      getRolePermissions: build.query<
        GetRolePermissionsApiResponse,
        GetRolePermissionsApiArg
      >({
        query: () => ({ url: `/platform/role-permissions` }),
        providesTags: ["Platform"],
      }),
      updateRolePermissions: build.mutation<
        UpdateRolePermissionsApiResponse,
        UpdateRolePermissionsApiArg
      >({
        query: (queryArg) => ({
          url: `/platform/role-permissions`,
          method: "PUT",
          body: queryArg.updateRolePermissionsRequestDto,
        }),
        invalidatesTags: ["Platform"],
      }),
      getPlatformSupportEmail: build.query<
        GetPlatformSupportEmailApiResponse,
        GetPlatformSupportEmailApiArg
      >({
        query: () => ({ url: `/platform/support-email` }),
        providesTags: ["Platform"],
      }),
      getPlatformTermsAdmin: build.query<
        GetPlatformTermsAdminApiResponse,
        GetPlatformTermsAdminApiArg
      >({
        query: () => ({ url: `/platform/terms` }),
        providesTags: ["Legal"],
      }),
      savePlatformTermsDraft: build.mutation<
        SavePlatformTermsDraftApiResponse,
        SavePlatformTermsDraftApiArg
      >({
        query: (queryArg) => ({
          url: `/platform/terms/draft`,
          method: "PUT",
          body: queryArg.body,
        }),
        invalidatesTags: ["Legal"],
      }),
      publishPlatformTerms: build.mutation<
        PublishPlatformTermsApiResponse,
        PublishPlatformTermsApiArg
      >({
        query: () => ({ url: `/platform/terms/publish`, method: "POST" }),
        invalidatesTags: ["Legal"],
      }),
      updateUserLimits: build.mutation<
        UpdateUserLimitsApiResponse,
        UpdateUserLimitsApiArg
      >({
        query: (queryArg) => ({
          url: `/platform/users/${queryArg.userId}/limits`,
          method: "PATCH",
          body: queryArg.updateUserLimitsRequestDto,
        }),
        invalidatesTags: ["Platform"],
      }),
      createProduct: build.mutation<
        CreateProductApiResponse,
        CreateProductApiArg
      >({
        query: (queryArg) => ({
          url: `/products`,
          method: "POST",
          body: queryArg.createProductRequestDto,
        }),
        invalidatesTags: ["Products"],
      }),
      getProductsByShop: build.query<
        GetProductsByShopApiResponse,
        GetProductsByShopApiArg
      >({
        query: (queryArg) => ({
          url: `/products`,
          params: {
            shopId: queryArg.shopId,
            includeUncategorized: queryArg.includeUncategorized,
          },
        }),
        providesTags: ["Products"],
      }),
      deleteProduct: build.mutation<
        DeleteProductApiResponse,
        DeleteProductApiArg
      >({
        query: (queryArg) => ({
          url: `/products/${queryArg.productId}`,
          method: "DELETE",
          params: {
            shopId: queryArg.shopId,
          },
        }),
        invalidatesTags: ["Products"],
      }),
      getProductById: build.query<
        GetProductByIdApiResponse,
        GetProductByIdApiArg
      >({
        query: (queryArg) => ({
          url: `/products/${queryArg.productId}`,
          params: {
            shopId: queryArg.shopId,
          },
        }),
        providesTags: ["Products"],
      }),
      updateProduct: build.mutation<
        UpdateProductApiResponse,
        UpdateProductApiArg
      >({
        query: (queryArg) => ({
          url: `/products/${queryArg.productId}`,
          method: "PATCH",
          body: queryArg.body,
        }),
        invalidatesTags: ["Products"],
      }),
      updateProductAvailability: build.mutation<
        UpdateProductAvailabilityApiResponse,
        UpdateProductAvailabilityApiArg
      >({
        query: (queryArg) => ({
          url: `/products/${queryArg.productId}/availability`,
          method: "PATCH",
          body: queryArg.body,
        }),
        invalidatesTags: ["Products"],
      }),
      getReferenceLists: build.query<
        GetReferenceListsApiResponse,
        GetReferenceListsApiArg
      >({
        query: (queryArg) => ({
          url: `/reference-lists/${queryArg.countryCode}`,
        }),
        providesTags: ["Reference Lists"],
      }),
      createShop: build.mutation<CreateShopApiResponse, CreateShopApiArg>({
        query: (queryArg) => ({
          url: `/shops`,
          method: "POST",
          body: queryArg.createShopRequestDto,
        }),
        invalidatesTags: ["Shops"],
      }),
      getShops: build.query<GetShopsApiResponse, GetShopsApiArg>({
        query: () => ({ url: `/shops` }),
        providesTags: ["Shops"],
      }),
      deleteShop: build.mutation<DeleteShopApiResponse, DeleteShopApiArg>({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}`,
          method: "DELETE",
        }),
        invalidatesTags: ["Shops"],
      }),
      getShopById: build.query<GetShopByIdApiResponse, GetShopByIdApiArg>({
        query: (queryArg) => ({ url: `/shops/${queryArg.shopId}` }),
        providesTags: ["Shops"],
      }),
      updateShop: build.mutation<UpdateShopApiResponse, UpdateShopApiArg>({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}`,
          method: "PATCH",
          body: queryArg.body,
        }),
        invalidatesTags: ["Shops"],
      }),
      rejectShopAddressChange: build.mutation<
        RejectShopAddressChangeApiResponse,
        RejectShopAddressChangeApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/address-change-request`,
          method: "DELETE",
          params: {
            reason: queryArg.reason,
          },
        }),
        invalidatesTags: ["Shops"],
      }),
      requestShopAddressChange: build.mutation<
        RequestShopAddressChangeApiResponse,
        RequestShopAddressChangeApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/address-change-request`,
          method: "POST",
          body: queryArg.body,
        }),
        invalidatesTags: ["Shops"],
      }),
      approveShopAddressChange: build.mutation<
        ApproveShopAddressChangeApiResponse,
        ApproveShopAddressChangeApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/address-change-request/approve`,
          method: "POST",
        }),
        invalidatesTags: ["Shops"],
      }),
      getAuditEntries: build.query<
        GetAuditEntriesApiResponse,
        GetAuditEntriesApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/audit`,
          params: {
            page: queryArg.page,
            pageSize: queryArg.pageSize,
            area: queryArg.area,
            actor: queryArg.actor,
          },
        }),
        providesTags: ["Audit"],
      }),
      setBusyMode: build.mutation<SetBusyModeApiResponse, SetBusyModeApiArg>({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/busy-mode`,
          method: "PUT",
          body: queryArg.body,
        }),
        invalidatesTags: ["Shops"],
      }),
      getCatalog: build.query<GetCatalogApiResponse, GetCatalogApiArg>({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/catalog`,
          params: {
            lang: queryArg.lang,
            at: queryArg.at,
          },
        }),
        providesTags: ["Catalog"],
      }),
      createCategory: build.mutation<
        CreateCategoryApiResponse,
        CreateCategoryApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/categories`,
          method: "POST",
          body: queryArg.body,
        }),
        invalidatesTags: ["Categories"],
      }),
      getCategoriesByShop: build.query<
        GetCategoriesByShopApiResponse,
        GetCategoriesByShopApiArg
      >({
        query: (queryArg) => ({ url: `/shops/${queryArg.shopId}/categories` }),
        providesTags: ["Categories"],
      }),
      deleteCategory: build.mutation<
        DeleteCategoryApiResponse,
        DeleteCategoryApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/categories/${queryArg.categoryId}`,
          method: "DELETE",
        }),
        invalidatesTags: ["Categories"],
      }),
      getCategoryById: build.query<
        GetCategoryByIdApiResponse,
        GetCategoryByIdApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/categories/${queryArg.categoryId}`,
        }),
        providesTags: ["Categories"],
      }),
      updateCategory: build.mutation<
        UpdateCategoryApiResponse,
        UpdateCategoryApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/categories/${queryArg.categoryId}`,
          method: "PATCH",
          body: queryArg.body,
        }),
        invalidatesTags: ["Categories"],
      }),
      applyCategoryTaxClass: build.mutation<
        ApplyCategoryTaxClassApiResponse,
        ApplyCategoryTaxClassApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/categories/${queryArg.categoryId}/apply-tax-class`,
          method: "POST",
        }),
        invalidatesTags: ["Categories"],
      }),
      setCategoryComboOrder: build.mutation<
        SetCategoryComboOrderApiResponse,
        SetCategoryComboOrderApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/categories/${queryArg.categoryId}/combo-order`,
          method: "PUT",
          body: queryArg.body,
        }),
        invalidatesTags: ["Categories"],
      }),
      setCategoryDishOrder: build.mutation<
        SetCategoryDishOrderApiResponse,
        SetCategoryDishOrderApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/categories/${queryArg.categoryId}/dish-order`,
          method: "PUT",
          body: queryArg.body,
        }),
        invalidatesTags: ["Categories"],
      }),
      createCombo: build.mutation<CreateComboApiResponse, CreateComboApiArg>({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/combos`,
          method: "POST",
          body: queryArg.body,
        }),
        invalidatesTags: ["Combos"],
      }),
      getCombos: build.query<GetCombosApiResponse, GetCombosApiArg>({
        query: (queryArg) => ({ url: `/shops/${queryArg.shopId}/combos` }),
        providesTags: ["Combos"],
      }),
      updateCombo: build.mutation<UpdateComboApiResponse, UpdateComboApiArg>({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/combos/${queryArg.comboId}`,
          method: "PUT",
          body: queryArg.body,
        }),
        invalidatesTags: ["Combos"],
      }),
      submitContentReport: build.mutation<
        SubmitContentReportApiResponse,
        SubmitContentReportApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/content-reports`,
          method: "POST",
          body: queryArg.submitContentReportBody,
        }),
        invalidatesTags: ["Content Reports"],
      }),
      removeShopCoverImage: build.mutation<
        RemoveShopCoverImageApiResponse,
        RemoveShopCoverImageApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/cover-image`,
          method: "DELETE",
        }),
        invalidatesTags: ["Shop Cover Image"],
      }),
      setShopCoverImage: build.mutation<
        SetShopCoverImageApiResponse,
        SetShopCoverImageApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/cover-image`,
          method: "POST",
          body: queryArg.body,
        }),
        invalidatesTags: ["Shop Cover Image"],
      }),
      executeListCoverImageLibraryForShop: build.query<
        ExecuteListCoverImageLibraryForShopApiResponse,
        ExecuteListCoverImageLibraryForShopApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/cover-image-library`,
        }),
        providesTags: ["Cover Image Library"],
      }),
      executeUseLibraryCoverImageForShop: build.mutation<
        ExecuteUseLibraryCoverImageForShopApiResponse,
        ExecuteUseLibraryCoverImageForShopApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/cover-image/from-library`,
          method: "POST",
          body: queryArg.body,
        }),
        invalidatesTags: ["Cover Image Library"],
      }),
      generateShopCoverImageUploadUrl: build.mutation<
        GenerateShopCoverImageUploadUrlApiResponse,
        GenerateShopCoverImageUploadUrlApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/cover-image/upload-url`,
          method: "POST",
          body: queryArg.body,
        }),
        invalidatesTags: ["Shop Cover Image"],
      }),
      eraseCustomer: build.mutation<
        EraseCustomerApiResponse,
        EraseCustomerApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/customer-erasure`,
          method: "POST",
          body: queryArg.body,
        }),
        invalidatesTags: ["Data Privacy"],
      }),
      exportShopData: build.query<
        ExportShopDataApiResponse,
        ExportShopDataApiArg
      >({
        query: (queryArg) => ({ url: `/shops/${queryArg.shopId}/data-export` }),
        providesTags: ["Data Privacy"],
      }),
      createDiscountCode: build.mutation<
        CreateDiscountCodeApiResponse,
        CreateDiscountCodeApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/discount-codes`,
          method: "POST",
          body: queryArg.body,
        }),
        invalidatesTags: ["Promotions"],
      }),
      deleteDiscountCode: build.mutation<
        DeleteDiscountCodeApiResponse,
        DeleteDiscountCodeApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/discount-codes/${queryArg.codeId}`,
          method: "DELETE",
        }),
        invalidatesTags: ["Promotions"],
      }),
      setDiscountCodeActive: build.mutation<
        SetDiscountCodeActiveApiResponse,
        SetDiscountCodeActiveApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/discount-codes/${queryArg.codeId}`,
          method: "PATCH",
          body: queryArg.body,
        }),
        invalidatesTags: ["Promotions"],
      }),
      acceptDpa: build.mutation<AcceptDpaApiResponse, AcceptDpaApiArg>({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/dpa-acceptance`,
          method: "POST",
          body: queryArg.body,
        }),
        invalidatesTags: ["Legal"],
      }),
      getGoLiveStatus: build.query<
        GetGoLiveStatusApiResponse,
        GetGoLiveStatusApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/go-live-status`,
        }),
        providesTags: ["Shops"],
      }),
      exportInvoiceArchive: build.query<
        ExportInvoiceArchiveApiResponse,
        ExportInvoiceArchiveApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/invoices/archive`,
          params: {
            month: queryArg.month,
          },
        }),
        providesTags: ["Orders"],
      }),
      getShopLegal: build.query<GetShopLegalApiResponse, GetShopLegalApiArg>({
        query: (queryArg) => ({ url: `/shops/${queryArg.shopId}/legal` }),
        providesTags: ["Legal"],
      }),
      updateShopLegal: build.mutation<
        UpdateShopLegalApiResponse,
        UpdateShopLegalApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/legal`,
          method: "PATCH",
          body: queryArg.updateShopLegalBody,
        }),
        invalidatesTags: ["Legal"],
      }),
      getShopPrivacyNoticePreview: build.query<
        GetShopPrivacyNoticePreviewApiResponse,
        GetShopPrivacyNoticePreviewApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/legal/privacy-notice-preview`,
        }),
        providesTags: ["Legal"],
      }),
      removeShopLogo: build.mutation<
        RemoveShopLogoApiResponse,
        RemoveShopLogoApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/logo`,
          method: "DELETE",
        }),
        invalidatesTags: ["Shop Logo"],
      }),
      setShopLogo: build.mutation<SetShopLogoApiResponse, SetShopLogoApiArg>({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/logo`,
          method: "POST",
          body: queryArg.body,
        }),
        invalidatesTags: ["Shop Logo"],
      }),
      generateShopLogoUploadUrl: build.mutation<
        GenerateShopLogoUploadUrlApiResponse,
        GenerateShopLogoUploadUrlApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/logo/upload-url`,
          method: "POST",
          body: queryArg.body,
        }),
        invalidatesTags: ["Shop Logo"],
      }),
      updateLoyalty: build.mutation<
        UpdateLoyaltyApiResponse,
        UpdateLoyaltyApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/loyalty`,
          method: "PUT",
          body: queryArg.body,
        }),
        invalidatesTags: ["Shops"],
      }),
      getLoyaltyVouchers: build.query<
        GetLoyaltyVouchersApiResponse,
        GetLoyaltyVouchersApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/loyalty-vouchers`,
          params: {
            page: queryArg.page,
            pageSize: queryArg.pageSize,
          },
        }),
        providesTags: ["Promotions"],
      }),
      setMissedOrdersPauseLimit: build.mutation<
        SetMissedOrdersPauseLimitApiResponse,
        SetMissedOrdersPauseLimitApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/missed-orders-pause`,
          method: "PUT",
          body: queryArg.body,
        }),
        invalidatesTags: ["Shops"],
      }),
      rejectShopNameChange: build.mutation<
        RejectShopNameChangeApiResponse,
        RejectShopNameChangeApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/name-change-request`,
          method: "DELETE",
        }),
        invalidatesTags: ["Shops"],
      }),
      requestShopNameChange: build.mutation<
        RequestShopNameChangeApiResponse,
        RequestShopNameChangeApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/name-change-request`,
          method: "POST",
          body: queryArg.body,
        }),
        invalidatesTags: ["Shops"],
      }),
      approveShopNameChange: build.mutation<
        ApproveShopNameChangeApiResponse,
        ApproveShopNameChangeApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/name-change-request/approve`,
          method: "POST",
        }),
        invalidatesTags: ["Shops"],
      }),
      createOptionGroup: build.mutation<
        CreateOptionGroupApiResponse,
        CreateOptionGroupApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/option-groups`,
          method: "POST",
          body: queryArg.body,
        }),
        invalidatesTags: ["OptionGroups"],
      }),
      getOptionGroups: build.query<
        GetOptionGroupsApiResponse,
        GetOptionGroupsApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/option-groups`,
        }),
        providesTags: ["OptionGroups"],
      }),
      deleteOptionGroup: build.mutation<
        DeleteOptionGroupApiResponse,
        DeleteOptionGroupApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/option-groups/${queryArg.groupId}`,
          method: "DELETE",
        }),
        invalidatesTags: ["OptionGroups"],
      }),
      getOptionGroup: build.query<
        GetOptionGroupApiResponse,
        GetOptionGroupApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/option-groups/${queryArg.groupId}`,
        }),
        providesTags: ["OptionGroups"],
      }),
      updateOptionGroup: build.mutation<
        UpdateOptionGroupApiResponse,
        UpdateOptionGroupApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/option-groups/${queryArg.groupId}`,
          method: "PUT",
          body: queryArg.body,
        }),
        invalidatesTags: ["OptionGroups"],
      }),
      setOptionAvailability: build.mutation<
        SetOptionAvailabilityApiResponse,
        SetOptionAvailabilityApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/option-groups/${queryArg.groupId}/options/${queryArg.optionId}`,
          method: "PATCH",
          body: queryArg.body,
        }),
        invalidatesTags: ["OptionGroups"],
      }),
      getOrderLimit: build.query<GetOrderLimitApiResponse, GetOrderLimitApiArg>(
        {
          query: (queryArg) => ({
            url: `/shops/${queryArg.shopId}/order-limit`,
          }),
          providesTags: ["Usage"],
        },
      ),
      getOrderQueue: build.query<GetOrderQueueApiResponse, GetOrderQueueApiArg>(
        {
          query: (queryArg) => ({
            url: `/shops/${queryArg.shopId}/order-queue`,
          }),
          providesTags: ["Orders"],
        },
      ),
      updateOrderSettings: build.mutation<
        UpdateOrderSettingsApiResponse,
        UpdateOrderSettingsApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/order-settings`,
          method: "PUT",
          body: queryArg.body,
        }),
        invalidatesTags: ["Shops"],
      }),
      getOrdersByShop: build.query<
        GetOrdersByShopApiResponse,
        GetOrdersByShopApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/orders`,
          params: {
            page: queryArg.page,
            pageSize: queryArg.pageSize,
            from: queryArg["from"],
            to: queryArg.to,
            finishedFrom: queryArg.finishedFrom,
            finishedTo: queryArg.finishedTo,
          },
        }),
        providesTags: ["Orders"],
      }),
      acceptOrder: build.mutation<AcceptOrderApiResponse, AcceptOrderApiArg>({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/orders/${queryArg.orderId}/accept`,
          method: "POST",
          body: queryArg.acceptOrderBody,
        }),
        invalidatesTags: ["Orders"],
      }),
      cancelOrder: build.mutation<CancelOrderApiResponse, CancelOrderApiArg>({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/orders/${queryArg.orderId}/cancel`,
          method: "POST",
          body: queryArg.cancelOrderBody,
        }),
        invalidatesTags: ["Orders"],
      }),
      completeOrder: build.mutation<
        CompleteOrderApiResponse,
        CompleteOrderApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/orders/${queryArg.orderId}/complete`,
          method: "POST",
        }),
        invalidatesTags: ["Orders"],
      }),
      dispatchOrder: build.mutation<
        DispatchOrderApiResponse,
        DispatchOrderApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/orders/${queryArg.orderId}/dispatch`,
          method: "POST",
        }),
        invalidatesTags: ["Orders"],
      }),
      getOrderDocument: build.query<
        GetOrderDocumentApiResponse,
        GetOrderDocumentApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/orders/${queryArg.orderId}/documents/${queryArg.documentId}`,
        }),
        providesTags: ["Orders"],
      }),
      markOrderReady: build.mutation<
        MarkOrderReadyApiResponse,
        MarkOrderReadyApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/orders/${queryArg.orderId}/ready`,
          method: "POST",
        }),
        invalidatesTags: ["Orders"],
      }),
      refundOrder: build.mutation<RefundOrderApiResponse, RefundOrderApiArg>({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/orders/${queryArg.orderId}/refunds`,
          method: "POST",
          body: queryArg.refundOrderBody,
        }),
        invalidatesTags: ["Orders"],
      }),
      rejectOrder: build.mutation<RejectOrderApiResponse, RejectOrderApiArg>({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/orders/${queryArg.orderId}/reject`,
          method: "POST",
          body: queryArg.rejectOrderBody,
        }),
        invalidatesTags: ["Orders"],
      }),
      searchOrdersByShop: build.query<
        SearchOrdersByShopApiResponse,
        SearchOrdersByShopApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/orders/search`,
          params: {
            q: queryArg.q,
            page: queryArg.page,
            pageSize: queryArg.pageSize,
          },
        }),
        providesTags: ["Orders"],
      }),
      acceptPlatformTerms: build.mutation<
        AcceptPlatformTermsApiResponse,
        AcceptPlatformTermsApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/platform-terms-acceptance`,
          method: "POST",
          body: queryArg.body,
        }),
        invalidatesTags: ["Legal"],
      }),
      acceptPrivacyNotice: build.mutation<
        AcceptPrivacyNoticeApiResponse,
        AcceptPrivacyNoticeApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/privacy-notice-acceptance`,
          method: "POST",
          body: queryArg.body,
        }),
        invalidatesTags: ["Legal"],
      }),
      addProductImage: build.mutation<
        AddProductImageApiResponse,
        AddProductImageApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/products/${queryArg.productId}/images`,
          method: "POST",
          body: queryArg.body,
        }),
        invalidatesTags: ["Product Images"],
      }),
      generateUploadUrl: build.mutation<
        GenerateUploadUrlApiResponse,
        GenerateUploadUrlApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/products/${queryArg.productId}/images/upload-url`,
          method: "POST",
          body: queryArg.body,
        }),
        invalidatesTags: ["Product Images"],
      }),
      getPromotions: build.query<GetPromotionsApiResponse, GetPromotionsApiArg>(
        {
          query: (queryArg) => ({
            url: `/shops/${queryArg.shopId}/promotions`,
          }),
          providesTags: ["Promotions"],
        },
      ),
      getPushPublicKey: build.query<
        GetPushPublicKeyApiResponse,
        GetPushPublicKeyApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/push/public-key`,
        }),
        providesTags: ["Orders"],
      }),
      subscribePush: build.mutation<
        SubscribePushApiResponse,
        SubscribePushApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/push/subscriptions`,
          method: "POST",
          body: queryArg.body,
        }),
        invalidatesTags: ["Orders"],
      }),
      unsubscribePush: build.mutation<
        UnsubscribePushApiResponse,
        UnsubscribePushApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/push/subscriptions`,
          method: "DELETE",
        }),
        invalidatesTags: ["Orders"],
      }),
      negotiateRealtime: build.query<
        NegotiateRealtimeApiResponse,
        NegotiateRealtimeApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/realtime/negotiate`,
        }),
        providesTags: ["Orders"],
      }),
      getSalesReport: build.query<
        GetSalesReportApiResponse,
        GetSalesReportApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/reports/sales`,
          params: {
            from: queryArg["from"],
            to: queryArg.to,
            lang: queryArg.lang,
          },
        }),
        providesTags: ["Reports"],
      }),
      restoreShop: build.mutation<RestoreShopApiResponse, RestoreShopApiArg>({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/restore`,
          method: "POST",
        }),
        invalidatesTags: ["Shops"],
      }),
      createStaff: build.mutation<CreateStaffApiResponse, CreateStaffApiArg>({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/staff`,
          method: "POST",
          body: queryArg.body,
        }),
        invalidatesTags: ["Staff"],
      }),
      listStaff: build.query<ListStaffApiResponse, ListStaffApiArg>({
        query: (queryArg) => ({ url: `/shops/${queryArg.shopId}/staff` }),
        providesTags: ["Staff"],
      }),
      deleteStaff: build.mutation<DeleteStaffApiResponse, DeleteStaffApiArg>({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/staff/${queryArg.staffId}`,
          method: "DELETE",
        }),
        invalidatesTags: ["Staff"],
      }),
      updateStaff: build.mutation<UpdateStaffApiResponse, UpdateStaffApiArg>({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/staff/${queryArg.staffId}`,
          method: "PATCH",
          body: queryArg.body,
        }),
        invalidatesTags: ["Staff"],
      }),
      resetStaffPassword: build.mutation<
        ResetStaffPasswordApiResponse,
        ResetStaffPasswordApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/staff/${queryArg.staffId}/password`,
          method: "POST",
          body: queryArg.body,
        }),
        invalidatesTags: ["Staff"],
      }),
      disconnectStripeAccount: build.mutation<
        DisconnectStripeAccountApiResponse,
        DisconnectStripeAccountApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/stripe/account`,
          method: "DELETE",
        }),
        invalidatesTags: ["Stripe"],
      }),
      createStripeAccountSession: build.mutation<
        CreateStripeAccountSessionApiResponse,
        CreateStripeAccountSessionApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/stripe/account-session`,
          method: "POST",
          body: queryArg.body,
        }),
        invalidatesTags: ["Stripe"],
      }),
      cancelShopSubscription: build.mutation<
        CancelShopSubscriptionApiResponse,
        CancelShopSubscriptionApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/subscription`,
          method: "DELETE",
        }),
        invalidatesTags: ["Subscriptions"],
      }),
      getShopSubscription: build.query<
        GetShopSubscriptionApiResponse,
        GetShopSubscriptionApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/subscription`,
        }),
        providesTags: ["Subscriptions"],
      }),
      createSubscriptionCheckout: build.mutation<
        CreateSubscriptionCheckoutApiResponse,
        CreateSubscriptionCheckoutApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/subscription/checkout`,
          method: "POST",
          body: queryArg.body,
        }),
        invalidatesTags: ["Subscriptions"],
      }),
      confirmSubscriptionCheckout: build.mutation<
        ConfirmSubscriptionCheckoutApiResponse,
        ConfirmSubscriptionCheckoutApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/subscription/checkout/confirm`,
          method: "POST",
          body: queryArg.body,
        }),
        invalidatesTags: ["Subscriptions"],
      }),
      clearLimitOverride: build.mutation<
        ClearLimitOverrideApiResponse,
        ClearLimitOverrideApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/subscription/limit-override`,
          method: "DELETE",
        }),
        invalidatesTags: ["Subscriptions"],
      }),
      setLimitOverride: build.mutation<
        SetLimitOverrideApiResponse,
        SetLimitOverrideApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/subscription/limit-override`,
          method: "PUT",
          body: queryArg.setLimitOverrideRequestDto,
        }),
        invalidatesTags: ["Subscriptions"],
      }),
      overrideShopSubscription: build.mutation<
        OverrideShopSubscriptionApiResponse,
        OverrideShopSubscriptionApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/subscription/override`,
          method: "POST",
          body: queryArg.overrideShopSubscriptionRequestDto,
        }),
        invalidatesTags: ["Subscriptions"],
      }),
      removeShopSubscriptionOverride: build.mutation<
        RemoveShopSubscriptionOverrideApiResponse,
        RemoveShopSubscriptionOverrideApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/subscription/override`,
          method: "DELETE",
        }),
        invalidatesTags: ["Subscriptions"],
      }),
      createBillingPortalSession: build.mutation<
        CreateBillingPortalSessionApiResponse,
        CreateBillingPortalSessionApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/subscription/portal`,
          method: "POST",
        }),
        invalidatesTags: ["Subscriptions"],
      }),
      resumeShopSubscription: build.mutation<
        ResumeShopSubscriptionApiResponse,
        ResumeShopSubscriptionApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/subscription/resume`,
          method: "POST",
        }),
        invalidatesTags: ["Subscriptions"],
      }),
      retrySubscriptionPayment: build.mutation<
        RetrySubscriptionPaymentApiResponse,
        RetrySubscriptionPaymentApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/subscription/retry-payment`,
          method: "POST",
        }),
        invalidatesTags: ["Subscriptions"],
      }),
      cancelScheduledChange: build.mutation<
        CancelScheduledChangeApiResponse,
        CancelScheduledChangeApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/subscription/scheduled-change`,
          method: "DELETE",
        }),
        invalidatesTags: ["Subscriptions"],
      }),
      setShopOfflineBySuperadmin: build.mutation<
        SetShopOfflineBySuperadminApiResponse,
        SetShopOfflineBySuperadminApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/superadmin-offline`,
          method: "POST",
          body: queryArg.body,
        }),
        invalidatesTags: ["Shops"],
      }),
      getShopUsage: build.query<GetShopUsageApiResponse, GetShopUsageApiArg>({
        query: (queryArg) => ({ url: `/shops/${queryArg.shopId}/usage` }),
        providesTags: ["Usage"],
      }),
      reconcileShopUsage: build.mutation<
        ReconcileShopUsageApiResponse,
        ReconcileShopUsageApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/${queryArg.shopId}/usage/reconcile`,
          method: "POST",
        }),
        invalidatesTags: ["Usage"],
      }),
      getMyShops: build.query<GetMyShopsApiResponse, GetMyShopsApiArg>({
        query: () => ({ url: `/shops/me` }),
        providesTags: ["Shops"],
      }),
      listPublicShops: build.query<
        ListPublicShopsApiResponse,
        ListPublicShopsApiArg
      >({
        query: () => ({ url: `/shops/public` }),
        providesTags: ["Shops"],
      }),
      checkSlugAvailability: build.query<
        CheckSlugAvailabilityApiResponse,
        CheckSlugAvailabilityApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/slug-available/${queryArg.slug}`,
        }),
        providesTags: ["Shops"],
      }),
      getShopBySlug: build.query<GetShopBySlugApiResponse, GetShopBySlugApiArg>(
        {
          query: (queryArg) => ({ url: `/shops/slug/${queryArg.slug}` }),
          providesTags: ["Shops"],
        },
      ),
      getPublicLegalPack: build.query<
        GetPublicLegalPackApiResponse,
        GetPublicLegalPackApiArg
      >({
        query: (queryArg) => ({
          url: `/shops/slug/${queryArg.slug}/legal`,
          params: {
            lang: queryArg.lang,
          },
        }),
        providesTags: ["Legal"],
      }),
      staffLogin: build.mutation<StaffLoginApiResponse, StaffLoginApiArg>({
        query: (queryArg) => ({
          url: `/staff/login`,
          method: "POST",
          body: queryArg.staffLoginRequestDto,
        }),
        invalidatesTags: ["Staff"],
      }),
      getStaffMe: build.query<GetStaffMeApiResponse, GetStaffMeApiArg>({
        query: () => ({ url: `/staff/me` }),
        providesTags: ["Staff"],
      }),
      updateMyStaffLanguage: build.mutation<
        UpdateMyStaffLanguageApiResponse,
        UpdateMyStaffLanguageApiArg
      >({
        query: (queryArg) => ({
          url: `/staff/me/language`,
          method: "PATCH",
          body: queryArg.updateMyStaffLanguageRequestDto,
        }),
        invalidatesTags: ["Staff"],
      }),
      getRejectionWatch: build.query<
        GetRejectionWatchApiResponse,
        GetRejectionWatchApiArg
      >({
        query: () => ({ url: `/usage/rejection-watch` }),
        providesTags: ["Usage"],
      }),
      getMe: build.query<GetMeApiResponse, GetMeApiArg>({
        query: () => ({ url: `/users/me` }),
        providesTags: ["Users"],
      }),
      updateMyLanguage: build.mutation<
        UpdateMyLanguageApiResponse,
        UpdateMyLanguageApiArg
      >({
        query: (queryArg) => ({
          url: `/users/me/language`,
          method: "PATCH",
          body: queryArg.updateMyLanguageRequestDto,
        }),
        invalidatesTags: ["Users"],
      }),
      stripeWebhook: build.mutation<
        StripeWebhookApiResponse,
        StripeWebhookApiArg
      >({
        query: (queryArg) => ({
          url: `/webhooks/stripe`,
          method: "POST",
          body: queryArg.handleCheckoutSessionCompletedInput,
        }),
        invalidatesTags: ["Orders"],
      }),
      stripeConnectWebhook: build.mutation<
        StripeConnectWebhookApiResponse,
        StripeConnectWebhookApiArg
      >({
        query: (queryArg) => ({
          url: `/webhooks/stripe-connect`,
          method: "POST",
          body: queryArg.body,
        }),
        invalidatesTags: ["Webhooks"],
      }),
    }),
    overrideExisting: false,
  });
export { injectedRtkApi as api };
export type CancelCustomerOrderApiResponse =
  /** status 200 Success */ CustomerOrderDto;
export type CancelCustomerOrderApiArg = {
  orderId: string;
  body: {
    token: any;
  };
};
export type ViewCustomerDocumentApiResponse =
  /** status 200 The PDF as base64 */ {
    [key: string]: any;
  };
export type ViewCustomerDocumentApiArg = {
  orderId: string;
  documentId: string;
  body: {
    token: any;
  };
};
export type ViewCustomerOrderApiResponse =
  /** status 200 Success */ CustomerOrderDto;
export type ViewCustomerOrderApiArg = {
  orderId: string;
  body: {
    token: any;
  };
};
export type GetDpaDocumentApiResponse =
  /** status 200 Success */ PlatformDocument;
export type GetDpaDocumentApiArg = {
  version?: any;
};
export type GetPlatformLegalApiResponse =
  /** status 200 Success */ PlatformLegalPublicDto;
export type GetPlatformLegalApiArg = void;
export type GetPlatformTermsDocumentApiResponse =
  /** status 200 Success */ PlatformTermsDocumentDto;
export type GetPlatformTermsDocumentApiArg = {
  version?: any;
};
export type CreateOrderApiResponse =
  /** status 200 Order created and PaymentIntent initiated */ CheckoutResultDto;
export type CreateOrderApiArg = {
  checkoutRequestDto: CheckoutRequestDto;
};
export type GetOrderByPaymentIntentApiResponse =
  /** status 200 Order found */ GetOrderByPaymentIntentResultDto;
export type GetOrderByPaymentIntentApiArg = {
  paymentIntentId: string;
};
export type QuoteBasketApiResponse = /** status 200 Success */ BasketQuoteDto;
export type QuoteBasketApiArg = {
  quoteBasketRequestDto: QuoteBasketRequestDto;
};
export type GetOwnerOverviewApiResponse =
  /** status 200 Success */ OwnerOverview;
export type GetOwnerOverviewApiArg = void;
export type CreatePlanApiResponse =
  /** status 200 Success */ CreatePlanResultDto;
export type CreatePlanApiArg = {
  createPlanRequestDto: CreatePlanRequestDto;
};
export type GetPlansApiResponse =
  /** status 200 Plans retrieved successfully */ GetPlansResultDto;
export type GetPlansApiArg = {
  /** Platform operators only: include plans hidden from the customer selector. */
  includeHidden?: boolean;
};
export type GetPlanApiResponse = /** status 200 Success */ GetPlanResultDto;
export type GetPlanApiArg = {
  planId: string;
};
export type UpdatePlanApiResponse =
  /** status 200 Success */ UpdatePlanResultDto;
export type UpdatePlanApiArg = {
  planId: string;
  updatePlanRequestDto: UpdatePlanRequestDto;
};
export type GetPlanPricingApiResponse =
  /** status 200 Success */ GetPlanPricingResultDto;
export type GetPlanPricingApiArg = {
  planId: string;
};
export type SetPlanPricingApiResponse =
  /** status 200 Success */ SetPlanPricingResultDto;
export type SetPlanPricingApiArg = {
  planId: string;
  setPlanPricingRequestDto: SetPlanPricingRequestDto;
};
export type GetSystemConfigApiResponse =
  /** status 200 Success */ GetSystemConfigResultDto;
export type GetSystemConfigApiArg = void;
export type UpdateSystemConfigApiResponse =
  /** status 200 Success */ UpdateSystemConfigResultDto;
export type UpdateSystemConfigApiArg = {
  updateSystemConfigRequestDto: UpdateSystemConfigRequestDto;
};
export type PreviewAuditLogRetentionApiResponse =
  /** status 200 Success */ PreviewAuditLogRetentionResultDto;
export type PreviewAuditLogRetentionApiArg = {
  /** Candidate retention: the literal "unlimited" (or -1), or an integer >= 90. */
  days: string;
};
export type ListContentReportsApiResponse =
  /** status 200 Content reports */ ContentReport[];
export type ListContentReportsApiArg = {
  status?: ContentReportStatus | string;
  page?: number;
  pageSize?: number;
};
export type DecideContentReportApiResponse =
  /** status 200 Decision recorded */ ContentReport;
export type DecideContentReportApiArg = {
  reportId: string;
  decideContentReportBody: DecideContentReportBody;
};
export type ExecuteListCoverImageLibraryForPlatformApiResponse =
  /** status 200 Cover image library retrieved successfully */ ListCoverImageLibraryResultDto;
export type ExecuteListCoverImageLibraryForPlatformApiArg = void;
export type ExecuteRegisterCoverLibraryImageApiResponse =
  /** status 200 Library cover image registered successfully */ CoverLibraryImage;
export type ExecuteRegisterCoverLibraryImageApiArg = {
  registerCoverLibraryImageRequestDto: RegisterCoverLibraryImageRequestDto;
};
export type ExecuteDeleteCoverLibraryImageApiResponse =
  /** status 200 Library cover image deleted successfully */ DeleteCoverLibraryImageResultDto;
export type ExecuteDeleteCoverLibraryImageApiArg = {
  imageId: string;
};
export type ExecuteRenameCoverLibraryImageApiResponse =
  /** status 200 Library cover image renamed successfully */ CoverLibraryImage;
export type ExecuteRenameCoverLibraryImageApiArg = {
  imageId: string;
  body: {
    name: string;
  };
};
export type ExecuteSetDefaultCoverLibraryImageApiResponse =
  /** status 200 Default cover image set successfully */ SetDefaultCoverLibraryImageResultDto;
export type ExecuteSetDefaultCoverLibraryImageApiArg = {
  imageId: string;
};
export type ExecuteGenerateCoverLibraryUploadUrlApiResponse =
  /** status 200 Upload URL generated successfully */ GenerateCoverLibraryUploadUrlResultDto;
export type ExecuteGenerateCoverLibraryUploadUrlApiArg = {
  generateCoverLibraryUploadUrlRequestDto: GenerateCoverLibraryUploadUrlRequestDto;
};
export type GetDashboardAttentionApiResponse =
  /** status 200 Success */ DashboardAttentionDto;
export type GetDashboardAttentionApiArg = void;
export type GetPlatformLegalIdentityApiResponse =
  /** status 200 Success */ PlatformLegalIdentityDto;
export type GetPlatformLegalIdentityApiArg = void;
export type UpdatePlatformLegalIdentityApiResponse =
  /** status 200 Success */ PlatformLegalIdentityDto;
export type UpdatePlatformLegalIdentityApiArg = {
  body: {
    [key: string]: any;
  };
};
export type ListOwnersApiResponse =
  /** status 200 Owners page */ ListOwnersResultDto;
export type ListOwnersApiArg = {
  search?: string;
  page?: number;
  pageSize?: number;
};
export type UpdateReferenceListsApiResponse =
  /** status 200 Success */ ReferenceListsResultDto;
export type UpdateReferenceListsApiArg = {
  countryCode: string;
  body: {
    [key: string]: any;
  };
};
export type GetRolePermissionsApiResponse =
  /** status 200 Success */ RolePermissionsResultDto;
export type GetRolePermissionsApiArg = void;
export type UpdateRolePermissionsApiResponse =
  /** status 200 Success */ RolePermissionsResultDto;
export type UpdateRolePermissionsApiArg = {
  updateRolePermissionsRequestDto: UpdateRolePermissionsRequestDto;
};
export type GetPlatformSupportEmailApiResponse =
  /** status 200 Success */ GetPlatformSupportEmailResultDto;
export type GetPlatformSupportEmailApiArg = void;
export type GetPlatformTermsAdminApiResponse =
  /** status 200 Success */ PlatformTermsAdminDto;
export type GetPlatformTermsAdminApiArg = void;
export type SavePlatformTermsDraftApiResponse =
  /** status 200 Success */ PlatformTermsAdminDto;
export type SavePlatformTermsDraftApiArg = {
  body: {
    [key: string]: any;
  };
};
export type PublishPlatformTermsApiResponse =
  /** status 200 Success */ PlatformTermsAdminDto;
export type PublishPlatformTermsApiArg = void;
export type UpdateUserLimitsApiResponse =
  /** status 200 Success */ UpdateUserLimitsResultDto;
export type UpdateUserLimitsApiArg = {
  userId: string;
  updateUserLimitsRequestDto: UpdateUserLimitsRequestDto;
};
export type CreateProductApiResponse =
  /** status 200 Product created successfully */ CreateProductResultDto;
export type CreateProductApiArg = {
  createProductRequestDto: CreateProductRequestDto;
};
export type GetProductsByShopApiResponse =
  /** status 200 Products retrieved successfully */ GetProductsByShopResultDto;
export type GetProductsByShopApiArg = {
  /** Shop ID to filter products */
  shopId: string;
  /** Include products that have no category (e.g. dishes created by the bulk menu import) */
  includeUncategorized?: boolean;
};
export type DeleteProductApiResponse =
  /** status 200 Product deleted successfully */ DeleteProductResultDto;
export type DeleteProductApiArg = {
  productId: string;
  /** Shop ID (required for partition key) */
  shopId: string;
};
export type GetProductByIdApiResponse =
  /** status 200 Product retrieved successfully */ GetProductResultDto;
export type GetProductByIdApiArg = {
  productId: string;
  /** Shop ID (required for partition key) */
  shopId: string;
};
export type UpdateProductApiResponse =
  /** status 200 Product updated successfully */ UpdateProductResultDto;
export type UpdateProductApiArg = {
  productId: string;
  body: {
    shopId: string;
    name?: string;
    description?: string;
    price?: number;
    categoryIds?: string[];
    images?: ProductImage[];
    nameTranslations?: TranslationMap;
    descriptionTranslations?: TranslationMap;
    allergenIds?: string[] | null;
    additiveIds?: string[] | null;
    dietaryTagIds?: string[];
    spiceLevel?: SpiceLevel | null;
    prepMinutes?: number | null;
    unavailableModes?: FulfilmentMode[];
    ageRestricted?: boolean;
    taxClassId?: string | null;
    variantGroups?: ProductVariantGroup[];
    optionGroupRefs?: string[];
    addonGroups?: ProductAddonGroup[];
    isAvailable?: boolean;
    schedule?: ProductSchedule | null;
  };
};
export type UpdateProductAvailabilityApiResponse =
  /** status 200 Dish availability updated */ UpdateProductAvailabilityResultDto;
export type UpdateProductAvailabilityApiArg = {
  productId: string;
  body: {
    shopId: string;
    isAvailable?: boolean;
  };
};
export type GetReferenceListsApiResponse =
  /** status 200 Success */ ReferenceListsResultDto;
export type GetReferenceListsApiArg = {
  countryCode: string;
};
export type CreateShopApiResponse =
  /** status 200 Shop created successfully */ CreateShopResultDto;
export type CreateShopApiArg = {
  createShopRequestDto: CreateShopRequestDto;
};
export type GetShopsApiResponse =
  /** status 200 List of all shops retrieved successfully */ GetAllShopsResultDto;
export type GetShopsApiArg = void;
export type DeleteShopApiResponse =
  /** status 200 Shop deleted successfully */ DeleteShopResultDto;
export type DeleteShopApiArg = {
  shopId: string;
};
export type GetShopByIdApiResponse =
  /** status 200 Shop retrieved successfully */ GetShopResultDto;
export type GetShopByIdApiArg = {
  shopId: string;
};
export type UpdateShopApiResponse =
  /** status 200 Shop updated successfully */ UpdateShopResultDto;
export type UpdateShopApiArg = {
  shopId: string;
  body: {
    isPaused?: boolean;
    menuLanguages?: MenuLanguage[];
    pausedMessage?: string;
    ordersPaused?: boolean;
    ordersPausedFor?: OrdersPauseDuration;
    ordersPausedMessage?: string;
    minOrderAmountCents?: number;
    address?: {
      street?: string;
      city?: string;
      state?: string;
      postcode?: string;
      country?: string;
    };
    branding?: ShopBranding | null;
    openingHours?: {
      mon: {
        open: string;
        close: string;
      }[];
      tue: {
        open: string;
        close: string;
      }[];
      wed: {
        open: string;
        close: string;
      }[];
      thu: {
        open: string;
        close: string;
      }[];
      fri: {
        open: string;
        close: string;
      }[];
      sat: {
        open: string;
        close: string;
      }[];
      sun: {
        open: string;
        close: string;
      }[];
    };
    closures?: {
      id?: string;
      start: string;
      end: string;
      reason?: string;
    }[];
  };
};
export type RejectShopAddressChangeApiResponse =
  /** status 200 Success */ RejectShopAddressChangeResultDto;
export type RejectShopAddressChangeApiArg = {
  shopId: string;
  reason?: string;
};
export type RequestShopAddressChangeApiResponse =
  /** status 200 Success */ RequestShopAddressChangeResultDto;
export type RequestShopAddressChangeApiArg = {
  shopId: string;
  body: {
    street: string;
    city: string;
    state?: string;
    postcode: string;
    country: string;
  };
};
export type ApproveShopAddressChangeApiResponse =
  /** status 200 Success */ ApproveShopAddressChangeResultDto;
export type ApproveShopAddressChangeApiArg = {
  shopId: string;
};
export type GetAuditEntriesApiResponse =
  /** status 200 Success */ GetAuditEntriesResultDto;
export type GetAuditEntriesApiArg = {
  shopId: string;
  page?: number;
  pageSize?: number;
  area?: string;
  actor?: string;
};
export type SetBusyModeApiResponse = /** status 200 Success */ BusyState;
export type SetBusyModeApiArg = {
  shopId: string;
  body: {
    on: boolean;
    minutes?: number;
  };
};
export type GetCatalogApiResponse =
  /** status 200 Catalog retrieved successfully */ GetCatalogResultDto;
export type GetCatalogApiArg = {
  shopId: string;
  /** Preferred menu language; falls back to the original */
  lang?: string;
  at?: string;
};
export type CreateCategoryApiResponse =
  /** status 200 Category created successfully */ CreateCategoryResultDto;
export type CreateCategoryApiArg = {
  shopId: string;
  body: {
    name: string;
    nameTranslations?: TranslationMap;
    sortOrder?: number;
    icon?: string;
    taxClassId?: string;
  };
};
export type GetCategoriesByShopApiResponse =
  /** status 200 Categories retrieved successfully */ GetCategoriesByShopResultDto;
export type GetCategoriesByShopApiArg = {
  shopId: string;
};
export type DeleteCategoryApiResponse =
  /** status 200 Category deleted successfully */ DeleteCategoryResultDto;
export type DeleteCategoryApiArg = {
  shopId: string;
  categoryId: string;
};
export type GetCategoryByIdApiResponse =
  /** status 200 Category retrieved successfully */ GetCategoryResultDto;
export type GetCategoryByIdApiArg = {
  shopId: string;
  categoryId: string;
};
export type UpdateCategoryApiResponse =
  /** status 200 Category updated successfully */ UpdateCategoryResultDto;
export type UpdateCategoryApiArg = {
  shopId: string;
  categoryId: string;
  body: {
    name?: string;
    nameTranslations?: TranslationMap;
    sortOrder?: number;
    icon?: string;
    taxClassId?: string;
    isAvailable?: boolean;
    schedule?: CategorySchedule | null;
  };
};
export type ApplyCategoryTaxClassApiResponse =
  /** status 200 Applied */ ApplyCategoryTaxClassResultDto;
export type ApplyCategoryTaxClassApiArg = {
  shopId: string;
  categoryId: string;
};
export type SetCategoryComboOrderApiResponse =
  /** status 200 Combo order saved */ SetCategoryComboOrderResultDto;
export type SetCategoryComboOrderApiArg = {
  shopId: string;
  categoryId: string;
  body: {
    productIds: string[];
  };
};
export type SetCategoryDishOrderApiResponse =
  /** status 200 Dish order saved */ SetCategoryDishOrderResultDto;
export type SetCategoryDishOrderApiArg = {
  shopId: string;
  categoryId: string;
  body: {
    productIds: string[];
  };
};
export type CreateComboApiResponse = /** status 200 Success */ ComboDto;
export type CreateComboApiArg = {
  shopId: string;
  body: {
    [key: string]: any;
  };
};
export type GetCombosApiResponse = /** status 200 Combos */ ComboDto[];
export type GetCombosApiArg = {
  shopId: string;
};
export type UpdateComboApiResponse = /** status 200 Combo updated */ ComboDto;
export type UpdateComboApiArg = {
  shopId: string;
  comboId: string;
  body: {
    [key: string]: any;
  };
};
export type SubmitContentReportApiResponse =
  /** status 200 Report received */ SubmitContentReportResultDto;
export type SubmitContentReportApiArg = {
  shopId: string;
  submitContentReportBody: SubmitContentReportBody;
};
export type RemoveShopCoverImageApiResponse =
  /** status 200 Shop cover image removed successfully */ ShopCoverImageResultDto;
export type RemoveShopCoverImageApiArg = {
  shopId: string;
};
export type SetShopCoverImageApiResponse =
  /** status 200 Shop cover image updated successfully */ ShopCoverImageResultDto;
export type SetShopCoverImageApiArg = {
  shopId: string;
  body: {
    imageId: string;
    url: string;
  };
};
export type ExecuteListCoverImageLibraryForShopApiResponse =
  /** status 200 Cover image library retrieved successfully */ ListCoverImageLibraryResultDto;
export type ExecuteListCoverImageLibraryForShopApiArg = {
  shopId: string;
};
export type ExecuteUseLibraryCoverImageForShopApiResponse =
  /** status 200 Shop cover image updated successfully */ ShopCoverImageResultDto;
export type ExecuteUseLibraryCoverImageForShopApiArg = {
  shopId: string;
  body: {
    libraryImageId: string;
  };
};
export type GenerateShopCoverImageUploadUrlApiResponse =
  /** status 200 Upload URL generated successfully */ {
    [key: string]: any;
  };
export type GenerateShopCoverImageUploadUrlApiArg = {
  shopId: string;
  body: {
    contentType: string;
  };
};
export type EraseCustomerApiResponse =
  /** status 200 Success */ EraseCustomerResultDto;
export type EraseCustomerApiArg = {
  shopId: string;
  body: {
    email: any;
  };
};
export type ExportShopDataApiResponse =
  /** status 200 Success */ ShopDataExportDto;
export type ExportShopDataApiArg = {
  shopId: string;
};
export type CreateDiscountCodeApiResponse =
  /** status 200 Success */ PromotionsDto;
export type CreateDiscountCodeApiArg = {
  shopId: string;
  body: {
    [key: string]: any;
  };
};
export type DeleteDiscountCodeApiResponse =
  /** status 200 Success */ PromotionsDto;
export type DeleteDiscountCodeApiArg = {
  shopId: string;
  codeId: string;
};
export type SetDiscountCodeActiveApiResponse =
  /** status 200 Success */ PromotionsDto;
export type SetDiscountCodeActiveApiArg = {
  shopId: string;
  codeId: string;
  body: {
    [key: string]: any;
  };
};
export type AcceptDpaApiResponse =
  /** status 200 Success */ ShopLegalSettingsDto;
export type AcceptDpaApiArg = {
  shopId: string;
  body: {
    version: string;
  };
};
export type GetGoLiveStatusApiResponse =
  /** status 200 Success */ GetGoLiveStatusResultDto;
export type GetGoLiveStatusApiArg = {
  shopId: string;
};
export type ExportInvoiceArchiveApiResponse =
  /** status 200 The ZIP as base64 */ InvoiceArchiveFileDto;
export type ExportInvoiceArchiveApiArg = {
  shopId: string;
  /** The restaurant's local month, as YYYY-MM */
  month: string;
};
export type GetShopLegalApiResponse =
  /** status 200 Success */ ShopLegalSettingsDto;
export type GetShopLegalApiArg = {
  shopId: string;
};
export type UpdateShopLegalApiResponse =
  /** status 200 Success */ ShopLegalSettingsDto;
export type UpdateShopLegalApiArg = {
  shopId: string;
  updateShopLegalBody: UpdateShopLegalBody;
};
export type GetShopPrivacyNoticePreviewApiResponse =
  /** status 200 Success */ ShopPrivacyNoticePreviewDto;
export type GetShopPrivacyNoticePreviewApiArg = {
  shopId: string;
};
export type RemoveShopLogoApiResponse =
  /** status 200 Shop logo removed successfully */ SetShopLogoResultDto;
export type RemoveShopLogoApiArg = {
  shopId: string;
};
export type SetShopLogoApiResponse =
  /** status 200 Shop logo updated successfully */ SetShopLogoResultDto;
export type SetShopLogoApiArg = {
  shopId: string;
  body: {
    imageId: string;
    url: string;
  };
};
export type GenerateShopLogoUploadUrlApiResponse =
  /** status 200 Upload URL generated successfully */ {
    [key: string]: any;
  };
export type GenerateShopLogoUploadUrlApiArg = {
  shopId: string;
  body: {
    contentType: string;
  };
};
export type UpdateLoyaltyApiResponse = /** status 200 Success */ PromotionsDto;
export type UpdateLoyaltyApiArg = {
  shopId: string;
  body: {
    [key: string]: any;
  };
};
export type GetLoyaltyVouchersApiResponse =
  /** status 200 Success */ GetLoyaltyVouchersResultDto;
export type GetLoyaltyVouchersApiArg = {
  shopId: string;
  page?: number;
  pageSize?: number;
};
export type SetMissedOrdersPauseLimitApiResponse = /** status 200 Updated */ {
  missedOrdersPauseLimit: number;
};
export type SetMissedOrdersPauseLimitApiArg = {
  shopId: string;
  body: {
    limit: any;
  };
};
export type RejectShopNameChangeApiResponse =
  /** status 200 Success */ RejectShopNameChangeResultDto;
export type RejectShopNameChangeApiArg = {
  shopId: string;
};
export type RequestShopNameChangeApiResponse =
  /** status 200 Success */ RequestShopNameChangeResultDto;
export type RequestShopNameChangeApiArg = {
  shopId: string;
  body: {
    requestedName: string;
  };
};
export type ApproveShopNameChangeApiResponse =
  /** status 200 Success */ ApproveShopNameChangeResultDto;
export type ApproveShopNameChangeApiArg = {
  shopId: string;
};
export type CreateOptionGroupApiResponse =
  /** status 200 Option group created successfully */ ShopOptionGroupDto;
export type CreateOptionGroupApiArg = {
  shopId: string;
  body: {
    kind: "variant" | "addon";
    name: string;
    nameTranslations?: TranslationMap;
    minSelectable?: number;
    maxSelectable?: number;
    options: ShopOptionGroupOptionInputDto[];
  };
};
export type GetOptionGroupsApiResponse =
  /** status 200 Option groups retrieved successfully */ GetOptionGroupsResultDto;
export type GetOptionGroupsApiArg = {
  shopId: string;
};
export type DeleteOptionGroupApiResponse =
  /** status 200 Option group deleted successfully */ DeleteOptionGroupResultDto;
export type DeleteOptionGroupApiArg = {
  shopId: string;
  groupId: string;
};
export type GetOptionGroupApiResponse =
  /** status 200 Option group retrieved successfully */ ShopOptionGroupDto;
export type GetOptionGroupApiArg = {
  shopId: string;
  groupId: string;
};
export type UpdateOptionGroupApiResponse =
  /** status 200 Option group updated successfully */ ShopOptionGroupDto;
export type UpdateOptionGroupApiArg = {
  shopId: string;
  groupId: string;
  body: {
    name: string;
    nameTranslations?: TranslationMap;
    minSelectable?: number;
    maxSelectable?: number;
    options: ShopOptionGroupOptionInputDto[];
  };
};
export type SetOptionAvailabilityApiResponse =
  /** status 200 Option availability updated */ ShopOptionGroupDto;
export type SetOptionAvailabilityApiArg = {
  shopId: string;
  groupId: string;
  optionId: string;
  body: {
    isAvailable: boolean;
  };
};
export type GetOrderLimitApiResponse =
  /** status 200 Success */ OrderLimitWithPaymentDto;
export type GetOrderLimitApiArg = {
  shopId: string;
};
export type GetOrderQueueApiResponse = /** status 200 Success */ OrderQueueDto;
export type GetOrderQueueApiArg = {
  shopId: string;
};
export type UpdateOrderSettingsApiResponse =
  /** status 200 Success */ OrderSettings;
export type UpdateOrderSettingsApiArg = {
  shopId: string;
  body: {
    prepMinutes?: {
      collection?: number;
      delivery?: number;
      dine_in?: number;
    };
    autoRejectMinutes?: number;
    alertEmail?: string | null;
    autoAccept?: boolean;
    dineIn?: boolean;
    autoAcceptHours?: WeeklyHours | null;
    lastOrdersMinutes?: number | null;
    busyExtraMinutes?: number;
    delivery?: boolean;
    deliveryHours?: WeeklyHours | null;
    deliveryZones?: DeliveryZone[];
    deliveryFeeTaxClassId?: string | null;
    scheduledOrders?: boolean;
    slotCapacity?: number | null;
  };
};
export type GetOrdersByShopApiResponse =
  /** status 200 Orders retrieved successfully */ GetOrdersByShopResultDto;
export type GetOrdersByShopApiArg = {
  shopId: string;
  /** 1-based page number (default: 1) */
  page?: number;
  /** Number of orders per page (default: 20, max: 100) */
  pageSize?: number;
  /** Inclusive lower bound on the order's createdAt, an ISO-8601 UTC instant (e.g. 2026-11-16T00:00:00.000Z). `total` is scoped by the same filter. */
  from?: string;
  /** Exclusive upper bound on the order's createdAt, an ISO-8601 UTC instant (e.g. 2026-11-17T00:00:00.000Z). `total` is scoped by the same filter. */
  to?: string;
  /** Inclusive lower bound on when the order reached its current terminal state (COMPLETED, REJECTED, CANCELLED or REFUNDED), i.e. the `at` of the history entry that moved it there, an ISO-8601 UTC instant. Cannot be combined with from/to (400 INVALID_INPUT). Results are sorted newest-finished-first; `total` and `stateCounts` use the same filter. */
  finishedFrom?: string;
  /** Exclusive upper bound on the same finished-at instant, an ISO-8601 UTC instant. Cannot be combined with from/to. */
  finishedTo?: string;
};
export type AcceptOrderApiResponse = /** status 200 Success */ OrderDto;
export type AcceptOrderApiArg = {
  shopId: string;
  orderId: string;
  acceptOrderBody: AcceptOrderBody;
};
export type CancelOrderApiResponse =
  /** status 200 Order cancelled and refunded; returns the updated order */ OrderDto;
export type CancelOrderApiArg = {
  shopId: string;
  orderId: string;
  cancelOrderBody: CancelOrderBody;
};
export type CompleteOrderApiResponse = /** status 200 Success */ OrderDto;
export type CompleteOrderApiArg = {
  shopId: string;
  orderId: string;
};
export type DispatchOrderApiResponse = /** status 200 Success */ OrderDto;
export type DispatchOrderApiArg = {
  shopId: string;
  orderId: string;
};
export type GetOrderDocumentApiResponse =
  /** status 200 The PDF as base64 */ InvoiceFileDto;
export type GetOrderDocumentApiArg = {
  shopId: string;
  orderId: string;
  documentId: string;
};
export type MarkOrderReadyApiResponse = /** status 200 Success */ OrderDto;
export type MarkOrderReadyApiArg = {
  shopId: string;
  orderId: string;
};
export type RefundOrderApiResponse =
  /** status 200 Refund recorded; returns the updated order */ OrderDto;
export type RefundOrderApiArg = {
  shopId: string;
  orderId: string;
  refundOrderBody: RefundOrderBody;
};
export type RejectOrderApiResponse = /** status 200 Success */ OrderDto;
export type RejectOrderApiArg = {
  shopId: string;
  orderId: string;
  rejectOrderBody: RejectOrderBody;
};
export type SearchOrdersByShopApiResponse =
  /** status 200 Matching orders, newest first */ SearchOrdersByShopResultDto;
export type SearchOrdersByShopApiArg = {
  shopId: string;
  /** Search text, trimmed; at least 3 characters. Matches order number (exact, ignoring dashes/hashes/case), customer name (case-insensitive substring) or customer phone (digits-only substring, needs 3+ digits). */
  q: string;
  /** 1-based page number (default: 1) */
  page?: number;
  /** Number of orders per page (default: 20, max: 100) */
  pageSize?: number;
};
export type AcceptPlatformTermsApiResponse =
  /** status 200 Success */ ShopLegalSettingsDto;
export type AcceptPlatformTermsApiArg = {
  shopId: string;
  body: {
    version: string;
  };
};
export type AcceptPrivacyNoticeApiResponse =
  /** status 200 Success */ ShopLegalSettingsDto;
export type AcceptPrivacyNoticeApiArg = {
  shopId: string;
  body: {
    version: string;
  };
};
export type AddProductImageApiResponse =
  /** status 200 Product image added successfully */ AddProductImageResultDto;
export type AddProductImageApiArg = {
  shopId: string;
  productId: string;
  body: {
    imageId: string;
    url: string;
    alt?: string;
    sortOrder?: number;
  };
};
export type GenerateUploadUrlApiResponse =
  /** status 200 Upload URL generated successfully */ GenerateImageUploadUrlResultDto;
export type GenerateUploadUrlApiArg = {
  shopId: string;
  productId: string;
  body: {
    contentType: string;
    fileName?: string;
    maxSizeBytes?: number;
  };
};
export type GetPromotionsApiResponse = /** status 200 Success */ PromotionsDto;
export type GetPromotionsApiArg = {
  shopId: string;
};
export type GetPushPublicKeyApiResponse =
  /** status 200 Success */ PushPublicKeyDto;
export type GetPushPublicKeyApiArg = {
  shopId: string;
};
export type SubscribePushApiResponse =
  /** status 200 Success */ SubscribePushResultDto;
export type SubscribePushApiArg = {
  shopId: string;
  body: {
    [key: string]: any;
  };
};
export type UnsubscribePushApiResponse =
  /** status 200 Success */ UnsubscribePushResultDto;
export type UnsubscribePushApiArg = {
  shopId: string;
};
export type NegotiateRealtimeApiResponse =
  /** status 200 Success */ RealtimeConnectionDto;
export type NegotiateRealtimeApiArg = {
  shopId: string;
};
export type GetSalesReportApiResponse = /** status 200 Success */ SalesReport;
export type GetSalesReportApiArg = {
  shopId: string;
  from: any;
  to: any;
  /** Menu language for the top-dish names (e.g. de, en). Names come from the current catalog in this language; a deleted dish or combo keeps the name from its orders. Defaults to the shop's first menu language. */
  lang?: string;
};
export type RestoreShopApiResponse = /** status 200 Shop restored */ {
  success: boolean;
};
export type RestoreShopApiArg = {
  shopId: string;
};
export type CreateStaffApiResponse = /** status 200 Success */ StaffAccountDto;
export type CreateStaffApiArg = {
  shopId: string;
  body: {
    username: string;
    password: string;
    role: StaffRole;
    displayName?: string | null;
  };
};
export type ListStaffApiResponse = /** status 200 Success */ ListStaffResultDto;
export type ListStaffApiArg = {
  shopId: string;
};
export type DeleteStaffApiResponse =
  /** status 200 Success */ DeleteStaffResultDto;
export type DeleteStaffApiArg = {
  shopId: string;
  staffId: string;
};
export type UpdateStaffApiResponse = /** status 200 Success */ StaffAccountDto;
export type UpdateStaffApiArg = {
  shopId: string;
  staffId: string;
  body: {
    role?: StaffRole;
    displayName?: string | null;
    isActive?: boolean;
  };
};
export type ResetStaffPasswordApiResponse =
  /** status 200 Success */ StaffAccountDto;
export type ResetStaffPasswordApiArg = {
  shopId: string;
  staffId: string;
  body: {
    password: string;
  };
};
export type DisconnectStripeAccountApiResponse =
  /** status 200 Success */ DisconnectStripeAccountResultDto;
export type DisconnectStripeAccountApiArg = {
  shopId: string;
};
export type CreateStripeAccountSessionApiResponse =
  /** status 200 Success */ CreateStripeAccountSessionResultDto;
export type CreateStripeAccountSessionApiArg = {
  shopId: string;
  body: {
    purpose?: "onboarding" | "management";
  };
};
export type CancelShopSubscriptionApiResponse =
  /** status 200 Success */ CancelShopSubscriptionResultDto;
export type CancelShopSubscriptionApiArg = {
  shopId: string;
};
export type GetShopSubscriptionApiResponse =
  /** status 200 Success */ GetShopSubscriptionResultDto;
export type GetShopSubscriptionApiArg = {
  shopId: string;
};
export type CreateSubscriptionCheckoutApiResponse =
  /** status 200 Success */ SubscriptionChangeResultDto;
export type CreateSubscriptionCheckoutApiArg = {
  shopId: string;
  body: {
    [key: string]: any;
  };
};
export type ConfirmSubscriptionCheckoutApiResponse =
  /** status 200 Success */ GetShopSubscriptionResultDto;
export type ConfirmSubscriptionCheckoutApiArg = {
  shopId: string;
  body: {
    [key: string]: any;
  };
};
export type ClearLimitOverrideApiResponse =
  /** status 200 Success */ LimitOverrideResultDto;
export type ClearLimitOverrideApiArg = {
  shopId: string;
};
export type SetLimitOverrideApiResponse =
  /** status 200 Success */ LimitOverrideResultDto;
export type SetLimitOverrideApiArg = {
  shopId: string;
  setLimitOverrideRequestDto: SetLimitOverrideRequestDto;
};
export type OverrideShopSubscriptionApiResponse =
  /** status 200 Success */ OverrideShopSubscriptionResultDto;
export type OverrideShopSubscriptionApiArg = {
  shopId: string;
  overrideShopSubscriptionRequestDto: OverrideShopSubscriptionRequestDto;
};
export type RemoveShopSubscriptionOverrideApiResponse =
  /** status 200 Success */ OverrideShopSubscriptionResultDto;
export type RemoveShopSubscriptionOverrideApiArg = {
  shopId: string;
};
export type CreateBillingPortalSessionApiResponse = /** status 200 Success */ {
  url: string;
};
export type CreateBillingPortalSessionApiArg = {
  shopId: string;
};
export type ResumeShopSubscriptionApiResponse =
  /** status 200 Success */ ResumeShopSubscriptionResultDto;
export type ResumeShopSubscriptionApiArg = {
  shopId: string;
};
export type RetrySubscriptionPaymentApiResponse =
  /** status 200 Success */ GetShopSubscriptionResultDto;
export type RetrySubscriptionPaymentApiArg = {
  shopId: string;
};
export type CancelScheduledChangeApiResponse =
  /** status 200 Success */ GetShopSubscriptionResultDto;
export type CancelScheduledChangeApiArg = {
  shopId: string;
};
export type SetShopOfflineBySuperadminApiResponse = /** status 200 Updated */ {
  offlineBySuperadmin: boolean;
  offlineBySuperadminReason?: string;
};
export type SetShopOfflineBySuperadminApiArg = {
  shopId: string;
  body: {
    offline: boolean;
    reason?: string;
  };
};
export type GetShopUsageApiResponse =
  /** status 200 Success */ GetShopUsageResultDto;
export type GetShopUsageApiArg = {
  shopId: string;
};
export type ReconcileShopUsageApiResponse =
  /** status 200 Success */ ReconcileShopUsageResultDto;
export type ReconcileShopUsageApiArg = {
  shopId: string;
};
export type GetMyShopsApiResponse =
  /** status 200 Shops where the user is an active owner member */ GetMyShopsResultDto;
export type GetMyShopsApiArg = void;
export type ListPublicShopsApiResponse =
  /** status 200 Listed shops, sorted by name */ GetPublicShopsResultDto;
export type ListPublicShopsApiArg = void;
export type CheckSlugAvailabilityApiResponse =
  /** status 200 Availability checked successfully */ {
    slug: string;
    available: boolean;
  };
export type CheckSlugAvailabilityApiArg = {
  slug: string;
};
export type GetShopBySlugApiResponse =
  /** status 200 Shop retrieved successfully */ GetShopBySlugResultDto;
export type GetShopBySlugApiArg = {
  slug: string;
};
export type GetPublicLegalPackApiResponse =
  /** status 200 Success */ PublicLegalPackDto;
export type GetPublicLegalPackApiArg = {
  slug: string;
  lang?: any;
};
export type StaffLoginApiResponse =
  /** status 200 Success */ StaffLoginResultDto;
export type StaffLoginApiArg = {
  staffLoginRequestDto: StaffLoginRequestDto;
};
export type GetStaffMeApiResponse =
  /** status 200 Success */ GetStaffMeResultDto;
export type GetStaffMeApiArg = void;
export type UpdateMyStaffLanguageApiResponse =
  /** status 200 Success */ UpdateMyStaffLanguageResultDto;
export type UpdateMyStaffLanguageApiArg = {
  updateMyStaffLanguageRequestDto: UpdateMyStaffLanguageRequestDto;
};
export type GetRejectionWatchApiResponse =
  /** status 200 Success */ RejectionWatchDto;
export type GetRejectionWatchApiArg = void;
export type GetMeApiResponse = /** status 200 Success */ GetMeResultDto;
export type GetMeApiArg = void;
export type UpdateMyLanguageApiResponse =
  /** status 200 Success */ GetMeResultDto;
export type UpdateMyLanguageApiArg = {
  updateMyLanguageRequestDto: UpdateMyLanguageRequestDto;
};
export type StripeWebhookApiResponse = /** status 200 Event received */ {
  received?: boolean;
};
export type StripeWebhookApiArg = {
  handleCheckoutSessionCompletedInput: HandleCheckoutSessionCompletedInput;
};
export type StripeConnectWebhookApiResponse = /** status 200 Success */ {
  received?: boolean;
};
export type StripeConnectWebhookApiArg = {
  body: {
    sessionId: string;
    paymentIntentId: string;
    connectAccountId?: any;
  };
};
export type MenuLanguage = "de" | "en";
export type StoredOrderState =
  | "PLACED"
  | "ACCEPTED"
  | "READY"
  | "OUT_FOR_DELIVERY"
  | "COMPLETED"
  | "REJECTED"
  | "CANCELLED"
  | "REFUNDED";
export type OrderState =
  | "PLACED"
  | "ACCEPTED"
  | "IN_PREPARATION"
  | "READY"
  | "OUT_FOR_DELIVERY"
  | "COMPLETED"
  | "REJECTED"
  | "CANCELLED"
  | "REFUNDED";
export type FulfilmentMode = "collection" | "delivery" | "dine_in";
export type PaymentStatus =
  "authorized" | "paid" | "partially_refunded" | "refunded" | "canceled";
export type DisplayPaymentStatus = PaymentStatus | "not_paid_online";
export type InvoiceDocumentType = "invoice" | "cancellation" | "correction";
export type OrderDocumentDto = {
  id: string;
  kind: InvoiceDocumentType;
  number: string;
};
export type DeliveryAddress = {
  street: string;
  postcode: string;
  city: string;
};
export type OrderDiscountKind = "code" | "voucher";
export type StaffRejectReason =
  "too_busy" | "item_unavailable" | "closing_soon" | "other";
export type RejectReason =
  | StaffRejectReason
  | "no_response"
  | "payment_failed"
  | "payment_unavailable"
  | "shop_unavailable";
export type CustomerOrderDto = {
  orderId: string;
  orderRef: string;
  emailsEnabled: boolean;
  shopSlug: string;
  shopName: string;
  sellerPhone: string | null;
  timezone: string;
  language: MenuLanguage;
  state: StoredOrderState;
  displayState: OrderState;
  fulfilmentMode: FulfilmentMode;
  table: {
    label: string;
  } | null;
  scheduledFor: string | null;
  paymentStatus: DisplayPaymentStatus;
  refundedCents: number;
  refundFailed: boolean;
  documents: OrderDocumentDto[];
  readyAt: string | null;
  items: {
    productName: string;
    quantity: number;
    unitPriceCents: number;
    lineTotalCents: number;
    selectedVariantOptionName: string | null;
    selectedAddonOptionNames: string[];
    combo?: {
      line: number;
      productId: string;
      name: string;
    } | null;
    ageRestricted: boolean;
  }[];
  subtotalCents: number;
  totalCents: number;
  deliveryFeeCents: number | null;
  deliveryAddress: DeliveryAddress | null;
  discount: {
    kind: OrderDiscountKind;
    code: string;
    cents: number;
  } | null;
  currency: string;
  createdAt: string;
  canCancel: boolean;
  paymentHeld: boolean;
  rejectionReason: RejectReason | null;
  cancellationReason: StaffRejectReason | null;
};
export type ErrorResponse = {
  ok: boolean;
  code: string;
  error: string;
};
export type LegalSection = {
  heading: string;
  paragraphs: string[];
};
export type PlatformDocument = {
  version: string;
  isDraft: boolean;
  publishedAt: string;
  title: {
    de: string;
    en: string;
  };
  sections: {
    de: LegalSection[];
    en: LegalSection[];
  };
};
export type SubProcessor = {
  id: "azure" | "entra" | "acs";
  name: string;
  purpose: {
    de: string;
    en: string;
  };
  location: {
    de: string;
    en: string;
  };
};
export type PlatformLegalPublicDto = {
  platformName: string;
  salesSiteUrl: string | null;
  operator: {
    legalName: string;
    address: string;
    email: string;
  };
  euRepresentative: {
    name: string;
    address: string;
    email: string;
  } | null;
  subProcessors: SubProcessor[];
  currentDpaVersion: string;
  currentDpaIsDraft: boolean;
};
export type PlatformTermsVersionDto = {
  version: string;
  text: {
    de: string;
    en: string;
  };
  publishedAt: string;
  publishedBy: string;
  publishedByLabel: string;
  versionLabel: string;
};
export type PlatformTermsDocumentDto = PlatformTermsVersionDto | null;
export type CardCheckoutResultDto = {
  kind: "card";
  sessionId: string;
  orderId: string;
  accessToken: string;
  clientSecret: string;
  subtotalCents: number;
  totalCents: number;
  currency: string;
  stripeConnectAccountId: string;
};
export type PlacedCheckoutResultDto = {
  kind: "placed";
  orderId: string;
  orderRef: string;
  accessToken: string;
  subtotalCents: number;
  totalCents: number;
  currency: string;
};
export type CheckoutResultDto = CardCheckoutResultDto | PlacedCheckoutResultDto;
export type ComboChoiceInput = {
  groupId: string;
  productId: string;
  selectedVariantOptionId?: string;
  selectedAddonOptionIds?: string[];
};
export type CheckoutItemDto = {
  productId: string;
  quantity: number;
  selectedVariantOptionId?: string;
  selectedAddonOptionIds?: string[];
  expectedUnitPriceCents?: number;
  comboChoices?: ComboChoiceInput[];
};
export type PaymentMethod = "card";
export type CustomerAddress = {
  street: string;
  postcode: string;
  city: string;
  country: string;
};
export type LegalRevisions = {
  terms: number;
  withdrawal: number;
};
export type CheckoutRequestDto = {
  shopId: string;
  items: CheckoutItemDto[];
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerNotes?: string;
  fulfilmentMode?: FulfilmentMode;
  paymentMethod?: PaymentMethod;
  customerAddress?: CustomerAddress;
  deliveryAddress?: DeliveryAddress;
  expectedDeliveryFeeCents?: number;
  table?: string;
  scheduledFor?: string;
  discountCode?: string;
  expectedDiscountCents?: number;
  loyaltyOptIn?: boolean;
  replacesOrderId?: string;
  replacesAccessToken?: string;
  idempotencyKey?: string;
  language?: string;
  legalRevisions?: LegalRevisions;
  ageConfirmedAt?: string;
};
export type GetOrderByPaymentIntentResultDto = {
  orderId: string;
  orderRef: string;
  state: StoredOrderState;
  displayState: OrderState;
  fulfilmentMode: FulfilmentMode;
  paymentStatus: PaymentStatus;
  readyAt: string | null;
  items: {
    productId: string;
    productName: string;
    ageRestricted: boolean;
    quantity: number;
    unitPriceCents: number;
    selectedVariantOptionId?: string;
    selectedVariantOptionName?: string;
    selectedAddonOptionIds?: string[];
    selectedAddonOptionNames?: string[];
    lineTotalCents: number;
  }[];
  subtotalCents: number;
  totalCents: number;
  currency: string;
  customerName: string;
  createdAt: string;
};
export type LineStatus =
  "ok" | "price_changed" | "unavailable" | "invalid_options";
export type QuoteLineDto = {
  index: number;
  productId: string;
  name: string | null;
  quantity: number;
  status: LineStatus;
  unitPriceCents: number | null;
  expectedUnitPriceCents: number | null;
  lineTotalCents: number | null;
};
export type TimeLimitedLineDto = {
  index: number;
  servedNow: boolean;
  servedLater: boolean;
};
export type DiscountProblem =
  | "unknown"
  | "not_started"
  | "expired"
  | "used_up"
  | "already_used"
  | "minimum"
  | "too_small";
export type BasketQuoteDto = {
  currency: string;
  fulfilmentMode: FulfilmentMode;
  scheduleHorizonDays: number;
  lines: QuoteLineDto[];
  subtotalCents: number;
  deliveryFeeCents: number | null;
  totalCents: number;
  postcodeServed: boolean | null;
  taxCents: number;
  minOrderAmountCents: number;
  belowMinimum: boolean;
  openNow: boolean;
  paymentMethods: PaymentMethod[];
  addressRequired: boolean;
  prepMinutes: number;
  orderLimitReached: boolean;
  slots: string[];
  scheduledFor: string | null;
  slotAvailable: boolean | null;
  servedNow: boolean;
  timeLimited: TimeLimitedLineDto[];
  acceptsCodes: boolean;
  discount: {
    kind: OrderDiscountKind;
    code: string;
    cents: number;
  } | null;
  discountProblem: DiscountProblem | null;
  discountMinSubtotalCents: number | null;
  loyalty: {
    everyOrders: number;
    rewardCents: number;
  } | null;
};
export type QuoteBasketRequestDto = {
  shopId: string;
  items: CheckoutItemDto[];
  fulfilmentMode?: FulfilmentMode;
  language?: string;
  postcode?: string;
  scheduledFor?: string;
  discountCode?: string;
};
export type WarningLevel = 0 | 80 | 90 | 95 | 100;
export type OrderLimitStatus = {
  periodKey: string;
  acceptedOrderCount: number;
  limit: number | null;
  warningLevel: WarningLevel;
  limitReached: boolean;
};
export type OwnerOverviewShop = {
  shopId: string;
  name: string;
  slug: string;
  isPaused: boolean;
  currency: string;
  timezone: string;
  today: {
    date: string;
    orderCount: number;
    takingsCents: number;
  };
  waitingCount: number;
  orderLimit: OrderLimitStatus;
};
export type OwnerOverview = {
  generatedAt: string;
  shops: OwnerOverviewShop[];
  truncated: boolean;
  combinedToday: {
    currency: string;
    orderCount: number;
    takingsCents: number;
  } | null;
};
export type PlanLimit = {
  key: string;
  value: number;
};
export type Plan = {
  id: string;
  name: string;
  internalKey: string;
  isDefault: boolean;
  isVisible: boolean;
  sortOrder: number;
  limits: PlanLimit[];
  createdAt: string;
  updatedAt: string;
};
export type CreatePlanResultDto = {
  plan: Plan;
};
export type CreatePlanRequestDto = {
  name: string;
  internalKey: string;
  isDefault?: boolean;
  isVisible?: boolean;
  sortOrder?: number;
  limits?: {
    key: string;
    value: number;
  }[];
};
export type GetPlansResultDto = {
  plans: Plan[];
};
export type PlanPricing = {
  id: string;
  planId: string;
  currency: string;
  monthlyAmountCents: number;
  yearlyAmountCents: number;
  billingPriceIdMonthly: string | null;
  billingPriceIdYearly: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};
export type GetPlanResultDto = {
  plan: Plan;
  pricing: PlanPricing[];
};
export type UpdatePlanResultDto = {
  plan: Plan;
};
export type UpdatePlanRequestDto = {
  name?: string;
  isVisible?: boolean;
  sortOrder?: number;
  limits?: {
    key: string;
    value: number;
  }[];
};
export type GetPlanPricingResultDto = PlanPricing[];
export type SetPlanPricingResultDto = {
  pricing: PlanPricing;
};
export type SetPlanPricingRequestDto = {
  currency: string;
  monthlyAmountCents: number;
  yearlyAmountCents: number;
  billingPriceIdMonthly?: string | null;
  billingPriceIdYearly?: string | null;
};
export type GetSystemConfigResultDto = {
  maxShopsDefault: number;
  emailEnabled: boolean;
  scheduleHorizonDays: number;
  auditLogRetentionDays: number;
  supportEmail: string;
  emailTransportConfigured: boolean;
};
export type UpdateSystemConfigResultDto = {
  maxShopsDefault: number;
  emailEnabled: boolean;
  scheduleHorizonDays: number;
  auditLogRetentionDays: number;
  supportEmail: string;
};
export type UpdateSystemConfigRequestDto = {
  maxShopsDefault?: number;
  emailEnabled?: boolean;
  scheduleHorizonDays?: number;
  auditLogRetentionDays?: number;
  supportEmail?: string;
};
export type PreviewAuditLogRetentionResultDto = {
  wouldDeleteCount: number;
};
export type ContentReportCategory =
  | "illegal_goods"
  | "fraud_or_scam"
  | "hate_or_harassment"
  | "copyright_or_trademark"
  | "personal_data"
  | "other";
export type ContentReportStatus = "received" | "actioned" | "dismissed";
export type ContentReportDecision = {
  decision: "actioned" | "dismissed";
  reason: string;
  decidedBy: string;
  decidedAt: string;
  decidedByLabel?: string;
  decidedByDeleted?: boolean;
};
export type ContentReport = {
  id: string;
  shopId: string;
  shopSlug: string;
  shopName: string;
  category: ContentReportCategory;
  reason: string;
  /** Absolute http(s) URL supplied by the reporter, when one was given. Constrained on the write path (see SubmitContentReportBody.contentUrl); rows written before that constraint existed are not migrated. */
  contentUrl?: string;
  reporterName?: string;
  reporterEmail?: string;
  ipHash?: string;
  status: ContentReportStatus;
  receivedAt: string;
  decision?: ContentReportDecision;
};
export type DecideContentReportBody = {
  decision: "actioned" | "dismissed";
  reason: string;
};
export type CoverLibraryImage = {
  id: string;
  name: string;
  imageUrl: string;
  cardImageUrl: string;
  createdAt: string;
  order: number;
};
export type ListCoverImageLibraryResultDto = {
  images: CoverLibraryImage[];
  defaultImageId: string | null;
};
export type RegisterCoverLibraryImageRequestDto = {
  imageId: string;
  url: string;
  name: string;
};
export type DeleteCoverLibraryImageResultDto = {
  id: string;
  deleted: true;
};
export type SetDefaultCoverLibraryImageResultDto = {
  defaultImageId: string;
};
export type GenerateCoverLibraryUploadUrlResultDto = {
  imageId: string;
  uploadUrl: string;
  blobUrl: string;
  expiresAt: string;
};
export type GenerateCoverLibraryUploadUrlRequestDto = {
  contentType: string;
};
export type NearOrderLimitRowDto = {
  shopId: string;
  name: string;
  acceptedOrderCount: number;
  limit: number;
  warningLevel: 80 | 90 | 95 | 100;
};
export type PaymentFailedRowDto = {
  shopId: string;
  name: string;
  daysLeft: number;
  graceEndsAt: string;
  droppedForNonPayment: boolean;
};
export type CardPaymentsNotReadyRowDto = {
  shopId: string;
  name: string;
  connectOnboardingStatus: ("not_started" | "pending") | null;
};
export type DashboardAttentionDto = {
  nearOrderLimit: NearOrderLimitRowDto[];
  paymentFailed: PaymentFailedRowDto[];
  cardPaymentsNotReady: CardPaymentsNotReadyRowDto[];
};
export type PlatformLegalIdentityDto = {
  platformName: string;
  salesSiteUrl: string | null;
  operator: {
    legalName: string;
    address: string;
    email: string;
  };
  euRepresentative: {
    name: string;
    address: string;
    email: string;
  } | null;
  updatedAt: string | null;
  updatedBy: string | null;
};
export type OwnerSummaryDto = {
  userId: string;
  email?: string;
  name?: string;
  maxShops: number | null;
  effectiveLimit: number;
  shopCount: number;
};
export type ListOwnersResultDto = {
  owners: OwnerSummaryDto[];
  total: number;
  page: number;
  pageSize: number;
};
export type LocalizedLabel = {
  de: string;
  en: string;
};
export type AllergenDef = {
  id: string;
  labels: LocalizedLabel;
  isActive: boolean;
};
export type AdditiveDef = {
  id: string;
  code: number;
  labels: LocalizedLabel;
  isActive: boolean;
};
export type TaxClassDef = {
  id: string;
  labels: LocalizedLabel;
  isActive: boolean;
};
export type TaxRateRow = {
  taxClassId: string;
  fulfilmentMode: FulfilmentMode;
  rateBasisPoints: number;
  effectiveFrom: string;
};
export type CurrentTaxRate = {
  taxClassId: string;
  rates: {
    collection: number | null;
    delivery: number | null;
    dine_in: number | null;
  };
};
export type DietaryTagId =
  "vegetarian" | "vegan" | "halal" | "gluten_free" | "lactose_free";
export type SpiceLevel = "mild" | "medium" | "hot";
export type ReferenceListsResultDto = {
  countryCode: string;
  allergens: AllergenDef[];
  additives: AdditiveDef[];
  taxClasses: TaxClassDef[];
  defaultTaxClassId: string | null;
  taxRates: TaxRateRow[];
  currentTaxRates: CurrentTaxRate[];
  taxRatesUniformAcrossModes: boolean;
  dietaryTags: {
    id: DietaryTagId;
    labels: LocalizedLabel;
  }[];
  spiceLevels: {
    id: SpiceLevel;
    labels: LocalizedLabel;
  }[];
  updatedAt: string | null;
};
export type ShopPermission =
  | "view_orders"
  | "manage_menu"
  | "manage_stock"
  | "manage_shop"
  | "manage_staff"
  | "manage_billing"
  | "view_audit"
  | "refund_orders"
  | "view_reports";
export type RolePermissionsResultDto = {
  owner: ShopPermission[];
  manager: ShopPermission[];
  staff: ShopPermission[];
  updatedAt: string | null;
};
export type UpdateRolePermissionsRequestDto = {
  manager: ShopPermission[];
  staff: ShopPermission[];
};
export type GetPlatformSupportEmailResultDto = {
  supportEmail: string;
};
export type PlatformTermsAdminDto = {
  draft: {
    de: string;
    en: string;
  };
  current: PlatformTermsVersionDto | null;
  history: PlatformTermsVersionDto[];
  updatedAt: string | null;
  updatedBy: string | null;
  nextAppliesFrom: string;
};
export type UpdateUserLimitsResultDto = {
  userId: string;
  maxShops: number | null;
};
export type UpdateUserLimitsRequestDto = {
  maxShops: number | null;
};
export type TranslationMap = {
  de?: string;
  en?: string;
};
export type ProductSchedule = {
  startDate: string;
  endDate?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  daysOfWeek?: number[];
  offerPrice?: number | null;
  offerLabel?: string | null;
  offerLabelTranslations?: TranslationMap;
};
export type CreateProductResultDto = {
  nameTranslations: TranslationMap;
  descriptionTranslations: TranslationMap;
  allergenIds: string[] | null;
  additiveIds: string[] | null;
  dietaryTagIds: string[];
  spiceLevel: SpiceLevel | null;
  prepMinutes: number | null;
  unavailableModes: FulfilmentMode[];
  ageRestricted: boolean;
  taxClassId: string | null;
  isDeclared: boolean;
  optionGroupRefs: string[];
  id: string;
  shopId: string;
  name: string;
  description: string;
  price: number;
  isAvailable: boolean;
  isDeleted: boolean;
  schedule?: ProductSchedule | null;
  createdAt: string;
  updatedAt: string;
};
export type ProductImage = {
  id: string;
  url: string;
  alt?: string;
  sortOrder?: number;
  createdAt: string;
};
export type ProductOption = {
  id: string;
  name: string;
  nameTranslations?: TranslationMap;
  priceDelta: number;
  isAvailable: boolean;
  allergenIds?: string[];
  additiveIds?: string[];
  category?: string;
};
export type ProductVariantGroup = {
  id: string;
  name: string;
  nameTranslations?: TranslationMap;
  options: ProductOption[];
};
export type ProductAddonGroup = {
  id: string;
  name: string;
  nameTranslations?: TranslationMap;
  minSelectable: number;
  maxSelectable: number;
  options: ProductOption[];
};
export type CreateProductRequestDto = {
  shopId: string;
  name: string;
  description?: string;
  price: number;
  categoryIds?: string[];
  images?: ProductImage[];
  nameTranslations?: TranslationMap;
  descriptionTranslations?: TranslationMap;
  allergenIds?: string[] | null;
  additiveIds?: string[] | null;
  dietaryTagIds?: string[];
  spiceLevel?: SpiceLevel | null;
  prepMinutes?: number | null;
  unavailableModes?: FulfilmentMode[];
  ageRestricted?: boolean;
  taxClassId?: string | null;
  variantGroups?: ProductVariantGroup[];
  optionGroupRefs?: string[];
  addonGroups?: ProductAddonGroup[];
  isAvailable?: boolean;
  schedule?: ProductSchedule | null;
};
export type ProductDto = {
  nameTranslations: TranslationMap;
  descriptionTranslations: TranslationMap;
  allergenIds: string[] | null;
  additiveIds: string[] | null;
  dietaryTagIds: string[];
  spiceLevel: SpiceLevel | null;
  prepMinutes: number | null;
  unavailableModes: FulfilmentMode[];
  ageRestricted: boolean;
  taxClassId: string | null;
  isDeclared: boolean;
  optionGroupRefs: string[];
  id: string;
  shopId: string;
  name: string;
  description: string;
  price: number;
  categories: {
    id: string;
    name: string;
    sortOrder: number;
    icon?: string;
  }[];
  categoryOrder?: {
    [key: string]: number;
  };
  images: ProductImage[];
  variantGroups?: ProductVariantGroup[];
  addonGroups?: ProductAddonGroup[];
  schedule?: ProductSchedule | null;
  isAvailable: boolean;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
};
export type GetProductsByShopResultDto = ProductDto[];
export type DeleteProductResultDto = {
  success: boolean;
};
export type GetProductResultDto = {
  nameTranslations: TranslationMap;
  descriptionTranslations: TranslationMap;
  allergenIds: string[] | null;
  additiveIds: string[] | null;
  dietaryTagIds: string[];
  spiceLevel: SpiceLevel | null;
  prepMinutes: number | null;
  unavailableModes: FulfilmentMode[];
  ageRestricted: boolean;
  taxClassId: string | null;
  isDeclared: boolean;
  optionGroupRefs: string[];
  id: string;
  shopId: string;
  name: string;
  description: string;
  price: number;
  isAvailable: boolean;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
  images: ProductImage[];
  categories: {
    id: string;
    name: string;
    sortOrder: number;
    icon?: string;
  }[];
  variantGroups?: ProductVariantGroup[];
  addonGroups?: ProductAddonGroup[];
  schedule?: ProductSchedule | null;
};
export type UpdateProductResultDto = {
  nameTranslations: TranslationMap;
  descriptionTranslations: TranslationMap;
  allergenIds: string[] | null;
  additiveIds: string[] | null;
  dietaryTagIds: string[];
  spiceLevel: SpiceLevel | null;
  prepMinutes: number | null;
  unavailableModes: FulfilmentMode[];
  ageRestricted: boolean;
  taxClassId: string | null;
  isDeclared: boolean;
  optionGroupRefs: string[];
  id: string;
  shopId: string;
  name: string;
  description: string;
  price: number;
  isAvailable: boolean;
  isDeleted: boolean;
  schedule?: ProductSchedule | null;
  createdAt: string;
  updatedAt: string;
};
export type UpdateProductAvailabilityResultDto = {
  id: string;
  shopId: string;
  isAvailable: boolean;
  updatedAt: string;
};
export type CreateShopResultDto = {
  id: string;
  slug: string;
  name: string;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
};
export type ShopBranding = {
  logoUrl: string | null;
  heroImageUrl: string | null;
  accentColor: string | null;
  showHero?: boolean;
  logoIncludesName?: boolean;
};
export type CreateShopRequestDto = {
  name: string;
  slug?: string;
  countryCode: string;
  currency: string;
  timezone: string;
  minOrderAmountCents: number;
  address: {
    street?: string;
    city?: string;
    state?: string;
    postcode?: string;
    country?: string;
  };
  openingHours: {
    mon: {
      open: string;
      close: string;
    }[];
    tue: {
      open: string;
      close: string;
    }[];
    wed: {
      open: string;
      close: string;
    }[];
    thu: {
      open: string;
      close: string;
    }[];
    fri: {
      open: string;
      close: string;
    }[];
    sat: {
      open: string;
      close: string;
    }[];
    sun: {
      open: string;
      close: string;
    }[];
  };
  industry?: string;
  pausedMessage?: string;
  orderAcceptanceMode?: "auto";
  closures?: {
    id: string;
    start: string;
    end: string;
    reason?: string;
  }[];
  branding?: ShopBranding | null;
  menuLanguage?: MenuLanguage;
  acceptDpaVersion?: string;
  acceptPlatformTermsVersion?: string;
};
export type OrdersAutoPaused = {
  missedOrders: number;
  at: string;
};
export type ShopLegalDocumentSummaryDto = {
  currentVersion: string | null;
  acceptedVersion: string | null;
  acceptedAt: string | null;
  needsAcceptance: boolean;
  appliesFrom: string | null;
  blocking: boolean;
  overdueSince: string | null;
};
export type ShopLegalSummaryDto = {
  dpa: ShopLegalDocumentSummaryDto;
  privacyNotice: {
    unavailable: boolean;
    currentVersion: string | null;
    acceptedVersion: string | null;
    acceptedAt: string | null;
    needsAcceptance: boolean;
    appliesFrom: string | null;
    blocking: boolean;
    overdueSince: string | null;
  };
  platformTerms: ShopLegalDocumentSummaryDto;
  hasOpenItems: boolean;
  hasOverdueItems: boolean;
};
export type ShopSummaryDto = {
  id: string;
  ownerId: string | null;
  slug: string;
  name: string;
  isDeleted: boolean;
  deletedAt?: string;
  isPaused: boolean;
  pausedMessage?: string;
  ordersPaused: boolean;
  ordersPausedUntil: string | null;
  ordersAutoPaused: OrdersAutoPaused | null;
  missedOrdersPauseLimit: number;
  ordersPausedMessage?: string;
  isOffline: boolean;
  offlineBySuperadmin: boolean;
  offlineBySuperadminReason?: string;
  offlineLegalOverdue: boolean;
  offlineLegalOverdueAt?: string;
  orderAcceptanceMode: string;
  currency: string;
  timezone: string;
  minOrderAmountCents: number;
  addressLocked: boolean;
  address: {
    street?: string;
    city?: string;
    state?: string;
    postcode?: string;
    country?: string;
  };
  openingHours: {
    mon: {
      open: string;
      close: string;
    }[];
    tue: {
      open: string;
      close: string;
    }[];
    wed: {
      open: string;
      close: string;
    }[];
    thu: {
      open: string;
      close: string;
    }[];
    fri: {
      open: string;
      close: string;
    }[];
    sat: {
      open: string;
      close: string;
    }[];
    sun: {
      open: string;
      close: string;
    }[];
  };
  closures: {
    id: string;
    start: string;
    end: string;
    reason?: string;
  }[];
  branding: ShopBranding | null;
  pendingNameChange: {
    requestedName: string;
    requestedSlug: string;
    requestedBy: string;
    requestedAt: string;
    requestedByLabel?: string;
    requestedByDeleted?: boolean;
  } | null;
  pendingAddressChange: {
    requestedAddress: {
      street: string;
      city: string;
      state?: string;
      postcode: string;
      country: string;
    };
    requestedBy: string;
    requestedAt: string;
    requestedByLabel?: string;
    requestedByDeleted?: boolean;
  } | null;
  legalSummary: ShopLegalSummaryDto;
  createdAt: string;
  updatedAt: string;
};
export type GetAllShopsResultDto = {
  shops: ShopSummaryDto[];
  total: number;
};
export type DeleteShopResultDto = {
  success: boolean;
};
export type ShopRoleKey = "owner" | "manager" | "staff";
export type WeeklyHours = {
  mon: {
    open: string;
    close: string;
  }[];
  tue: {
    open: string;
    close: string;
  }[];
  wed: {
    open: string;
    close: string;
  }[];
  thu: {
    open: string;
    close: string;
  }[];
  fri: {
    open: string;
    close: string;
  }[];
  sat: {
    open: string;
    close: string;
  }[];
  sun: {
    open: string;
    close: string;
  }[];
};
export type DeliveryZone = {
  postcode: string;
  feeCents: number;
  minOrderCents: number;
};
export type OrderSettings = {
  autoRejectMinutes: number;
  alertEmail: string | null;
  autoAccept: boolean;
  dineIn: boolean;
  autoAcceptHours: WeeklyHours | null;
  prepMinutes: {
    collection: number;
    delivery: number;
    dine_in: number;
  };
  lastOrdersMinutes: number | null;
  busyExtraMinutes: number;
  delivery: boolean;
  deliveryHours: WeeklyHours | null;
  deliveryZones: DeliveryZone[];
  deliveryFeeTaxClassId: string | null;
  scheduledOrders: boolean;
  slotCapacity: number | null;
};
export type LegalTakedownDocument = "dpa" | "privacy_notice" | "platform_terms";
export type ShopLegalWarningDto = {
  offlineReason: "legal_overdue" | null;
  items: {
    document: LegalTakedownDocument;
    name: string;
    appliesFrom: string | null;
    blocking: boolean;
  }[];
};
export type GetShopResultDto = {
  id: string;
  slug: string;
  name: string;
  isDeleted: boolean;
  deletedAt?: string;
  isPaused: boolean;
  pausedMessage?: string;
  ordersPaused: boolean;
  ordersPausedUntil: string | null;
  ordersAutoPaused: OrdersAutoPaused | null;
  ordersPausedMessage?: string;
  isOffline: boolean;
  offlineBySuperadmin: boolean;
  offlineLegalOverdue: boolean;
  offlineBySuperadminReason?: string;
  orderAcceptanceMode: string;
  currency: string;
  timezone: string;
  minOrderAmountCents: number;
  addressLocked: boolean;
  address: {
    street?: string;
    city?: string;
    state?: string;
    postcode?: string;
    country?: string;
  };
  openingHours: {
    mon: {
      open: string;
      close: string;
    }[];
    tue: {
      open: string;
      close: string;
    }[];
    wed: {
      open: string;
      close: string;
    }[];
    thu: {
      open: string;
      close: string;
    }[];
    fri: {
      open: string;
      close: string;
    }[];
    sat: {
      open: string;
      close: string;
    }[];
    sun: {
      open: string;
      close: string;
    }[];
  };
  closures: {
    id: string;
    start: string;
    end: string;
    reason?: string;
  }[];
  callerRole: (ShopRoleKey | "superadmin") | null;
  callerPermissions: ShopPermission[];
  countryCode: string;
  menuLanguages: MenuLanguage[];
  branding: {
    defaultHeroImageUrl: string | null;
    defaultHeroCardImageUrl: string | null;
    logoUrl: string | null;
    heroImageUrl: string | null;
    accentColor: string | null;
    showHero?: boolean;
    logoIncludesName?: boolean;
  } | null;
  pendingNameChange: {
    requestedName: string;
    requestedSlug: string;
    requestedBy: string;
    requestedAt: string;
  } | null;
  pendingAddressChange: {
    requestedAddress: {
      street: string;
      city: string;
      state?: string;
      postcode: string;
      country: string;
    };
    requestedBy: string;
    requestedAt: string;
  } | null;
  stripe: {
    connectAccountId: string | null;
    connectOnboardingStatus: ("not_started" | "pending" | "complete") | null;
  } | null;
  orderSettings: OrderSettings;
  scheduleHorizonDays: number;
  legalSummary?: ShopLegalSummaryDto;
  ownerName?: string | null;
  ownerEmail?: string | null;
  legalWarning?: ShopLegalWarningDto | null;
  createdAt: string;
  updatedAt: string;
};
export type UpdateShopResultDto = {
  id: string;
  slug: string;
  name: string;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
};
export type OrdersPauseDuration =
  "minutes_30" | "rest_of_day" | "until_switched_back";
export type RejectShopAddressChangeResultDto = {
  id: string;
  updatedAt: string;
};
export type RequestShopAddressChangeResultDto = {
  id: string;
  pendingAddressChange?: {
    requestedAddress: {
      street: string;
      city: string;
      state?: string;
      postcode: string;
      country: string;
    };
    requestedBy: string;
    requestedAt: string;
    requestedByLabel?: string;
    requestedByDeleted?: boolean;
  } | null;
};
export type ApproveShopAddressChangeResultDto = {
  id: string;
  address: {
    street?: string;
    city?: string;
    state?: string;
    postcode?: string;
    country?: string;
  };
  updatedAt: string;
};
export type AuditActorType = "owner" | "staff" | "superadmin" | "system";
export type AuditChange = {
  field: string;
  from: any;
  to: any;
};
export type AuditEntry = {
  id: string;
  shopId: string;
  timestamp: string;
  actorType: AuditActorType;
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  entityName: string;
  entityDeleted?: boolean;
  changes?: AuditChange[];
};
export type GetAuditEntriesResultDto = {
  entries: AuditEntry[];
  total: number;
  page: number;
  pageSize: number;
  actorLabels: {
    [key: string]: {
      label: string;
      deleted: boolean;
    };
  };
  actors: {
    key: string;
    label: string;
    deleted: boolean;
  }[];
};
export type BusyState = {
  active: boolean;
  extraMinutes: number;
};
export type CatalogCategoryScheduleDto = {
  daysOfWeek: number[];
  startTime: string;
  endTime: string;
};
export type CatalogLabelDto = {
  id: string;
  label: string;
};
export type CatalogAdditiveDto = {
  id: string;
  code: number;
  label: string;
};
export type CatalogOptionDto = {
  id: string;
  name: string;
  priceDelta: number;
  isAvailable: boolean;
  allergens: CatalogLabelDto[];
  additives: CatalogAdditiveDto[];
  category: string | null;
};
export type CatalogVariantGroupDto = {
  id: string;
  name: string;
  options: CatalogOptionDto[];
};
export type CatalogAddonGroupDto = {
  id: string;
  name: string;
  minSelectable: number;
  maxSelectable: number;
  options: CatalogOptionDto[];
};
export type CatalogComboDto = {
  groups: {
    id: string;
    name: string;
    productIds: string[];
  }[];
};
export type CatalogProductDto = {
  id: string;
  name: string;
  description: string;
  price: number;
  offerPrice?: number | null;
  offerLabel?: string | null;
  images: {
    id: string;
    url: string;
    alt?: string;
    sortOrder: number;
  }[];
  variants: CatalogVariantGroupDto[];
  addons: CatalogAddonGroupDto[];
  isAvailable: boolean;
  allergens: CatalogLabelDto[];
  additives: CatalogAdditiveDto[];
  dietaryTags: CatalogLabelDto[];
  spice: CatalogLabelDto | null;
  unavailableModes: FulfilmentMode[];
  ageRestricted: boolean;
  availableNow: boolean;
  combo: CatalogComboDto | null;
  createdAt: string;
  updatedAt: string;
};
export type CatalogCategoryDto = {
  id: string;
  name: string;
  sortOrder: number;
  icon?: string;
  availableNow: boolean;
  schedule: CatalogCategoryScheduleDto | null;
  products: CatalogProductDto[];
};
export type CatalogProductScheduleDto = {
  startDate: string;
  endDate: string | null;
  daysOfWeek: number[] | null;
  startTime: string | null;
  endTime: string | null;
};
export type CatalogOtherTimeDishDto = {
  id: string;
  name: string;
  price: number;
  schedule: CatalogProductScheduleDto;
};
export type GetCatalogResultDto = {
  language: MenuLanguage;
  languages: MenuLanguage[];
  categories: CatalogCategoryDto[];
  otherTimeDishes: CatalogOtherTimeDishDto[];
};
export type CategorySchedule = {
  daysOfWeek: number[];
  startTime: string;
  endTime: string;
};
export type CreateCategoryResultDto = {
  id: string;
  shopId: string;
  name: string;
  nameTranslations: TranslationMap;
  sortOrder: number;
  icon?: string;
  taxClassId: string | null;
  isAvailable: boolean;
  schedule: CategorySchedule | null;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
};
export type CategoryDto = {
  id: string;
  shopId: string;
  name: string;
  nameTranslations: TranslationMap;
  sortOrder: number;
  icon?: string;
  taxClassId: string | null;
  isAvailable: boolean;
  schedule: CategorySchedule | null;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
};
export type GetCategoriesByShopResultDto = CategoryDto[];
export type DeleteCategoryResultDto = {
  id: string;
  shopId: string;
  name: string;
  sortOrder: number;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
};
export type GetCategoryResultDto = {
  id: string;
  shopId: string;
  name: string;
  nameTranslations: TranslationMap;
  sortOrder: number;
  icon?: string;
  taxClassId: string | null;
  isAvailable: boolean;
  schedule: CategorySchedule | null;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
};
export type UpdateCategoryResultDto = {
  id: string;
  shopId: string;
  name: string;
  nameTranslations: TranslationMap;
  sortOrder: number;
  icon?: string;
  taxClassId: string | null;
  isAvailable: boolean;
  schedule: CategorySchedule | null;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
};
export type ApplyCategoryTaxClassResultDto = {
  taxClassId: string;
  updatedCount: number;
};
export type SetCategoryComboOrderResultDto = {
  categoryId: string;
  products: {
    id: string;
    name: string;
  }[];
};
export type SetCategoryDishOrderResultDto = {
  categoryId: string;
  products: {
    id: string;
    name: string;
  }[];
};
export type ComboDto = {
  id: string;
  name: string;
  description: string;
  nameTranslations: TranslationMap;
  descriptionTranslations: TranslationMap;
  images: ProductImage[];
  priceCents: number;
  categoryId: string | null;
  isAvailable: boolean;
  bmfDrinkShare: boolean;
  groups: {
    nameTranslations: TranslationMap;
    id: string;
    name: string;
    productIds: string[];
  }[];
  categoryOrder?: {
    [key: string]: number;
  };
  createdAt: string;
  updatedAt: string;
};
export type SubmitContentReportResultDto = {
  reportId: string;
  status: ContentReportStatus;
  receivedAt: string;
};
export type SubmitContentReportBody = {
  category: ContentReportCategory;
  reason: string;
  /** Absolute http(s) URL of the reported content. The submit route is public (no sign-in) and the platform console renders this value as a link an operator clicks, so the server accepts nothing else: any other scheme (javascript:, data:, blob:, file:) or a non-absolute URL (relative or protocol-relative) is refused with 400. Omit or send blank to report without a URL. */
  contentUrl?: string;
  reporterName?: string;
  reporterEmail?: string;
};
export type ShopCoverImageResultDto = {
  id: string;
  slug: string;
  name: string;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
  branding: ShopBranding | null;
};
export type EraseCustomerResultDto = {
  anonymisedOrderCount: number;
};
export type LegalForm =
  "sole_trader" | "ek" | "gbr" | "ohg" | "kg" | "gmbh" | "ug" | "other";
export type ImpressumFields = {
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
};
export type Category = {
  id: string;
  shopId: string;
  name: string;
  nameTranslations?: TranslationMap;
  sortOrder: number;
  icon?: string;
  taxClassId: string | null;
  isAvailable?: boolean;
  schedule?: CategorySchedule | null;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
};
export type ComboGroup = {
  id: string;
  name: string;
  nameTranslations?: TranslationMap;
  productIds: string[];
};
export type ProductCombo = {
  groups: ComboGroup[];
  bmfDrinkShare: boolean;
};
export type Product = {
  id: string;
  shopId: string;
  name: string;
  description: string;
  nameTranslations?: TranslationMap;
  descriptionTranslations?: TranslationMap;
  price: number;
  categoryIds: string[];
  categoryOrder?: {
    [key: string]: number;
  };
  images: ProductImage[];
  variantGroups?: ProductVariantGroup[];
  optionGroupRefs?: string[];
  addonGroups?: ProductAddonGroup[];
  allergenIds: string[] | null;
  additiveIds: string[] | null;
  dietaryTagIds: string[];
  spiceLevel: SpiceLevel | null;
  prepMinutes: number | null;
  unavailableModes?: FulfilmentMode[];
  ageRestricted?: boolean;
  taxClassId: string | null;
  schedule?: ProductSchedule | null;
  combo?: ProductCombo | null;
  isAvailable: boolean;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
};
export type OrderPayment = {
  method: PaymentMethod;
  status: PaymentStatus;
  stripePaymentIntentId: string | null;
};
export type OrderItemCombo = {
  line: number;
  productId: string;
  name: string;
};
export type OrderItem = {
  productId: string;
  productName: string;
  quantity: number;
  unitPriceCents: number;
  selectedVariantOptionId?: string;
  selectedVariantOptionName?: string;
  selectedAddonOptionIds?: string[];
  selectedAddonOptionNames?: string[];
  lineTotalCents: number;
  taxClassId?: string | null;
  taxRateBasisPoints?: number;
  taxCents?: number;
  discountCents?: number;
  combo?: OrderItemCombo;
  ageRestricted?: boolean;
};
export type OrderChargeKind = "delivery_fee";
export type OrderCharge = {
  kind: OrderChargeKind;
  grossCents: number;
  taxClassId: string | null;
  taxRateBasisPoints: number;
  taxCents: number;
};
export type TaxBreakdownEntry = {
  rateBasisPoints: number;
  grossCents: number;
  taxCents: number;
};
export type OrderDiscount = {
  kind: OrderDiscountKind;
  code: string;
  cents: number;
  byRate: TaxBreakdownEntry[];
};
export type OrderTable = {
  label: string;
};
export type OrderActor =
  | {
      type: "system";
    }
  | {
      type: "customer";
    }
  | {
      type: "owner" | "staff" | "superadmin";
      id: string;
    };
export type RefundLine = {
  lineIndex: number;
  quantity: number;
  grossCents: number;
  taxRateBasisPoints: number;
};
export type CorrectionKind = "cancellation" | "correction";
export type OrderRefund = {
  id: string;
  amountCents: number;
  reason: string;
  reasonCode?: StaffRejectReason;
  at: string;
  actor: OrderActor;
  stripeRefundId: string;
  reversesIndex?: number;
  lines?: RefundLine[];
  correctionNumber?: string;
  correctionKind?: CorrectionKind;
  correctionEmailedAt?: string;
};
export type PaymentReleaseFailure = {
  at: string;
  message: string;
  notifiedAt: string | null;
  attempts?: number;
};
export type CaptureConfigFailure = {
  at: string;
  attempts: number;
};
export type OrderHistoryEntry = {
  from: StoredOrderState | null;
  to: StoredOrderState;
  at: string;
  actor: OrderActor;
  reason?: string;
};
export type PickOrderExcludeIdShopIdOrderRefStB9122Fc5 = {
  id: string;
  shopId: string;
  orderRef: string;
  state: StoredOrderState;
  fulfilmentMode: FulfilmentMode;
  payment: OrderPayment;
  items: OrderItem[];
  subtotalCents: number;
  currency: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerAddress?: CustomerAddress;
  deliveryAddress?: DeliveryAddress;
  charges?: OrderCharge[];
  totalCents?: number;
  discount?: OrderDiscount;
  loyaltyOptIn?: true;
  loyaltyVoucher?: {
    code: string;
    issuedAt: string;
  };
  table?: OrderTable;
  scheduledFor?: string;
  queuedAt?: string;
  acceptanceMode?: "auto" | "manual";
  refunds?: OrderRefund[];
  releaseFailure?: PaymentReleaseFailure;
  captureConfigFailure?: CaptureConfigFailure;
  invoiceNumber?: string;
  invoiceEmailedAt?: string;
  captureStartedAt?: string;
  captureAttempts?: number;
  anonymisedAt?: string;
  acceptedAt?: string;
  readyAt?: string;
  prepMinutes?: number;
  usagePeriodKey?: string;
  taxBreakdown?: TaxBreakdownEntry[];
  language?: MenuLanguage;
  legalRevisions?: LegalRevisions;
  ageConfirmedAt?: string;
  autoRejectAt?: string;
  escalatedAt?: string;
  rejectionNote?: string;
  history: OrderHistoryEntry[];
  createdAt: string;
  updatedAt: string;
};
export type ExportCustomer = {
  name: string;
  email: string;
  phone: string;
  orderCount: number;
  firstOrderAt: string;
  lastOrderAt: string;
};
export type InvoiceSeller = {
  legalName: string;
  street: string;
  postcode: string;
  city: string;
  country: string;
  phone: string;
  email: string;
  vatId: string;
  taxNumber: string;
  registerCourt: string;
  registerNumber: string;
  managingDirector?: string;
  invoiceCourt?: string;
  invoiceRegisterNumber?: string;
  iban?: string;
  bic?: string;
};
export type InvoiceBuyer = {
  name: string;
  address: CustomerAddress | null;
};
export type InvoiceLine = {
  name: string;
  quantity: number;
  unitPriceCents: number;
  lineTotalCents: number;
  taxRateBasisPoints: number;
  taxCents: number;
  modifiers?: string[];
  productName?: string;
  comboLine?: number;
};
export type InvoiceDoc = {
  id: string;
  shopId: string;
  kind: "invoice";
  documentType: InvoiceDocumentType;
  number: string;
  templateVersion: "receipt-2026-10" | "invoice-2026-11";
  issuedAt: string;
  supplyDate: string;
  timezone: string;
  seller: InvoiceSeller;
  buyer: InvoiceBuyer;
  lines: InvoiceLine[];
  taxBreakdown: TaxBreakdownEntry[];
  totalCents: number;
  currency: string;
  payment: {
    method: "card";
    stripePaymentIntentId: string;
  };
  orderRef: string;
  fulfilmentMode: FulfilmentMode;
  language: MenuLanguage;
  corrects: {
    number: string;
    issuedAt: string;
  } | null;
  reverses?: {
    number: string;
    issuedAt: string;
    documentType: InvoiceDocumentType;
  };
  refundId: string | null;
};
export type ShopDataExportDto = {
  formatVersion: 1;
  exportedAt: string;
  shop: {
    id: string;
    slug: string;
    name: string;
    countryCode: string;
    currency: string;
    timezone: string;
    address: {
      street?: string;
      city?: string;
      state?: string;
      postcode?: string;
      country?: string;
    };
    openingHours: {
      mon: {
        open: string;
        close: string;
      }[];
      tue: {
        open: string;
        close: string;
      }[];
      wed: {
        open: string;
        close: string;
      }[];
      thu: {
        open: string;
        close: string;
      }[];
      fri: {
        open: string;
        close: string;
      }[];
      sat: {
        open: string;
        close: string;
      }[];
      sun: {
        open: string;
        close: string;
      }[];
    };
    menuLanguages: MenuLanguage[];
    impressum: ImpressumFields | null;
    terms: string | null;
    withdrawal: string | null;
    privacyAddition: string | null;
  };
  categories: Category[];
  products: Product[];
  orders: PickOrderExcludeIdShopIdOrderRefStB9122Fc5[];
  customers: ExportCustomer[];
  invoices: InvoiceDoc[];
};
export type DiscountCodeKind = "percent" | "amount";
export type DiscountCodeDto = {
  uses: number;
  id: string;
  code: string;
  kind: DiscountCodeKind;
  percent: number | null;
  amountCents: number | null;
  minSubtotalCents: number;
  validFrom: string | null;
  validUntil: string | null;
  totalLimit: number | null;
  perEmailLimit: number | null;
  active: boolean;
  createdAt: string;
};
export type LoyaltyRule = {
  enabled: boolean;
  everyOrders: number;
  rewardCents: number;
  validDays: number;
  since: string | null;
};
export type PromotionsDto = {
  codes: DiscountCodeDto[];
  loyalty: LoyaltyRule;
};
export type LegalTextDto = {
  text: string;
  revision: number;
  updatedAt: string;
};
export type ImpressumFieldKey =
  | "legalName"
  | "legalForm"
  | "representatives"
  | "street"
  | "postcode"
  | "city"
  | "country"
  | "phone"
  | "email"
  | "registerCourt"
  | "registerNumber"
  | "vatId"
  | "supervisoryAuthority";
export type DpaAcceptance = {
  version: string;
  acceptedAt: string;
  acceptedByUserId: string;
  shopNameAtAcceptance: string;
};
export type PrivacyNoticeAcceptance = {
  version: string;
  acceptedAt: string;
  acceptedByUserId: string;
  shopNameAtAcceptance: string;
};
export type PlatformTermsAcceptance = {
  version: string;
  acceptedAt: string;
  acceptedByUserId: string;
  shopNameAtAcceptance: string;
};
export type InvoiceLegalExtras = {
  managingDirector: string;
  court: string;
  registerNumber: string;
  iban: string;
  bic: string;
};
export type ShopLegalSettingsDto = {
  impressum: ImpressumFields | null;
  terms: LegalTextDto | null;
  withdrawal: LegalTextDto | null;
  privacyAddition: LegalTextDto | null;
  missingImpressumFields: ImpressumFieldKey[];
  completeness: {
    dpa: boolean;
    impressum: boolean;
    terms: boolean;
    withdrawal: boolean;
    privacyNotice: boolean;
    platformTermsAccepted: boolean;
  };
  dpa: {
    currentVersion: string;
    currentIsDraft: boolean;
    accepted: DpaAcceptance | null;
    needsAcceptance: boolean;
    appliesFrom: string | null;
    blocking: boolean;
  };
  privacyNotice: {
    currentVersion: string;
    currentIsDraft: boolean;
    accepted: PrivacyNoticeAcceptance | null;
    needsAcceptance: boolean;
    appliesFrom: string | null;
    blocking: boolean;
  };
  platformTerms: {
    currentVersion: string | null;
    currentVersionLabel: string | null;
    accepted: PlatformTermsAcceptance | null;
    needsAcceptance: boolean;
    appliesFrom: string | null;
    blocking: boolean;
  };
  platformIdentityComplete: boolean;
  callerIsOwner: boolean;
  taxNumber: string;
  invoiceLegalExtras: InvoiceLegalExtras | null;
};
export type GoLiveCriterion = {
  key: string;
  met: boolean;
  description: string;
  blocking: boolean;
  needsAcceptance: boolean;
  appliesFrom: string | null;
};
export type GetGoLiveStatusResultDto = {
  allMet: boolean;
  criteria: GoLiveCriterion[];
  hasAnyProducts: boolean;
};
export type InvoiceArchiveFileDto = {
  fileName: string;
  contentType: "application/zip";
  contentBase64: string;
};
export type UpdateShopLegalBody = {
  impressum?: any;
  terms?: string;
  withdrawal?: string;
  privacyAddition?: string;
  taxNumber?: string;
  invoiceLegalExtras?: any;
};
export type ShopPrivacyNoticePreviewDto = {
  templateVersion: string;
  isDraft: boolean;
  available: boolean;
  sections: {
    de: LegalSection[];
    en: LegalSection[];
  };
};
export type SetShopLogoResultDto = {
  id: string;
  slug: string;
  name: string;
  isDeleted: boolean;
  createdAt: string;
  updatedAt: string;
  branding: ShopBranding | null;
};
export type LoyaltyVoucherDto = {
  code: string;
  amountCents: number;
  issuedAt: string;
  expiresOn: string;
  used: boolean;
  orderRef: string | null;
};
export type GetLoyaltyVouchersResultDto = {
  vouchers: LoyaltyVoucherDto[];
  total: number;
  page: number;
  pageSize: number;
};
export type RejectShopNameChangeResultDto = {
  id: string;
  updatedAt: string;
};
export type RequestShopNameChangeResultDto = {
  id: string;
  pendingNameChange: {
    requestedName: string;
    requestedSlug: string;
    requestedBy: string;
    requestedAt: string;
  };
};
export type ApproveShopNameChangeResultDto = {
  id: string;
  name: string;
  slug: string;
  updatedAt: string;
};
export type ShopOptionGroupOption = {
  id: string;
  name: string;
  nameTranslations?: TranslationMap;
  priceDelta: number;
  isAvailable: boolean;
  allergenIds?: string[];
  additiveIds?: string[];
  category?: string;
};
export type ShopOptionGroupDto = {
  id: string;
  shopId: string;
  kind: "variant" | "addon";
  name: string;
  nameTranslations: TranslationMap;
  minSelectable: number;
  maxSelectable: number;
  options: ShopOptionGroupOption[];
  createdAt: string;
  updatedAt: string;
};
export type ShopOptionGroupOptionInputDto = {
  id?: string;
  name: string;
  nameTranslations?: TranslationMap;
  priceDelta: number;
  isAvailable?: boolean;
  allergenIds?: string[];
  additiveIds?: string[];
  category?: string | null;
};
export type GetOptionGroupsResultDto = ShopOptionGroupDto[];
export type DeleteOptionGroupResultDto = {
  id: string;
  shopId: string;
  name: string;
  isDeleted: boolean;
  updatedAt: string;
};
export type OrderLimitWithPaymentDto = {
  periodKey: string;
  acceptedOrderCount: number;
  limit: number | null;
  warningLevel: WarningLevel;
  limitReached: boolean;
  payment: {
    inGrace: boolean;
    graceEndsAt: string | null;
    droppedForNonPayment: boolean;
  };
};
export type OrderItemDto = {
  productId: string;
  productName: string;
  quantity: number;
  unitPriceCents: number;
  selectedVariantOptionId?: string | null;
  selectedVariantOptionName?: string | null;
  selectedAddonOptionIds?: string[] | null;
  selectedAddonOptionNames?: string[] | null;
  lineTotalCents: number;
  discountCents: number;
  combo: {
    line: number;
    productId: string;
    name: string;
  } | null;
  ageRestricted: boolean;
};
export type OrderDto = {
  id: string;
  orderRef: string;
  state: StoredOrderState;
  displayState: OrderState;
  fulfilmentMode: FulfilmentMode;
  table: {
    label: string;
  } | null;
  scheduledFor: string | null;
  paymentStatus: DisplayPaymentStatus;
  readyAt: string | null;
  items: OrderItemDto[];
  subtotalCents: number;
  totalCents: number;
  deliveryFeeCents: number | null;
  deliveryAddress: DeliveryAddress | null;
  discount: {
    kind: OrderDiscountKind;
    code: string;
    cents: number;
  } | null;
  loyaltyVoucherSent: boolean;
  currency: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerNotes?: string;
  history: OrderHistoryEntry[];
  createdAt: string;
  autoRejectAt: string | null;
  acceptedAt: string | null;
  prepMinutes: number | null;
  taxBreakdown: TaxBreakdownEntry[];
  rejectionNote: string | null;
  customerAddress: CustomerAddress | null;
  refundedCents: number;
  refunds: {
    amountCents: number;
    reason: string;
    reasonCode: StaffRejectReason | null;
    at: string;
    lines: {
      lineIndex: number;
      quantity: number;
    }[];
    reversal: boolean;
    reversed: boolean;
  }[];
  releaseFailure: {
    at: string;
    message: string;
  } | null;
  documents: OrderDocumentDto[];
  autoAccepted: boolean;
};
export type UpcomingOrderDto = {
  outsideHours: boolean;
  id: string;
  orderRef: string;
  state: StoredOrderState;
  displayState: OrderState;
  fulfilmentMode: FulfilmentMode;
  table: {
    label: string;
  } | null;
  scheduledFor: string | null;
  paymentStatus: DisplayPaymentStatus;
  readyAt: string | null;
  items: OrderItemDto[];
  subtotalCents: number;
  totalCents: number;
  deliveryFeeCents: number | null;
  deliveryAddress: DeliveryAddress | null;
  discount: {
    kind: OrderDiscountKind;
    code: string;
    cents: number;
  } | null;
  loyaltyVoucherSent: boolean;
  currency: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerNotes?: string;
  history: OrderHistoryEntry[];
  createdAt: string;
  autoRejectAt: string | null;
  acceptedAt: string | null;
  prepMinutes: number | null;
  taxBreakdown: TaxBreakdownEntry[];
  rejectionNote: string | null;
  customerAddress: CustomerAddress | null;
  refundedCents: number;
  refunds: {
    amountCents: number;
    reason: string;
    reasonCode: StaffRejectReason | null;
    at: string;
    lines: {
      lineIndex: number;
      quantity: number;
    }[];
    reversal: boolean;
    reversed: boolean;
  }[];
  releaseFailure: {
    at: string;
    message: string;
  } | null;
  documents: OrderDocumentDto[];
  autoAccepted: boolean;
};
export type SlotCapacityDto = {
  perSlot: number;
  taken: {
    [key: string]: number;
  };
};
export type OrdersPauseFields = {
  ordersPaused: boolean;
  ordersPausedUntil: string | null;
  ordersAutoPaused: OrdersAutoPaused | null;
};
export type OrderQueueDto = {
  serverTime: string;
  timezone: string;
  defaultPrepMinutes: {
    collection: number;
    delivery: number;
    dine_in: number;
  };
  busy: BusyState;
  orders: OrderDto[];
  upcoming: UpcomingOrderDto[];
  capacity: SlotCapacityDto | null;
  ordersPause: OrdersPauseFields;
};
export type GetOrdersByShopResultDto = {
  orders: OrderDto[];
  total: number;
  stateCounts: {
    [key: string]: number;
  };
  page: number;
  pageSize: number;
};
export type AcceptOrderBody = {
  prepMinutes?: number;
};
export type CancelOrderBody = {
  reason: StaffRejectReason;
};
export type InvoiceFileDto = {
  fileName: string;
  contentType: "application/pdf";
  contentBase64: string;
};
export type RefundItemRequest = {
  lineIndex: number;
  quantity: number;
};
export type RefundOrderBody = {
  items?: RefundItemRequest[];
  amountCents?: number;
  reason: string;
};
export type RejectOrderBody = {
  reason: StaffRejectReason;
  note?: string;
};
export type OrderSearchRowDto = {
  id: string;
  orderRef: string;
  createdAt: string;
  state: StoredOrderState;
  displayState: OrderState;
};
export type SearchOrdersByShopResultDto = {
  query: string;
  total: number;
  page: number;
  pageSize: number;
  orders: OrderSearchRowDto[];
};
export type AddProductImageResultDto = {
  id: string;
  url: string;
  alt?: string;
  sortOrder?: number;
  createdAt: string;
};
export type GenerateImageUploadUrlResultDto = {
  imageId: string;
  uploadUrl: string;
  blobUrl: string;
  expiresAt: string;
};
export type PushPublicKeyDto = {
  publicKey: string | null;
};
export type SubscribePushResultDto = {
  id: string;
};
export type UnsubscribePushResultDto = {
  ok: true;
};
export type RealtimeConnectionDto = {
  url: string | null;
  accessToken: string | null;
};
export type RateTotals = {
  rateBasisPoints: number;
  grossCents: number;
  taxCents: number;
  netCents: number;
};
export type ReportTotals = {
  orderCount: number;
  grossCents: number;
  discountCents: number;
  deliveryFeeCents: number;
  refundCents: number;
  takingsCents: number;
  byRate: RateTotals[];
};
export type ReportDay = {
  orderCount: number;
  grossCents: number;
  discountCents: number;
  deliveryFeeCents: number;
  refundCents: number;
  takingsCents: number;
  byRate: RateTotals[];
  date: string;
};
export type ReportModeTotals = {
  mode: FulfilmentMode;
  orderCount: number;
  grossCents: number;
};
export type ReportDish = {
  productId: string;
  name: string;
  quantity: number;
  grossCents: number;
};
export type SalesReport = {
  shopId: string;
  from: string;
  to: string;
  timezone: string;
  currency: string;
  totals: ReportTotals;
  days: ReportDay[];
  byHour: number[];
  byMode: ReportModeTotals[];
  topDishes: ReportDish[];
};
export type StaffRole = "manager" | "staff";
export type StaffAccountDto = {
  id: string;
  username: string;
  displayName: string | null;
  role: StaffRole;
  language: MenuLanguage | null;
  isActive: boolean;
  isLocked: boolean;
  lastLoginAt: string | null;
  createdAt: string;
};
export type ListStaffResultDto = {
  staff: StaffAccountDto[];
  limit: number | null;
  activeCount: number;
  rolePermissions: {
    manager: ShopPermission[];
    staff: ShopPermission[];
  };
};
export type DeleteStaffResultDto = {
  id: string;
  deleted: true;
};
export type DisconnectStripeAccountResultDto = {
  shopId: string;
};
export type CreateStripeAccountSessionResultDto = {
  clientSecret: string;
};
export type CancelShopSubscriptionResultDto = {
  id: string;
  shopId: string;
  planId: string;
  status: string;
  cancelAtPeriodEnd: boolean;
  currentPeriodEnd: string | null;
};
export type SubscriptionStatus =
  "free" | "active" | "past_due" | "canceled" | "expired";
export type PlanSource = "default" | "billing" | "superadmin_override";
export type LimitOverride = {
  limits: PlanLimit[];
  reason: string;
  expiresAt: string | null;
  setBy: string;
  setAt: string;
  setByLabel?: string | null;
};
export type ScheduledPlanChange = {
  planId: string;
  billingInterval: "monthly" | "yearly";
  effectiveAt: string;
};
export type ShopSubscription = {
  id: string;
  shopId: string;
  planId: string;
  status: SubscriptionStatus;
  billingInterval: ("monthly" | "yearly") | null;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  billingCustomerId: string | null;
  billingSubscriptionId: string | null;
  cancelAtPeriodEnd: boolean;
  planSource: PlanSource;
  overriddenBy: string | null;
  overriddenByLabel?: string | null;
  overrideReason: string | null;
  overrideExpiresAt: string | null;
  limitOverride?: LimitOverride | null;
  planBeforeOverride?: string | null;
  scheduledChange?: ScheduledPlanChange | null;
  paymentFailedAt?: string | null;
  graceWarningsSent?: number;
  createdAt: string;
  updatedAt: string;
};
export type Entitlements = {
  planId: string;
  limits: {
    [key: string]: number;
  };
  limitOverrideActive: boolean;
  planOverrideExpired: boolean;
  graceEndsAt: string | null;
  droppedForNonPayment: boolean;
};
export type GetShopSubscriptionResultDto = {
  subscription: ShopSubscription;
  plan: Plan | null;
  entitlements: Entitlements;
};
export type SubscriptionChangeResultDto =
  | {
      kind: "checkout";
      url: string;
    }
  | {
      kind: "applied";
      planId: string;
    }
  | {
      kind: "scheduled";
      planId: string;
      effectiveAt: string;
    };
export type LimitOverrideResultDto = {
  subscription: ShopSubscription;
};
export type SetLimitOverrideRequestDto = {
  limits: {
    key: string;
    value: number;
  }[];
  reason: string;
  expiresAt?: string | null;
};
export type OverrideShopSubscriptionResultDto = {
  subscription: ShopSubscription;
};
export type OverrideDuration = "1_month" | "3_months" | "unlimited";
export type OverrideShopSubscriptionRequestDto = {
  planId: string;
  overrideReason: string;
  duration: OverrideDuration;
};
export type ResumeShopSubscriptionResultDto = {
  id: string;
  shopId: string;
  planId: string;
  status: string;
  cancelAtPeriodEnd: boolean;
  currentPeriodEnd: string | null;
};
export type ShopUsageDto = {
  shopId: string;
  periodKey: string;
  acceptedOrderCount: number;
  lastReconciled: string | null;
  updatedAt: string;
};
export type RejectionFlag = "high_rate" | "spike_near_limit";
export type RejectionStats = {
  windowDays: number;
  accepted: number;
  rejectedByRestaurant: number;
  rate: number | null;
  recentRejections: number;
  flags: RejectionFlag[];
};
export type GetShopUsageResultDto = {
  usage: ShopUsageDto;
  ordersPerMonthLimit: number | null;
  orderLimit: OrderLimitStatus;
  rejections: RejectionStats;
};
export type ReconcileShopUsageResultDto = {
  usage: ShopUsageDto;
  reconciledCount: number;
};
export type GetMyShopsResultDto = {
  shops: ShopSummaryDto[];
  total: number;
};
export type PublicShopBrandingDto = {
  defaultHeroImageUrl: string | null;
  defaultHeroCardImageUrl: string | null;
  logoUrl: string | null;
  heroImageUrl: string | null;
  accentColor: string | null;
  showHero: boolean;
  logoIncludesName: boolean;
};
export type PublicShopSummaryDto = {
  id: string;
  slug: string;
  name: string;
  address: {
    city: string | null;
    postcode: string | null;
  };
  branding: PublicShopBrandingDto | null;
  openingHours: {
    mon?: {
      open: string;
      close: string;
    }[];
    tue?: {
      open: string;
      close: string;
    }[];
    wed?: {
      open: string;
      close: string;
    }[];
    thu?: {
      open: string;
      close: string;
    }[];
    fri?: {
      open: string;
      close: string;
    }[];
    sat?: {
      open: string;
      close: string;
    }[];
    sun?: {
      open: string;
      close: string;
    }[];
  };
  closures: {
    id: string;
    start: string;
    end: string;
    reason?: string;
  }[];
  timezone: string;
  ordersPaused: boolean;
};
export type GetPublicShopsResultDto = {
  shops: PublicShopSummaryDto[];
};
export type GetShopBySlugResultDto = {
  id: string;
  slug: string;
  name: string;
  isDeleted: boolean;
  isPaused: boolean;
  pausedMessage?: string;
  ordersPaused: boolean;
  ordersPausedUntil: string | null;
  ordersPausedMessage?: string;
  isOffline: boolean;
  orderAcceptanceMode: string;
  currency: string;
  timezone: string;
  minOrderAmountCents: number;
  address: {
    street?: string;
    city?: string;
    state?: string;
    postcode?: string;
    country?: string;
  };
  phone: string | null;
  openingHours: {
    mon: {
      open: string;
      close: string;
    }[];
    tue: {
      open: string;
      close: string;
    }[];
    wed: {
      open: string;
      close: string;
    }[];
    thu: {
      open: string;
      close: string;
    }[];
    fri: {
      open: string;
      close: string;
    }[];
    sat: {
      open: string;
      close: string;
    }[];
    sun: {
      open: string;
      close: string;
    }[];
  };
  closures: {
    id: string;
    start: string;
    end: string;
    reason?: string;
  }[];
  branding: {
    defaultHeroImageUrl: string | null;
    defaultHeroCardImageUrl: string | null;
    logoUrl: string | null;
    heroImageUrl: string | null;
    accentColor: string | null;
    showHero?: boolean;
    logoIncludesName?: boolean;
  } | null;
  countryCode: string;
  fulfilment: {
    modes: FulfilmentMode[];
    prepMinutes: {
      collection: number;
      delivery: number;
      dine_in: number;
    };
    delivery: {
      zones: DeliveryZone[];
      hours: WeeklyHours | null;
    } | null;
  };
  orderLimitReached: boolean;
  createdAt: string;
  updatedAt: string;
};
export type ImpressumLine = {
  label: string;
  value: string;
};
export type PrivacyNotice = {
  templateVersion: string;
  isDraft: boolean;
  sections: LegalSection[];
};
export type PublicLegalPackDto = {
  slug: string;
  shopName: string;
  language: MenuLanguage;
  impressum: {
    lines: ImpressumLine[];
  } | null;
  terms: LegalTextDto | null;
  withdrawal: LegalTextDto | null;
  privacyNotice: PrivacyNotice | null;
  seller: {
    legalName: string;
    phone: string | null;
  };
  platform: {
    name: string;
    salesSiteUrl: string | null;
  };
};
export type StaffLoginResultDto = {
  token: string;
  expiresAt: string;
  shopId: string;
  shopSlug: string;
  staffId: string;
  username: string;
  role: StaffRole;
  language: MenuLanguage | null;
  shopLanguage: MenuLanguage;
};
export type StaffLoginRequestDto = {
  shopSlug: string;
  username: string;
  password: string;
};
export type GetStaffMeResultDto = {
  shopId: string;
  shopLanguage: MenuLanguage;
  id: string;
  username: string;
  displayName: string | null;
  role: StaffRole;
  language: MenuLanguage | null;
  isActive: boolean;
  isLocked: boolean;
  lastLoginAt: string | null;
  createdAt: string;
};
export type UpdateMyStaffLanguageResultDto = {
  id: string;
  username: string;
  displayName: string | null;
  role: StaffRole;
  language: MenuLanguage | null;
  isActive: boolean;
  isLocked: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  shopId: string;
};
export type UpdateMyStaffLanguageRequestDto = {
  language: MenuLanguage;
};
export type RejectionWatchRowDto = {
  shopId: string;
  name: string;
  slug: string;
  orderLimit: OrderLimitStatus;
  rejections: RejectionStats;
};
export type RejectionWatchDto = {
  shops: RejectionWatchRowDto[];
};
export type GetMeResultDto = {
  id: string;
  email?: string;
  name?: string;
  platformAccess?: "read" | "write";
  language?: MenuLanguage;
  restaurantLanguage?: MenuLanguage;
  createdAt: string;
  updatedAt: string;
};
export type UpdateMyLanguageRequestDto = {
  language: MenuLanguage;
};
export type HandleCheckoutSessionCompletedInput = {
  shopId: string;
  planId: string;
  billingInterval: "monthly" | "yearly";
  billingSubscriptionId: string;
  billingCustomerId: string;
};
export const {
  useCancelCustomerOrderMutation,
  useViewCustomerDocumentMutation,
  useViewCustomerOrderMutation,
  useGetDpaDocumentQuery,
  useLazyGetDpaDocumentQuery,
  useGetPlatformLegalQuery,
  useLazyGetPlatformLegalQuery,
  useGetPlatformTermsDocumentQuery,
  useLazyGetPlatformTermsDocumentQuery,
  useCreateOrderMutation,
  useGetOrderByPaymentIntentQuery,
  useLazyGetOrderByPaymentIntentQuery,
  useQuoteBasketMutation,
  useGetOwnerOverviewQuery,
  useLazyGetOwnerOverviewQuery,
  useCreatePlanMutation,
  useGetPlansQuery,
  useLazyGetPlansQuery,
  useGetPlanQuery,
  useLazyGetPlanQuery,
  useUpdatePlanMutation,
  useGetPlanPricingQuery,
  useLazyGetPlanPricingQuery,
  useSetPlanPricingMutation,
  useGetSystemConfigQuery,
  useLazyGetSystemConfigQuery,
  useUpdateSystemConfigMutation,
  usePreviewAuditLogRetentionQuery,
  useLazyPreviewAuditLogRetentionQuery,
  useListContentReportsQuery,
  useLazyListContentReportsQuery,
  useDecideContentReportMutation,
  useExecuteListCoverImageLibraryForPlatformQuery,
  useLazyExecuteListCoverImageLibraryForPlatformQuery,
  useExecuteRegisterCoverLibraryImageMutation,
  useExecuteDeleteCoverLibraryImageMutation,
  useExecuteRenameCoverLibraryImageMutation,
  useExecuteSetDefaultCoverLibraryImageMutation,
  useExecuteGenerateCoverLibraryUploadUrlMutation,
  useGetDashboardAttentionQuery,
  useLazyGetDashboardAttentionQuery,
  useGetPlatformLegalIdentityQuery,
  useLazyGetPlatformLegalIdentityQuery,
  useUpdatePlatformLegalIdentityMutation,
  useListOwnersQuery,
  useLazyListOwnersQuery,
  useUpdateReferenceListsMutation,
  useGetRolePermissionsQuery,
  useLazyGetRolePermissionsQuery,
  useUpdateRolePermissionsMutation,
  useGetPlatformSupportEmailQuery,
  useLazyGetPlatformSupportEmailQuery,
  useGetPlatformTermsAdminQuery,
  useLazyGetPlatformTermsAdminQuery,
  useSavePlatformTermsDraftMutation,
  usePublishPlatformTermsMutation,
  useUpdateUserLimitsMutation,
  useCreateProductMutation,
  useGetProductsByShopQuery,
  useLazyGetProductsByShopQuery,
  useDeleteProductMutation,
  useGetProductByIdQuery,
  useLazyGetProductByIdQuery,
  useUpdateProductMutation,
  useUpdateProductAvailabilityMutation,
  useGetReferenceListsQuery,
  useLazyGetReferenceListsQuery,
  useCreateShopMutation,
  useGetShopsQuery,
  useLazyGetShopsQuery,
  useDeleteShopMutation,
  useGetShopByIdQuery,
  useLazyGetShopByIdQuery,
  useUpdateShopMutation,
  useRejectShopAddressChangeMutation,
  useRequestShopAddressChangeMutation,
  useApproveShopAddressChangeMutation,
  useGetAuditEntriesQuery,
  useLazyGetAuditEntriesQuery,
  useSetBusyModeMutation,
  useGetCatalogQuery,
  useLazyGetCatalogQuery,
  useCreateCategoryMutation,
  useGetCategoriesByShopQuery,
  useLazyGetCategoriesByShopQuery,
  useDeleteCategoryMutation,
  useGetCategoryByIdQuery,
  useLazyGetCategoryByIdQuery,
  useUpdateCategoryMutation,
  useApplyCategoryTaxClassMutation,
  useSetCategoryComboOrderMutation,
  useSetCategoryDishOrderMutation,
  useCreateComboMutation,
  useGetCombosQuery,
  useLazyGetCombosQuery,
  useUpdateComboMutation,
  useSubmitContentReportMutation,
  useRemoveShopCoverImageMutation,
  useSetShopCoverImageMutation,
  useExecuteListCoverImageLibraryForShopQuery,
  useLazyExecuteListCoverImageLibraryForShopQuery,
  useExecuteUseLibraryCoverImageForShopMutation,
  useGenerateShopCoverImageUploadUrlMutation,
  useEraseCustomerMutation,
  useExportShopDataQuery,
  useLazyExportShopDataQuery,
  useCreateDiscountCodeMutation,
  useDeleteDiscountCodeMutation,
  useSetDiscountCodeActiveMutation,
  useAcceptDpaMutation,
  useGetGoLiveStatusQuery,
  useLazyGetGoLiveStatusQuery,
  useExportInvoiceArchiveQuery,
  useLazyExportInvoiceArchiveQuery,
  useGetShopLegalQuery,
  useLazyGetShopLegalQuery,
  useUpdateShopLegalMutation,
  useGetShopPrivacyNoticePreviewQuery,
  useLazyGetShopPrivacyNoticePreviewQuery,
  useRemoveShopLogoMutation,
  useSetShopLogoMutation,
  useGenerateShopLogoUploadUrlMutation,
  useUpdateLoyaltyMutation,
  useGetLoyaltyVouchersQuery,
  useLazyGetLoyaltyVouchersQuery,
  useSetMissedOrdersPauseLimitMutation,
  useRejectShopNameChangeMutation,
  useRequestShopNameChangeMutation,
  useApproveShopNameChangeMutation,
  useCreateOptionGroupMutation,
  useGetOptionGroupsQuery,
  useLazyGetOptionGroupsQuery,
  useDeleteOptionGroupMutation,
  useGetOptionGroupQuery,
  useLazyGetOptionGroupQuery,
  useUpdateOptionGroupMutation,
  useSetOptionAvailabilityMutation,
  useGetOrderLimitQuery,
  useLazyGetOrderLimitQuery,
  useGetOrderQueueQuery,
  useLazyGetOrderQueueQuery,
  useUpdateOrderSettingsMutation,
  useGetOrdersByShopQuery,
  useLazyGetOrdersByShopQuery,
  useAcceptOrderMutation,
  useCancelOrderMutation,
  useCompleteOrderMutation,
  useDispatchOrderMutation,
  useGetOrderDocumentQuery,
  useLazyGetOrderDocumentQuery,
  useMarkOrderReadyMutation,
  useRefundOrderMutation,
  useRejectOrderMutation,
  useSearchOrdersByShopQuery,
  useLazySearchOrdersByShopQuery,
  useAcceptPlatformTermsMutation,
  useAcceptPrivacyNoticeMutation,
  useAddProductImageMutation,
  useGenerateUploadUrlMutation,
  useGetPromotionsQuery,
  useLazyGetPromotionsQuery,
  useGetPushPublicKeyQuery,
  useLazyGetPushPublicKeyQuery,
  useSubscribePushMutation,
  useUnsubscribePushMutation,
  useNegotiateRealtimeQuery,
  useLazyNegotiateRealtimeQuery,
  useGetSalesReportQuery,
  useLazyGetSalesReportQuery,
  useRestoreShopMutation,
  useCreateStaffMutation,
  useListStaffQuery,
  useLazyListStaffQuery,
  useDeleteStaffMutation,
  useUpdateStaffMutation,
  useResetStaffPasswordMutation,
  useDisconnectStripeAccountMutation,
  useCreateStripeAccountSessionMutation,
  useCancelShopSubscriptionMutation,
  useGetShopSubscriptionQuery,
  useLazyGetShopSubscriptionQuery,
  useCreateSubscriptionCheckoutMutation,
  useConfirmSubscriptionCheckoutMutation,
  useClearLimitOverrideMutation,
  useSetLimitOverrideMutation,
  useOverrideShopSubscriptionMutation,
  useRemoveShopSubscriptionOverrideMutation,
  useCreateBillingPortalSessionMutation,
  useResumeShopSubscriptionMutation,
  useRetrySubscriptionPaymentMutation,
  useCancelScheduledChangeMutation,
  useSetShopOfflineBySuperadminMutation,
  useGetShopUsageQuery,
  useLazyGetShopUsageQuery,
  useReconcileShopUsageMutation,
  useGetMyShopsQuery,
  useLazyGetMyShopsQuery,
  useListPublicShopsQuery,
  useLazyListPublicShopsQuery,
  useCheckSlugAvailabilityQuery,
  useLazyCheckSlugAvailabilityQuery,
  useGetShopBySlugQuery,
  useLazyGetShopBySlugQuery,
  useGetPublicLegalPackQuery,
  useLazyGetPublicLegalPackQuery,
  useStaffLoginMutation,
  useGetStaffMeQuery,
  useLazyGetStaffMeQuery,
  useUpdateMyStaffLanguageMutation,
  useGetRejectionWatchQuery,
  useLazyGetRejectionWatchQuery,
  useGetMeQuery,
  useLazyGetMeQuery,
  useUpdateMyLanguageMutation,
  useStripeWebhookMutation,
  useStripeConnectWebhookMutation,
} = injectedRtkApi;

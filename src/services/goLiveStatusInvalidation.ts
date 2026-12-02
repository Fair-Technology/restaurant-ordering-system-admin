import { api } from './api';

/** `getGoLiveStatus` provides bare "Shops" (id-less), but these generated mutations only
 * invalidate their own resource tag, so the go-live checklist and the sidebar badge stay
 * stale after adding/editing/removing a dish, its photo, or a category, until something
 * else (a reload, or the sidebar's 30s poll) catches up. Kept outside the generated api.ts. */
api.enhanceEndpoints({
  endpoints: {
    createProduct: { invalidatesTags: ['Products', 'Shops'] },
    updateProduct: { invalidatesTags: ['Products', 'Shops'] },
    deleteProduct: { invalidatesTags: ['Products', 'Shops'] },
    updateProductAvailability: { invalidatesTags: ['Products', 'Shops'] },
    addProductImage: { invalidatesTags: ['Product Images', 'Shops'] },
    createCategory: {
      invalidatesTags: ['Categories', 'Shops'],
      // Show the new category as soon as the POST resolves instead of waiting for the
      // tag-invalidation refetch. Nothing is inserted optimistically, so a failure leaves the cache untouched.
      onQueryStarted: async (queryArg, { dispatch, queryFulfilled }) => {
        try {
          const { data: created } = await queryFulfilled;
          dispatch(
            api.util.updateQueryData('getCategoriesByShop', { shopId: queryArg.shopId }, (draft) => {
              if (!draft.some((c) => c.id === created.id)) draft.push(created);
            }),
          );
        } catch {
          // The modal shows the error
        }
      },
    },
    createStaff: {
      invalidatesTags: ['Staff'],
      // Show the new login as soon as the POST resolves instead of waiting for the refetch.
      onQueryStarted: async (queryArg, { dispatch, queryFulfilled }) => {
        try {
          const { data: created } = await queryFulfilled;
          dispatch(
            api.util.updateQueryData('listStaff', { shopId: queryArg.shopId }, (draft) => {
              if (!draft.staff.some((s) => s.id === created.id)) {
                draft.staff.push(created);
                if (created.isActive) draft.activeCount += 1;
              }
            }),
          );
        } catch {
          // The drawer shows the error
        }
      },
    },
    deleteStaff: {
      invalidatesTags: ['Staff'],
      // Drop the removed login as soon as the DELETE resolves instead of waiting for the refetch.
      // Nothing is removed optimistically, so a failure leaves the cache untouched.
      onQueryStarted: async (queryArg, { dispatch, queryFulfilled }) => {
        try {
          await queryFulfilled;
          dispatch(
            api.util.updateQueryData('listStaff', { shopId: queryArg.shopId }, (draft) => {
              const index = draft.staff.findIndex((s) => s.id === queryArg.staffId);
              if (index === -1) return;
              if (draft.staff[index].isActive) draft.activeCount = Math.max(0, draft.activeCount - 1);
              draft.staff.splice(index, 1);
            }),
          );
        } catch {
          // The row shows the error
        }
      },
    },
    deleteCategory: { invalidatesTags: ['Categories', 'Shops'] },
  },
});

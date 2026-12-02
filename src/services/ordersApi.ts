import { api } from './api';
import type { OrderDto, GetOrdersByShopResultDto } from './api';

export type RejectReason = 'too_busy' | 'item_unavailable' | 'closing_soon' | 'other' | 'no_response' | 'payment_failed' | 'shop_unavailable';

export interface TaxBreakdownEntry {
  rateBasisPoints: number;
  grossCents: number;
  taxCents: number;
}

export interface OrderDocument {
  id: string;
  kind: 'invoice' | 'cancellation' | 'correction';
  number: string;
}

export interface InvoiceFileDto {
  fileName: string;
  contentType: 'application/pdf';
  contentBase64: string;
}

export interface InvoiceArchiveDto {
  fileName: string;
  contentType: 'application/zip';
  contentBase64: string;
}

export interface OrderRefundLine {
  lineIndex: number;
  quantity: number;
}

export interface DeliveryZoneDto {
  postcode: string;
  feeCents: number;
  minOrderCents: number;
}

export interface DeliveryAddressDto {
  street: string;
  postcode: string;
  city: string;
}

export type IntakeOrder = Omit<
  OrderDto,
  | 'items'
  | 'totalCents'
  | 'deliveryFeeCents'
  | 'deliveryAddress'
  | 'autoRejectAt'
  | 'acceptedAt'
  | 'prepMinutes'
  | 'taxBreakdown'
  | 'rejectionNote'
  | 'customerAddress'
  | 'refundedCents'
  | 'refunds'
  | 'releaseFailure'
  | 'documents'
  | 'autoAccepted'
  | 'scheduledFor'
  | 'discount'
  | 'loyaltyVoucherSent'
> & {
  // Lines sharing combo.line are the dishes of one combo; absent/null on dish lines and on an older backend
  items: Array<OrderDto['items'][number] & { combo?: { line: number; productId: string; name: string } | null; ageRestricted?: boolean }>;
  // Absent when talking to a backend from before delivery
  totalCents?: number;
  deliveryFeeCents?: number | null;
  deliveryAddress?: DeliveryAddressDto | null;
  autoRejectAt: string | null;
  acceptedAt: string | null;
  prepMinutes: number | null;
  taxBreakdown: TaxBreakdownEntry[];
  rejectionNote: string | null;
  customerAddress: { street: string; postcode: string; city: string; country: string } | null;
  refundedCents: number;
  // lines is [] for a free-amount refund
  refunds: Array<{
    amountCents: number;
    reason: string;
    // Absent on a backend from before reasonCode; the staff-chosen cancel code, if any
    reasonCode?: RejectReason | null;
    at: string;
    lines: OrderRefundLine[];
    // Absent on a backend from before refund reversals
    reversal?: boolean;
    reversed?: boolean;
  }>;
  releaseFailure: { at: string; message: string } | null;
  documents: OrderDocument[];
  autoAccepted: boolean;
  // Absent on a backend from before scheduled orders; null for as soon as possible
  scheduledFor?: string | null;
  // Absent on a backend from before discounts
  discount?: { kind: 'code' | 'voucher'; code: string; cents: number } | null;
  loyaltyVoucherSent?: boolean;
};

export type UpcomingOrder = IntakeOrder & { outsideHours: boolean };

export type FulfilmentMode = 'collection' | 'delivery' | 'dine_in';

export type WeekDayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
export type WeeklyHoursDto = Record<WeekDayKey, { open: string; close: string }[]>;

export interface BusyStateDto {
  active: boolean;
  extraMinutes: number;
}

export interface SlotCapacityDto {
  perSlot: number;
  taken: Record<string, number>;
}

export interface OrdersPauseDto {
  ordersPaused: boolean;
  ordersPausedUntil: string | null;
  ordersAutoPaused: { missedOrders: number; at: string } | null;
}

export interface OrderQueueDto {
  serverTime: string;
  timezone: string;
  defaultPrepMinutes: Record<FulfilmentMode, number>;
  // Absent when talking to a backend from before busy mode
  busy?: BusyStateDto;
  orders: IntakeOrder[];
  // Absent when talking to a backend from before scheduled orders
  upcoming?: UpcomingOrder[];
  // Absent when talking to a backend from before capacity limits; null = no limit
  capacity?: SlotCapacityDto | null;
  // Absent when talking to a backend from before timed pauses
  ordersPause?: OrdersPauseDto;
}

export interface OrderSettingsDto {
  autoRejectMinutes: number;
  alertEmail: string | null;
  autoAccept: boolean;
  dineIn: boolean;
  autoAcceptHours: WeeklyHoursDto | null;
  prepMinutes: Record<FulfilmentMode, number>;
  lastOrdersMinutes: number | null;
  busyExtraMinutes: number;
  delivery: boolean;
  deliveryHours: WeeklyHoursDto | null;
  deliveryZones: DeliveryZoneDto[];
  deliveryFeeTaxClassId: string | null;
  scheduledOrders: boolean;
  slotCapacity: number | null;
}

// Every field is optional: the server keeps whatever is not sent
export type UpdateOrderSettingsBody = Partial<Omit<OrderSettingsDto, 'prepMinutes'>> & {
  prepMinutes?: Partial<Record<FulfilmentMode, number>>;
};

export type CancelOrderReason = 'too_busy' | 'item_unavailable' | 'closing_soon' | 'other';

interface OrderActionArg {
  shopId: string;
  orderId: string;
}

// Either tick items or give a free amount, never both
export type RefundRequest = { shopId: string; orderId: string; reason: string } & (
  | { amountCents: number; items?: never }
  | { items: OrderRefundLine[]; amountCents?: never }
);

export const ordersApi = api.injectEndpoints({
  endpoints: (build) => ({
    getOrderQueue: build.query<OrderQueueDto, { shopId: string }>({
      query: ({ shopId }) => ({ url: `/shops/${shopId}/order-queue` }),
      providesTags: (_r, _e, { shopId }) => [{ type: 'Orders' as const, id: `QUEUE-${shopId}` }],
    }),
    // Overrides the generated endpoint to also forward the optional [from, to) day range and the
    // mutually exclusive [finishedFrom, finishedTo) finished-at range.
    getOrdersByShop: build.query<GetOrdersByShopResultDto, { shopId: string; page?: number; pageSize?: number; from?: string; to?: string; finishedFrom?: string; finishedTo?: string }>({
      query: ({ shopId, page, pageSize, from, to, finishedFrom, finishedTo }) => ({
        url: `/shops/${shopId}/orders`,
        params: { page, pageSize, from, to, finishedFrom, finishedTo },
      }),
      providesTags: (_r, _e, { shopId }) => ['Orders' as const, { type: 'Orders' as const, id: `LIST-${shopId}` }],
    }),
    getInvoiceArchive: build.query<InvoiceArchiveDto, { shopId: string; month: string }>({
      query: ({ shopId, month }) => ({
        url: `/shops/${shopId}/invoices/archive`,
        params: { month },
      }),
    }),
    acceptOrder: build.mutation<IntakeOrder, OrderActionArg & { prepMinutes: number }>({
      query: ({ shopId, orderId, prepMinutes }) => ({
        url: `/shops/${shopId}/orders/${orderId}/accept`,
        method: 'POST',
        body: { prepMinutes },
      }),
      invalidatesTags: (_r, _e, { shopId }) => [
        { type: 'Orders' as const, id: `QUEUE-${shopId}` },
        { type: 'Orders' as const, id: `LIST-${shopId}` },
      ],
      onQueryStarted: applyActionToQueue,
    }),
    rejectOrder: build.mutation<IntakeOrder, OrderActionArg & { reason: RejectReason; note?: string }>({
      query: ({ shopId, orderId, reason, note }) => ({
        url: `/shops/${shopId}/orders/${orderId}/reject`,
        method: 'POST',
        body: { reason, note },
      }),
      invalidatesTags: (_r, _e, { shopId }) => [
        { type: 'Orders' as const, id: `QUEUE-${shopId}` },
        { type: 'Orders' as const, id: `LIST-${shopId}` },
      ],
      onQueryStarted: applyActionToQueue,
    }),
    cancelOrder: build.mutation<IntakeOrder, OrderActionArg & { reason: CancelOrderReason }>({
      query: ({ shopId, orderId, reason }) => ({
        url: `/shops/${shopId}/orders/${orderId}/cancel`,
        method: 'POST',
        body: { reason },
      }),
      invalidatesTags: (_r, _e, { shopId }) => [
        { type: 'Orders' as const, id: `QUEUE-${shopId}` },
        { type: 'Orders' as const, id: `LIST-${shopId}` },
      ],
      onQueryStarted: applyActionToQueue,
    }),
    markOrderReady: build.mutation<IntakeOrder, OrderActionArg>({
      query: ({ shopId, orderId }) => ({
        url: `/shops/${shopId}/orders/${orderId}/ready`,
        method: 'POST',
        body: {},
      }),
      invalidatesTags: (_r, _e, { shopId }) => [
        { type: 'Orders' as const, id: `QUEUE-${shopId}` },
        { type: 'Orders' as const, id: `LIST-${shopId}` },
      ],
      onQueryStarted: applyActionToQueue,
    }),
    dispatchOrder: build.mutation<IntakeOrder, OrderActionArg>({
      query: ({ shopId, orderId }) => ({
        url: `/shops/${shopId}/orders/${orderId}/dispatch`,
        method: 'POST',
        body: {},
      }),
      invalidatesTags: (_r, _e, { shopId }) => [
        { type: 'Orders' as const, id: `QUEUE-${shopId}` },
        { type: 'Orders' as const, id: `LIST-${shopId}` },
      ],
      onQueryStarted: applyActionToQueue,
    }),
    completeOrder: build.mutation<IntakeOrder, OrderActionArg>({
      query: ({ shopId, orderId }) => ({
        url: `/shops/${shopId}/orders/${orderId}/complete`,
        method: 'POST',
        body: {},
      }),
      invalidatesTags: (_r, _e, { shopId }) => [
        { type: 'Orders' as const, id: `QUEUE-${shopId}` },
        { type: 'Orders' as const, id: `LIST-${shopId}` },
      ],
      onQueryStarted: applyActionToQueue,
    }),
    refundOrder: build.mutation<IntakeOrder, RefundRequest>({
      query: ({ shopId, orderId, reason, amountCents, items }) => ({
        url: `/shops/${shopId}/orders/${orderId}/refunds`,
        method: 'POST',
        body: items ? { reason, items } : { reason, amountCents },
      }),
      invalidatesTags: (_r, _e, { shopId }) => [
        { type: 'Orders' as const, id: `QUEUE-${shopId}` },
        { type: 'Orders' as const, id: `LIST-${shopId}` },
      ],
      onQueryStarted: applyActionToQueue,
    }),
    updateOrderSettings: build.mutation<OrderSettingsDto, { shopId: string; body: UpdateOrderSettingsBody }>({
      query: ({ shopId, body }) => ({
        url: `/shops/${shopId}/order-settings`,
        method: 'PUT',
        body,
      }),
    }),
    setBusyMode: build.mutation<BusyStateDto, { shopId: string; on: boolean; minutes?: number }>({
      query: ({ shopId, on, minutes }) => ({
        url: `/shops/${shopId}/busy-mode`,
        method: 'PUT',
        body: on && minutes !== undefined ? { on, minutes } : { on },
      }),
      invalidatesTags: (_r, _e, { shopId }) => [{ type: 'Orders' as const, id: `QUEUE-${shopId}` }],
      onQueryStarted: async ({ shopId }, { dispatch, queryFulfilled }) => {
        try {
          const { data } = await queryFulfilled;
          dispatch(
            ordersApi.util.updateQueryData('getOrderQueue', { shopId }, (draft) => {
              draft.busy = data;
            }),
          );
        } catch {
          // The button shows the error
        }
      },
    }),
  }),
  // The generated client (api.ts) already registers these names with
  // OpenAPI body shapes (queryArg.body / queryArg.<name>Body). Without
  // overrideExisting RTK keeps the generated definition and our payloads
  // are dropped, so the request goes out with an empty body.
  overrideExisting: true,
});

export const {
  useGetOrderQueueQuery,
  useGetOrdersByShopQuery,
  useAcceptOrderMutation,
  useRejectOrderMutation,
  useCancelOrderMutation,
  useMarkOrderReadyMutation,
  useDispatchOrderMutation,
  useCompleteOrderMutation,
  useRefundOrderMutation,
  useUpdateOrderSettingsMutation,
  useSetBusyModeMutation,
  useLazyGetInvoiceArchiveQuery,
} = ordersApi;

const BOARD_STATES = ['PLACED', 'ACCEPTED', 'READY', 'OUT_FOR_DELIVERY'];

/**
 * Moves the card on the kitchen board as soon as the server confirms an action, instead of
 * waiting for the refetch (which can lag a full 10 s poll behind). The refetch still follows.
 */
async function applyActionToQueue(
  { shopId, orderId }: OrderActionArg,
  {
    dispatch,
    getState,
    queryFulfilled,
  }: {
    dispatch: (action: unknown) => unknown;
    getState: () => unknown;
    queryFulfilled: Promise<{ data: IntakeOrder }>;
  },
): Promise<void> {
  try {
    const { data: updated } = await queryFulfilled;
    dispatch(
      ordersApi.util.updateQueryData('getOrderQueue', { shopId }, (draft) => {
        const i = draft.orders.findIndex((o) => o.id === orderId);
        if (i === -1) {
          const u = draft.upcoming?.findIndex((o) => o.id === orderId) ?? -1;
          if (u !== -1) draft.upcoming!.splice(u, 1);
          return;
        }
        if (BOARD_STATES.includes(updated.state)) draft.orders[i] = updated;
        else draft.orders.splice(i, 1);
      }),
    );
    // Finished/history orders (refund, decline) are listed from getOrdersByShop, not the
    // board queue, so patch every cached page that already holds this order too.
    const entries = ordersApi.util.selectInvalidatedBy(getState() as never, [
      { type: 'Orders' as const, id: `LIST-${shopId}` },
    ]);
    for (const entry of entries) {
      if (entry.endpointName !== 'getOrdersByShop') continue;
      dispatch(
        ordersApi.util.updateQueryData('getOrdersByShop', entry.originalArgs as never, (draft) => {
          const i = draft.orders.findIndex((o) => o.id === orderId);
          if (i !== -1) draft.orders[i] = updated as never;
        }),
      );
    }
  } catch {
    // The card's own error toast and refetch handle a failed action
  }
}

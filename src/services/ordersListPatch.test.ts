import { configureStore } from '@reduxjs/toolkit';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../config/msalConfig', () => ({
  msalInstance: { getActiveAccount: () => null, getAllAccounts: () => [] },
  apiRequest: {},
}));
vi.mock('../features/staff/staffSession', () => ({
  readStaffSession: () => null,
  clearStaffSession: () => {},
}));

import { api } from './api';
import { ordersApi } from './ordersApi';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const makeStore = () =>
  configureStore({ reducer: { [api.reducerPath]: api.reducer }, middleware: (g) => g().concat(api.middleware) });

const page = (state: string) => ({
  orders: [{ id: 'o1', state }, { id: 'o2', state: 'COMPLETED' }],
  total: 2,
  stateCounts: {},
  page: 1,
  pageSize: 20,
});

async function setup(mutationStatus: number) {
  let gets = 0;
  const fetchMock = vi.fn(async (input: unknown) => {
    const req = input as Request;
    if (req.method === 'POST') return mutationStatus === 200 ? json({ id: 'o1', state: 'REFUNDED' }) : json({}, mutationStatus);
    // the invalidation refetch never lands, so only the in-place patch can change the list
    if (++gets > 1) return new Promise<Response>(() => {});
    return json(page('COMPLETED'));
  });
  vi.stubGlobal('fetch', fetchMock);
  const store = makeStore();
  const sub = store.dispatch(ordersApi.endpoints.getOrdersByShop.initiate({ shopId: 's1', page: 1 }));
  await sub;
  const read = () =>
    ordersApi.endpoints.getOrdersByShop.select({ shopId: 's1', page: 1 })(store.getState() as never).data?.orders[0]
      ?.state;
  return { store, sub, read, fetchMock };
}

describe('order actions patch the cached orders list from the response', () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each(['refundOrder', 'cancelOrder'] as const)('%s updates getOrdersByShop before any refetch', async (name) => {
    const { store, sub, read } = await setup(200);
    const arg = name === 'refundOrder'
      ? { shopId: 's1', orderId: 'o1', reason: 'x', amountCents: 100 }
      : { shopId: 's1', orderId: 'o1', reason: 'too_busy' };
    await (store.dispatch((ordersApi.endpoints[name] as never as { initiate: (a: unknown) => unknown }).initiate(arg) as never) as unknown as { unwrap: () => Promise<unknown> }).unwrap();
    expect(read()).toBe('REFUNDED');
    sub.unsubscribe();
  });

  it('leaves the list untouched when the request fails', async () => {
    const { store, sub, read } = await setup(500);
    await (store.dispatch(
      ordersApi.endpoints.refundOrder.initiate({ shopId: 's1', orderId: 'o1', reason: 'x', amountCents: 100 }) as never,
    ) as unknown as { unwrap: () => Promise<unknown> }).unwrap().catch(() => {});
    expect(read()).toBe('COMPLETED');
    sub.unsubscribe();
  });
});

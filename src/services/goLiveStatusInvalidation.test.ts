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
import './goLiveStatusInvalidation';
import { legalApi } from './legalApi';

const json = (body: unknown) =>
  new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
const makeStore = () =>
  configureStore({ reducer: { [api.reducerPath]: api.reducer }, middleware: (g) => g().concat(api.middleware) });

const isGoLive = (url: string) => url.includes('go-live-status');
const urlOf = (input: unknown) => (input instanceof Request ? input.url : String(input));

/** Subscribes to go-live status, runs the mutation, and returns go-live GET counts before/after. */
async function goLiveFetches(run: (store: ReturnType<typeof makeStore>) => { unwrap: () => Promise<unknown> }) {
  const fetchMock = vi.fn(async (input: unknown) =>
    isGoLive(urlOf(input)) ? json({ checks: [] }) : json({ ok: true }),
  );
  vi.stubGlobal('fetch', fetchMock);
  const store = makeStore();
  const sub = store.dispatch(api.endpoints.getGoLiveStatus.initiate({ shopId: 's1' }));
  await sub;
  const count = () => fetchMock.mock.calls.filter((c) => isGoLive(urlOf(c[0]))).length;
  const before = count();
  await run(store).unwrap();
  await vi.waitFor(() => expect(count()).toBeGreaterThan(before));
  sub.unsubscribe();
  return { before, after: count() };
}

describe('go-live status refetches after mutations', () => {
  afterEach(() => vi.unstubAllGlobals());

  // Positive control: already invalidated bare 'Shops' before this change.
  it('control: updateShop refetches', async () => {
    const r = await goLiveFetches((s) =>
      s.dispatch(api.endpoints.updateShop.initiate({ shopId: 's1', body: {} } as never)),
    );
    expect(r.after).toBe(r.before + 1);
  });

  const cases: [string, (s: ReturnType<typeof makeStore>) => { unwrap: () => Promise<unknown> }][] = [
    ['createProduct', (s) => s.dispatch(api.endpoints.createProduct.initiate({ createProductRequestDto: { shopId: 's1' } } as never))],
    ['updateProduct', (s) => s.dispatch(api.endpoints.updateProduct.initiate({ productId: 'p1', body: { shopId: 's1' } } as never))],
    ['deleteProduct', (s) => s.dispatch(api.endpoints.deleteProduct.initiate({ productId: 'p1', shopId: 's1' }))],
    ['updateProductAvailability', (s) => s.dispatch(api.endpoints.updateProductAvailability.initiate({ productId: 'p1', body: { shopId: 's1', isAvailable: true } }))],
    ['addProductImage', (s) => s.dispatch(api.endpoints.addProductImage.initiate({ shopId: 's1', productId: 'p1', body: { imageId: 'i1', url: 'https://x/y.png' } }))],
    ['createCategory', (s) => s.dispatch(api.endpoints.createCategory.initiate({ shopId: 's1', body: { name: 'Mains' } }))],
    ['deleteCategory', (s) => s.dispatch(api.endpoints.deleteCategory.initiate({ shopId: 's1', categoryId: 'c1' }))],
    ['updateShopLegal', (s) => s.dispatch(legalApi.endpoints.updateShopLegal.initiate({ shopId: 's1', body: { terms: 'x' } }))],
    ['acceptDpa', (s) => s.dispatch(legalApi.endpoints.acceptDpa.initiate({ shopId: 's1', version: 'v1' }))],
  ];

  it.each(cases)('%s refetches go-live status', async (_name, run) => {
    const r = await goLiveFetches(run);
    expect(r.after).toBeGreaterThan(r.before);
  });
});

describe('createCategory list cache', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('puts the new category in the list as soon as the POST resolves, without another GET', async () => {
    const existing = { id: 'c0', name: 'Starters' };
    const created = { id: 'c1', name: 'Mains' };
    let gets = 0;
    const fetchMock = vi.fn(async (input: unknown) => {
      const req = input as Request;
      if (req.method === 'POST') return json(created);
      // the invalidation refetch never lands, so only the in-place patch can add the category
      if (++gets > 1) return new Promise<Response>(() => {});
      return json([existing]);
    });
    vi.stubGlobal('fetch', fetchMock);
    const store = makeStore();
    const sub = store.dispatch(api.endpoints.getCategoriesByShop.initiate({ shopId: 's1' }));
    await sub;
    await store.dispatch(api.endpoints.createCategory.initiate({ shopId: 's1', body: { name: 'Mains' } })).unwrap();
    const list = api.endpoints.getCategoriesByShop.select({ shopId: 's1' })(store.getState() as never).data;
    expect(list?.map((c) => c.id)).toEqual(['c0', 'c1']);
    sub.unsubscribe();
  });

  it('leaves the list untouched when the POST fails', async () => {
    const fetchMock = vi.fn(async (input: unknown) =>
      (input as Request).method === 'POST'
        ? new Response('{}', { status: 500, headers: { 'Content-Type': 'application/json' } })
        : json([{ id: 'c0', name: 'Starters' }]),
    );
    vi.stubGlobal('fetch', fetchMock);
    const store = makeStore();
    const sub = store.dispatch(api.endpoints.getCategoriesByShop.initiate({ shopId: 's1' }));
    await sub;
    await store.dispatch(api.endpoints.createCategory.initiate({ shopId: 's1', body: { name: 'X' } })).unwrap().catch(() => {});
    const list = api.endpoints.getCategoriesByShop.select({ shopId: 's1' })(store.getState() as never).data;
    expect(list?.map((c) => c.id)).toEqual(['c0']);
    sub.unsubscribe();
  });
});

describe('createStaff list cache', () => {
  afterEach(() => vi.unstubAllGlobals());

  const listBody = { staff: [{ id: 'u0', username: 'anna', isActive: true }], limit: 5, activeCount: 1, rolePermissions: {} };
  const body = { username: 'bob', password: 'longenough1', role: 'staff' as const };

  it('adds the new login and bumps activeCount as soon as the POST resolves, without another GET', async () => {
    let gets = 0;
    vi.stubGlobal('fetch', vi.fn(async (input: unknown) => {
      if ((input as Request).method === 'POST') return json({ id: 'u1', username: 'bob', isActive: true });
      if (++gets > 1) return new Promise<Response>(() => {});
      return json(listBody);
    }));
    const store = makeStore();
    const sub = store.dispatch(api.endpoints.listStaff.initiate({ shopId: 's1' }));
    await sub;
    await store.dispatch(api.endpoints.createStaff.initiate({ shopId: 's1', body })).unwrap();
    const data = api.endpoints.listStaff.select({ shopId: 's1' })(store.getState() as never).data;
    expect(data?.staff.map((s) => s.id)).toEqual(['u0', 'u1']);
    expect(data?.activeCount).toBe(2);
    sub.unsubscribe();
  });

  it('leaves the list untouched when the POST fails', async () => {
    vi.stubGlobal('fetch', vi.fn(async (input: unknown) =>
      (input as Request).method === 'POST'
        ? new Response('{}', { status: 500, headers: { 'Content-Type': 'application/json' } })
        : json(listBody),
    ));
    const store = makeStore();
    const sub = store.dispatch(api.endpoints.listStaff.initiate({ shopId: 's1' }));
    await sub;
    await store.dispatch(api.endpoints.createStaff.initiate({ shopId: 's1', body })).unwrap().catch(() => {});
    const data = api.endpoints.listStaff.select({ shopId: 's1' })(store.getState() as never).data;
    expect(data?.staff.map((s) => s.id)).toEqual(['u0']);
    expect(data?.activeCount).toBe(1);
    sub.unsubscribe();
  });
});

describe('deleteStaff list cache', () => {
  afterEach(() => vi.unstubAllGlobals());

  const listBody = {
    staff: [
      { id: 'u0', username: 'anna', isActive: true },
      { id: 'u1', username: 'bob', isActive: true },
    ],
    limit: 5,
    activeCount: 2,
    rolePermissions: {},
  };

  it('removes the login and decrements activeCount as soon as the DELETE resolves, without another GET', async () => {
    let gets = 0;
    vi.stubGlobal('fetch', vi.fn(async (input: unknown) => {
      if ((input as Request).method === 'DELETE') return json({});
      if (++gets > 1) return new Promise<Response>(() => {});
      return json(listBody);
    }));
    const store = makeStore();
    const sub = store.dispatch(api.endpoints.listStaff.initiate({ shopId: 's1' }));
    await sub;
    await store.dispatch(api.endpoints.deleteStaff.initiate({ shopId: 's1', staffId: 'u1' })).unwrap();
    const data = api.endpoints.listStaff.select({ shopId: 's1' })(store.getState() as never).data;
    expect(data?.staff.map((s) => s.id)).toEqual(['u0']);
    expect(data?.activeCount).toBe(1);
    sub.unsubscribe();
  });

  it('leaves the list untouched when the DELETE fails', async () => {
    vi.stubGlobal('fetch', vi.fn(async (input: unknown) =>
      (input as Request).method === 'DELETE'
        ? new Response('{}', { status: 500, headers: { 'Content-Type': 'application/json' } })
        : json(listBody),
    ));
    const store = makeStore();
    const sub = store.dispatch(api.endpoints.listStaff.initiate({ shopId: 's1' }));
    await sub;
    await store.dispatch(api.endpoints.deleteStaff.initiate({ shopId: 's1', staffId: 'u1' })).unwrap().catch(() => {});
    const data = api.endpoints.listStaff.select({ shopId: 's1' })(store.getState() as never).data;
    expect(data?.staff.map((s) => s.id)).toEqual(['u0', 'u1']);
    expect(data?.activeCount).toBe(2);
    sub.unsubscribe();
  });
});

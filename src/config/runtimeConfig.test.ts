import { afterEach, describe, expect, it, vi } from 'vitest';

const okResponse = (body: unknown) => ({ ok: true, status: 200, json: async () => body });

const FULL = {
  MSAL_CLIENT_ID: 'client-1',
  MSAL_TENANT_ID: 'tenant-1',
  MSAL_TENANT_NAME: 'tname',
  MSAL_API_SCOPE: 'api://x/access',
  API_BASE_URL: 'https://x.test/api',
  SHOP_BASE_URL: 'https://shop.test',
  STRIPE_PUBLISHABLE_KEY: 'pk_live_1',
};

async function fresh() {
  vi.resetModules();
  return import('./runtimeConfig');
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('runtimeConfig', () => {
  it('populates getters from a successful config.json fetch', async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse(FULL));
    vi.stubGlobal('fetch', fetchMock);
    const c = await fresh();
    await c.loadRuntimeConfig();
    expect(fetchMock).toHaveBeenCalledWith('/config.json', { cache: 'no-store' });
    expect(c.getMsalClientId()).toBe('client-1');
    expect(c.getMsalTenantId()).toBe('tenant-1');
    expect(c.getMsalTenantName()).toBe('tname');
    expect(c.getMsalApiScope()).toBe('api://x/access');
    expect(c.getApiBaseUrl()).toBe('https://x.test/api');
    expect(c.getShopBaseUrl()).toBe('https://shop.test');
    expect(c.getStripePublishableKey()).toBe('pk_live_1');
    expect(c.getConfigError()).toBeNull();
  });

  it('reports a single missing required key via getConfigError', async () => {
    const { STRIPE_PUBLISHABLE_KEY: _omit, ...rest } = FULL;
    void _omit;
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(okResponse(rest)));
    const c = await fresh();
    await c.loadRuntimeConfig();
    expect(c.getConfigError()).toContain('STRIPE_PUBLISHABLE_KEY');
    expect(c.getConfigError()).not.toContain('API_BASE_URL');
  });

  it('names every missing key', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(okResponse({ API_BASE_URL: 'https://x.test' })));
    const c = await fresh();
    await c.loadRuntimeConfig();
    const err = c.getConfigError() ?? '';
    for (const k of [
      'MSAL_CLIENT_ID',
      'MSAL_TENANT_ID',
      'MSAL_TENANT_NAME',
      'MSAL_API_SCOPE',
      'SHOP_BASE_URL',
      'STRIPE_PUBLISHABLE_KEY',
    ]) {
      expect(err).toContain(k);
    }
    expect(err).not.toContain('API_BASE_URL');
  });

  it('reports empty values as missing', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(okResponse({ ...FULL, MSAL_CLIENT_ID: '' })));
    const c = await fresh();
    await c.loadRuntimeConfig();
    expect(c.getConfigError()).toContain('MSAL_CLIENT_ID');
  });

  it('does not mask a missing SHOP_BASE_URL with the DEV default when config.json loaded', async () => {
    const { SHOP_BASE_URL: _omit, ...rest } = FULL;
    void _omit;
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(okResponse(rest)));
    const c = await fresh();
    await c.loadRuntimeConfig();
    expect(c.getConfigError()).toContain('SHOP_BASE_URL');
  });

  it('falls back to VITE_* in DEV when config.json 404s', async () => {
    vi.stubEnv('VITE_MSAL_CLIENT_ID', 'env-client');
    vi.stubEnv('VITE_MSAL_TENANT_ID', 'env-tenant');
    vi.stubEnv('VITE_MSAL_TENANT_NAME', 'env-name');
    vi.stubEnv('VITE_MSAL_API_SCOPE', 'api://env');
    vi.stubEnv('VITE_API_BASE_URL', 'http://dev.test/api');
    vi.stubEnv('VITE_SHOP_BASE_URL', 'http://shop.dev.test');
    vi.stubEnv('VITE_STRIPE_PUBLISHABLE_KEY', 'pk_test_env');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 404, json: async () => ({}) }));
    const c = await fresh();
    await c.loadRuntimeConfig();
    expect(c.getConfigError()).toBeNull();
    expect(c.getMsalClientId()).toBe('env-client');
    expect(c.getMsalTenantId()).toBe('env-tenant');
    expect(c.getMsalTenantName()).toBe('env-name');
    expect(c.getMsalApiScope()).toBe('api://env');
    expect(c.getApiBaseUrl()).toBe('http://dev.test/api');
    expect(c.getShopBaseUrl()).toBe('http://shop.dev.test');
    expect(c.getStripePublishableKey()).toBe('pk_test_env');
  });

  it('sets a config error on fetch failure outside DEV', async () => {
    vi.stubEnv('DEV', false);
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network')));
    const c = await fresh();
    await c.loadRuntimeConfig();
    expect(c.getConfigError()).toContain('config.json');
  });

  it('getters work without loadRuntimeConfig()', async () => {
    vi.stubEnv('VITE_SHOP_BASE_URL', '');
    const c = await fresh();
    expect(typeof c.getApiBaseUrl()).toBe('string');
    expect(typeof c.getMsalClientId()).toBe('string');
    expect(c.getStripePublishableKey()).toBeDefined();
    expect(c.getConfigError()).toBeNull();
  });

  it('unbootstrapped SHOP_BASE_URL defaults to https://www.example.com when VITE_SHOP_BASE_URL is unset', async () => {
    vi.stubEnv('VITE_SHOP_BASE_URL', undefined as unknown as string);
    const c = await fresh();
    expect(c.getShopBaseUrl()).toBe('https://www.example.com');
  });
});

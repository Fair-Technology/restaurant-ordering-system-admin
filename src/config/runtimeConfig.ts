/**
 * Runtime environment config. The build is environment-agnostic: values come from a
 * `/config.json` that belongs to the deployed environment, not from the bundle.
 * Key names are the old VITE_* names without the prefix. This is the ONLY module that
 * may read `import.meta.env.VITE_*`.
 */
interface RuntimeConfig {
  MSAL_CLIENT_ID: string;
  MSAL_TENANT_ID: string;
  MSAL_TENANT_NAME: string;
  MSAL_API_SCOPE: string;
  API_BASE_URL: string;
  SHOP_BASE_URL: string;
  STRIPE_PUBLISHABLE_KEY: string;
}

// Every key is required: none has a sensible default (an empty MSAL client id would silently
// break sign-in), so a missing one must surface as a config error, never be papered over.
const REQUIRED_KEYS: (keyof RuntimeConfig)[] = [
  'MSAL_CLIENT_ID',
  'MSAL_TENANT_ID',
  'MSAL_TENANT_NAME',
  'MSAL_API_SCOPE',
  'API_BASE_URL',
  'SHOP_BASE_URL',
  'STRIPE_PUBLISHABLE_KEY',
];

let config: RuntimeConfig | null = null;
let configError: string | null = null;

// Local dev / unit tests only: reached when config.json was not loaded (DEV fetch fallback, or a
// getter called before loadRuntimeConfig). Never used to mask a missing key in a production build.
const envFallback = (): RuntimeConfig => ({
  MSAL_CLIENT_ID: import.meta.env.VITE_MSAL_CLIENT_ID ?? '',
  MSAL_TENANT_ID: import.meta.env.VITE_MSAL_TENANT_ID ?? '',
  MSAL_TENANT_NAME: import.meta.env.VITE_MSAL_TENANT_NAME ?? '',
  MSAL_API_SCOPE: import.meta.env.VITE_MSAL_API_SCOPE ?? '',
  API_BASE_URL: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:7071/api',
  SHOP_BASE_URL: import.meta.env.VITE_SHOP_BASE_URL ?? 'https://www.example.com',
  STRIPE_PUBLISHABLE_KEY: import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY ?? '',
});

export async function loadRuntimeConfig(): Promise<void> {
  config = null;
  configError = null;
  let raw: unknown;
  try {
    const res = await fetch('/config.json', { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    raw = await res.json();
  } catch {
    if (import.meta.env.DEV) {
      config = envFallback();
    } else {
      configError = 'Configuration error: could not load /config.json. Contact support.';
    }
    return;
  }
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const missing = REQUIRED_KEYS.filter((k) => typeof obj[k] !== 'string' || obj[k] === '');
  if (missing.length > 0) {
    configError = `Configuration error: missing ${missing.join(', ')}. Contact support.`;
    return;
  }
  config = {
    MSAL_CLIENT_ID: obj.MSAL_CLIENT_ID as string,
    MSAL_TENANT_ID: obj.MSAL_TENANT_ID as string,
    MSAL_TENANT_NAME: obj.MSAL_TENANT_NAME as string,
    MSAL_API_SCOPE: obj.MSAL_API_SCOPE as string,
    API_BASE_URL: obj.API_BASE_URL as string,
    SHOP_BASE_URL: obj.SHOP_BASE_URL as string,
    STRIPE_PUBLISHABLE_KEY: obj.STRIPE_PUBLISHABLE_KEY as string,
  };
}

export const getMsalClientId = (): string => (config ?? envFallback()).MSAL_CLIENT_ID;
export const getMsalTenantId = (): string => (config ?? envFallback()).MSAL_TENANT_ID;
export const getMsalTenantName = (): string => (config ?? envFallback()).MSAL_TENANT_NAME;
export const getMsalApiScope = (): string => (config ?? envFallback()).MSAL_API_SCOPE;
export const getApiBaseUrl = (): string => (config ?? envFallback()).API_BASE_URL;
export const getShopBaseUrl = (): string => (config ?? envFallback()).SHOP_BASE_URL;
export const getStripePublishableKey = (): string => (config ?? envFallback()).STRIPE_PUBLISHABLE_KEY;
export const getConfigError = (): string | null => configError;

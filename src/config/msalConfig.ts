import { PublicClientApplication } from '@azure/msal-browser';
import type { Configuration, RedirectRequest } from '@azure/msal-browser';
import { getMsalApiScope, getMsalClientId, getMsalTenantId, getMsalTenantName } from './runtimeConfig';

// ORDERING REQUIREMENT: `msalInstance`, `msalConfig` and `apiRequest` below are built at module
// evaluation, from runtime config. This module must therefore be imported for the first time
// only AFTER `loadRuntimeConfig()` has resolved: main.tsx does so with a dynamic `import()`.
// Never add a static top-level import of this module (or of ./store, ./router, services/baseApi,
// which pull it in) to main.tsx or to anything main.tsx imports statically.

const msalConfig: Configuration = {
  auth: {
    clientId: getMsalClientId(),
    authority: `https://${getMsalTenantName()}.ciamlogin.com/${getMsalTenantId()}`,
    redirectUri: window.location.origin,
    postLogoutRedirectUri: window.location.origin,
  },
  // sessionStorage: MSAL tokens (id/access/refresh) in localStorage are readable by any XSS and
  // persist indefinitely. sessionStorage confines them to the current tab and clears them when the
  // tab closes (standard MSAL hardening). UX tradeoff: a sign-in no longer carries over to new tabs
  // or survives a browser restart; a fresh sign-in is required.
  cache: { cacheLocation: 'sessionStorage' },
};

export const msalInstance = new PublicClientApplication(msalConfig);

export const loginRequest: RedirectRequest = {
  scopes: ['openid', 'profile', 'offline_access'],
};

export const apiRequest = {
  scopes: [getMsalApiScope()],
};

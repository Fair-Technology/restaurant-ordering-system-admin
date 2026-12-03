import { StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { RouterProvider } from 'react-router-dom'
import { MsalProvider } from '@azure/msal-react'
import './config/i18n'
// Self-hosted Roboto (latin + latin-ext, 400/500/600/700) with proper unicode-range, see fonts.css
import './fonts.css'
import './index.css'
import { getApiBaseUrl, getConfigError, loadRuntimeConfig } from './config/runtimeConfig'

// MSAL silently renews tokens by loading `redirectUri` (this app's own origin) into a
// hidden iframe. If this app's bootstrap runs inside that iframe, MSAL's own
// initialize()/handleRedirectPromise() detects it and throws BrowserAuthError
// "block_iframe_reload" — uncaught, since nothing here catches it. Never initialize MSAL
// or render the app in that hidden-iframe context; let MSAL's own iframe handling finish
// and postMessage the result back to the parent window.
const isHiddenIframe = window !== window.parent && !window.opener

async function bootstrap() {
  const rootEl = document.getElementById('root')
  if (!rootEl) return

  // Environment values come from /config.json, loaded before anything that reads them
  // (msalConfig builds the MSAL instance, store -> baseApi runs createApi, router -> pages)
  // is imported. Those modules read runtime config at module evaluation.
  await loadRuntimeConfig()

  const configError = getConfigError()
  if (configError) {
    const p = document.createElement('p')
    p.setAttribute('role', 'alert')
    p.style.cssText = 'font-family:system-ui,sans-serif;padding:2rem;text-align:center'
    p.textContent = configError
    rootEl.replaceChildren(p)
    return
  }
  console.info('[config] API base URL:', getApiBaseUrl())

  const [{ msalInstance }, { store }, { router }, { ToastProvider }] = await Promise.all([
    import('./config/msalConfig'),
    import('./store'),
    import('./router'),
    import('./contexts/ToastProvider'),
  ])

  await msalInstance.initialize()

  createRoot(rootEl).render(
    <StrictMode>
      <Suspense fallback={null}>
        <MsalProvider instance={msalInstance}>
          <Provider store={store}>
            <ToastProvider>
              <RouterProvider router={router} />
            </ToastProvider>
          </Provider>
        </MsalProvider>
      </Suspense>
    </StrictMode>,
  )
}

if (!isHiddenIframe) {
  void bootstrap()
}

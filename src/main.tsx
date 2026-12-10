import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { WebStorageStateStore } from 'oidc-client-ts'
import { AuthProvider } from 'react-oidc-context'
import { getOidcConfig, getSigninCallbackError, getSigninReturnUrl } from './auth'
import { router } from './router'
import './index.css'
import App from './App.tsx'

const appUrl = new URL(import.meta.env.BASE_URL, window.location.origin).href
const config = getOidcConfig(
  import.meta.env.VITE_OIDC_AUTHORITY,
  import.meta.env.VITE_OIDC_CLIENT_ID,
  appUrl,
)
const isLogoutCallback = new URLSearchParams(window.location.search).get('logout') === '1'
const callbackError = isLogoutCallback ? undefined : getSigninCallbackError(
  window.location.search,
  window.location.hash,
)
const clearCallbackUrl = () => router.history.replace(new URL(appUrl).pathname)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {!config.settings ? (
      <main className="card">
        <h1>Configuration required</h1>
        <p role="alert">{config.error}</p>
        <p>See the README for provider setup.</p>
      </main>
    ) : callbackError ? (
      <main className="card">
        <h1>Authentication failed</h1>
        <p role="alert">{callbackError}</p>
        <a href={appUrl}>Return to sign in</a>
      </main>
    ) : (
      <AuthProvider
        {...config.settings}
        userStore={new WebStorageStateStore({ store: window.sessionStorage })}
        stateStore={new WebStorageStateStore({ store: window.sessionStorage })}
        automaticSilentRenew={false}
        skipSigninCallback={isLogoutCallback}
        matchSignoutCallback={() => isLogoutCallback}
        onSigninCallback={(user) => {
          const url = new URL(getSigninReturnUrl(user?.state, appUrl))
          router.history.replace(url.pathname + url.search + url.hash)
        }}
        onSignoutCallback={(response) => {
          if (!response) throw new Error('The provider did not return the expected logout state.')
          clearCallbackUrl()
        }}
      >
        <App />
      </AuthProvider>
    )}
  </StrictMode>,
)

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { UserManager, WebStorageStateStore } from 'oidc-client-ts'
import { AuthProvider } from 'react-oidc-context'
import { getOidcConfig, getSigninCallbackError, getSigninReturnUrl } from './auth'
import { router } from './router'
import SessionMonitor from './SessionMonitor'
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
const userManager = config.settings && new UserManager({
  ...config.settings,
  userStore: new WebStorageStateStore({ store: window.sessionStorage }),
  stateStore: new WebStorageStateStore({ store: window.sessionStorage }),
  automaticSilentRenew: true,
  maxSilentRenewTimeoutRetries: 0,
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {!userManager ? (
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
        userManager={userManager}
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
        <SessionMonitor manager={userManager}>
          <App />
        </SessionMonitor>
      </AuthProvider>
    )}
  </StrictMode>,
)

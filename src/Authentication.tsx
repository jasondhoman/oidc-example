import { useCallback, useSyncExternalStore } from 'react'
import type { ReactNode } from 'react'
import { useAuth } from 'react-oidc-context'

function Authentication({ children }: { children: ReactNode }) {
  const auth = useAuth()
  const subscribeToExpiry = useCallback(
    (notify: () => void) => auth.events.addAccessTokenExpired(notify),
    [auth.events],
  )
  const isExpired = useSyncExternalStore(
    subscribeToExpiry,
    () => auth.user?.expired === true,
    () => false,
  )
  const isSignoutError = auth.error?.source === 'signoutRedirect' ||
    auth.error?.source === 'signoutCallback'

  return (
    <>
      {auth.error && auth.error.source !== 'renewSilent' && (
        <div role="alert" className="error">
          <p>
            {isSignoutError
              ? 'Sign-out could not be completed. Your local session may have been cleared, but you may still be signed in at the provider.'
              : 'Authentication failed.'}
          </p>
          <p>{auth.error.message}</p>
        </div>
      )}
      {auth.isLoading ? (
        <p role="status">Loading authentication...</p>
      ) : auth.isAuthenticated && !isExpired && auth.user ? (
        <>
          <p>Signed in</p>
          {children}
          <button type="button" onClick={() => void auth.signoutRedirect({ state: {} })}>
            Sign out
          </button>
        </>
      ) : (
        <>
          <p>{isExpired ? 'Your session has expired. Sign in again or sign out at your provider.' : 'Sign in with your OpenID Connect provider.'}</p>
          <button type="button" onClick={() => void auth.signinRedirect({
            state: { returnTo: window.location.pathname + window.location.search + window.location.hash },
          })}>
            Sign in
          </button>
          {isExpired && (
            <button type="button" onClick={() => void auth.signoutRedirect({ state: {} })}>
              Sign out
            </button>
          )}
        </>
      )}
    </>
  )
}

export default Authentication

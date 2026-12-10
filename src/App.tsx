import { useCallback, useSyncExternalStore } from 'react'
import { useAuth } from 'react-oidc-context'
import './App.css'

function App() {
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
    <main className="card">
      <h1>OpenID Connect example</h1>
      {auth.error && (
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
          <dl>
            {auth.user.profile.name && (
              <>
                <dt>Name</dt>
                <dd>{auth.user.profile.name}</dd>
              </>
            )}
            {auth.user.profile.preferred_username && (
              <>
                <dt>Username</dt>
                <dd>{auth.user.profile.preferred_username}</dd>
              </>
            )}
            {auth.user.profile.email && (
              <>
                <dt>Email</dt>
                <dd>{auth.user.profile.email}</dd>
              </>
            )}
            <dt>Subject</dt>
            <dd>{auth.user.profile.sub}</dd>
          </dl>
          <button type="button" onClick={() => void auth.signoutRedirect({ state: {} })}>
            Sign out
          </button>
        </>
      ) : (
        <>
          <p>{isExpired ? 'Your session has expired. Sign in again or sign out at your provider.' : 'Sign in with your OpenID Connect provider.'}</p>
          <button type="button" onClick={() => void auth.signinRedirect()}>
            Sign in
          </button>
          {isExpired && (
            <button type="button" onClick={() => void auth.signoutRedirect({ state: {} })}>
              Sign out
            </button>
          )}
        </>
      )}
    </main>
  )
}

export default App

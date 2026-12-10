export function getOidcConfig(
  issuer: string | undefined,
  clientId: string | undefined,
  appUrl: string,
) {
  const authority = issuer?.trim()
  const client_id = clientId?.trim()

  if (!authority || !client_id) {
    return { error: 'Set VITE_OIDC_AUTHORITY and VITE_OIDC_CLIENT_ID before starting the app.' }
  }

  let url: URL
  try {
    url = new URL(authority)
  } catch {
    return { error: 'VITE_OIDC_AUTHORITY must be a valid issuer URL.' }
  }

  const isLocalhost = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  if (
    (url.protocol !== 'https:' && !(url.protocol === 'http:' && isLocalhost)) ||
    url.username || url.password || url.search || url.hash
  ) {
    return { error: 'The issuer must use HTTPS (or HTTP on localhost) and have no credentials, query, or fragment.' }
  }

  return {
    settings: {
      authority,
      client_id,
      redirect_uri: appUrl,
      silent_redirect_uri: new URL('silent-callback.html', appUrl).href,
      post_logout_redirect_uri: new URL('?logout=1', appUrl).href,
      response_type: 'code',
      scope: 'openid profile',
    },
  }
}

export function getSigninCallbackError(search: string, hash: string) {
  for (const query of [search, hash.replace(/^#/, '?')]) {
    const params = new URLSearchParams(query)
    if ((params.has('code') || params.has('error')) && !params.get('state')) {
      return 'The sign-in response is missing state. Start sign-in again.'
    }
  }
}

export function getSigninReturnUrl(state: unknown, appUrl: string) {
  if (state === undefined) return appUrl

  if (typeof state !== 'object' || state === null || !('returnTo' in state) ||
      typeof state.returnTo !== 'string') {
    throw new Error('Invalid sign-in return path.')
  }

  let url: URL
  try {
    url = new URL(state.returnTo, appUrl)
  } catch {
    throw new Error('Invalid sign-in return path.')
  }

  const base = new URL(appUrl)
  if (url.origin !== base.origin ||
      !(url.pathname === base.pathname.slice(0, -1) || url.pathname.startsWith(base.pathname))) {
    throw new Error('Invalid sign-in return path.')
  }
  return url.href
}

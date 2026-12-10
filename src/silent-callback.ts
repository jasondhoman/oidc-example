import { UserManager } from 'oidc-client-ts'

const manager = new UserManager({
  authority: import.meta.env.VITE_OIDC_AUTHORITY,
  client_id: import.meta.env.VITE_OIDC_CLIENT_ID,
  redirect_uri: new URL(import.meta.env.BASE_URL, window.location.origin).href,
  automaticSilentRenew: false,
})

manager.signinSilentCallback().catch((error: unknown) => {
  console.error('Silent sign-in callback failed:', error)
  document.body.textContent = 'Silent sign-in callback failed. See the browser console.'
})

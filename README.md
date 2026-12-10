# OIDC React example

A React SPA that signs in with an OpenID Connect provider using authorization code flow with PKCE. It shows available profile claims and signs out locally and at the provider.

## Setup

1. Register a **public SPA client** with your provider. Enable authorization code flow with PKCE (S256), the `openid` and `profile` scopes, and RP-initiated logout. Do not configure a client secret in the SPA.
2. Register these exact URLs for the default Vite development server:
   - Sign-in redirect URI: `http://localhost:5173/`
   - Silent sign-in redirect URI: `http://localhost:5173/silent-callback.html`
   - Post-logout redirect URI: `http://localhost:5173/?logout=1`
   - Allowed browser origin, if required: `http://localhost:5173`
3. Ensure the provider exposes OIDC discovery and an end-session endpoint, permits browser CORS access to the discovery and token endpoints, supports silent `prompt=none` sign-in, and returns the logout `state` parameter.
4. Copy `.env.example` to `.env.local` and set `VITE_OIDC_AUTHORITY` to the issuer URL and `VITE_OIDC_CLIENT_ID` to the public client ID.
5. Run `npm install` and `npm run dev`, then open the URL shown by Vite.

Vite embeds `VITE_` variables in the browser bundle at build time; they are public, not secrets. Restart the dev server after changing them, and rebuild for deployment. Use HTTPS for the issuer except for local development on localhost or a loopback address.

For another origin, port, or Vite base path, register the corresponding application base URL, `silent-callback.html` under that base, and the base URL with `?logout=1` appended. Deploy both built HTML files and configure the host to serve the SPA entry point for client-side routes, including direct visits to `/about`, `/dashboard`, and `/profile`. Provider configuration varies; consult its documentation for SPA, CORS, and logout settings.

## Behavior and verification

Sign in, confirm the returned profile, reload the same tab, and sign out. Verify that the app returns to the signed-out screen and the provider session also ends. The profile only shows claims the provider returns; email, name, and username may be absent.

TanStack Router's `_public` layout contains Home and About; `_authenticated` contains Dashboard and Profile. Opening a protected page while signed out shows a sign-in prompt and returns to that page after sign-in. These client-side guards only control the UI; a protected API must enforce authorization independently.

The local session and protocol state are stored in session storage for the current browser tab. Closing the tab ends local persistence but does not itself sign out at the provider. While signed in, the app checks the provider session every six minutes using silent sign-in and renews tokens before expiry, using a refresh token if one was issued or a silent iframe otherwise. It does not request `offline_access`.

The provider must return `session_state` for a session check to be conclusive. A `login_required` response or a different signed-in subject clears the local session; other failures show a warning and leave it intact until expiry. Providers may report `login_required` when browsers block third-party cookies, even if a provider session exists. Silent checks and iframe renewal may not work with every provider or browser configuration. Provider logout requires the provider's end-session endpoint and can fail independently of local session removal; the app reports such failures.

Run `npm test`, `npm run build`, and `npm run lint` for local checks. A real-provider sign-in and logout must be verified with your own registered client.

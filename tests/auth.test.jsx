// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useAuth } from 'react-oidc-context'
import Authentication from '../src/Authentication'
import Profile from '../src/Profile'
import { getOidcConfig, getSigninCallbackError, getSigninReturnUrl } from '../src/auth'

vi.mock('react-oidc-context', () => ({ useAuth: vi.fn() }))
const events = { addAccessTokenExpired: () => () => {} }
afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})

describe('OIDC configuration', () => {
  it('requires an issuer and client ID and rejects unsafe issuers', () => {
    expect(getOidcConfig('', 'client', 'http://localhost:5173/').error).toMatch(/VITE_OIDC_AUTHORITY/)
    expect(getOidcConfig('not a url', 'client', 'http://localhost:5173/').error).toMatch(/valid issuer/)
    expect(getOidcConfig('http://example.com', 'client', 'http://localhost:5173/').error).toMatch(/HTTPS/)
    expect(getOidcConfig('https://example.com?query=1', 'client', 'http://localhost:5173/').error).toMatch(/query/)
  })

  it('uses the app base for login and logout redirects', () => {
    const config = getOidcConfig('http://localhost:8080/realm', 'client', 'https://app.example/app/')
    expect(config.settings).toMatchObject({
      authority: 'http://localhost:8080/realm',
      client_id: 'client',
      redirect_uri: 'https://app.example/app/',
      silent_redirect_uri: 'https://app.example/app/silent-callback.html',
      post_logout_redirect_uri: 'https://app.example/app/?logout=1',
      response_type: 'code',
      scope: 'openid profile',
    })
  })

  it('rejects sign-in responses without state in either URL component', () => {
    expect(getSigninCallbackError('?error=access_denied', '')).toMatch(/missing state/)
    expect(getSigninCallbackError('', '#code=abc')).toMatch(/missing state/)
    expect(getSigninCallbackError('?code=abc&state=xyz', '')).toBeUndefined()
    expect(getSigninCallbackError('', '')).toBeUndefined()
  })

  it('only restores a same-origin path within the app base', () => {
    const appUrl = 'https://app.example/app/'
    expect(getSigninReturnUrl({ returnTo: '/app/profile?tab=details#section' }, appUrl))
      .toBe('https://app.example/app/profile?tab=details#section')
    expect(getSigninReturnUrl(undefined, appUrl)).toBe(appUrl)
    expect(() => getSigninReturnUrl({ returnTo: '//evil.example/' }, appUrl)).toThrow(/return path/)
    expect(() => getSigninReturnUrl({ returnTo: '/outside' }, appUrl)).toThrow(/return path/)
    expect(() => getSigninReturnUrl({ returnTo: 123 }, appUrl)).toThrow(/return path/)
  })
})

describe('authentication UI', () => {
  it('shows loading instead of a sign-in button while initializing', () => {
    vi.mocked(useAuth).mockReturnValue({ isLoading: true, events })
    render(<Authentication><Profile /></Authentication>)
    expect(screen.getByRole('status').textContent).toMatch(/Loading/)
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('starts sign-in when signed out', () => {
    const signinRedirect = vi.fn()
    vi.mocked(useAuth).mockReturnValue({ isLoading: false, isAuthenticated: false, signinRedirect, events })
    render(<Authentication><Profile /></Authentication>)
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(signinRedirect).toHaveBeenCalledWith({ state: { returnTo: '/' } })
  })

  it('shows available claims and starts provider logout with state', () => {
    const signoutRedirect = vi.fn()
    vi.mocked(useAuth).mockReturnValue({
      isLoading: false,
      isAuthenticated: true,
      user: { profile: { sub: 'user-123', name: 'Example User' } },
      signoutRedirect,
      events,
    })
    render(<Authentication><Profile /></Authentication>)
    expect(screen.getByText('Example User')).toBeTruthy()
    expect(screen.getByText('user-123')).toBeTruthy()
    expect(screen.queryByText('Email')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
    expect(signoutRedirect).toHaveBeenCalledWith({ state: {} })
  })

  it('updates the screen when an access token expires without a reload', () => {
    let expired = false
    let notifyExpiry
    vi.mocked(useAuth).mockReturnValue({
      isLoading: false,
      isAuthenticated: true,
      user: { profile: { sub: 'user-123' }, get expired() { return expired } },
      signinRedirect: vi.fn(),
      signoutRedirect: vi.fn(),
      events: { addAccessTokenExpired: (notify) => { notifyExpiry = notify; return () => {} } },
    })
    render(<Authentication><Profile /></Authentication>)
    expect(screen.getByText('Signed in')).toBeTruthy()
    act(() => { expired = true; notifyExpiry() })
    expect(screen.getByText(/session has expired/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Sign out' })).toBeTruthy()
  })

  it('shows logout failures without claiming provider sign-out succeeded', () => {
    vi.mocked(useAuth).mockReturnValue({
      isLoading: false,
      isAuthenticated: false,
      error: { source: 'signoutCallback', message: 'Logout failed' },
      signinRedirect: vi.fn(),
      events,
    })
    render(<Authentication><Profile /></Authentication>)
    expect(screen.getByRole('alert').textContent).toMatch(/may still be signed in at the provider/)
    expect(screen.getByRole('alert').textContent).toMatch(/Logout failed/)
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeTruthy()
  })

  it('shows sign-in callback errors', () => {
    vi.mocked(useAuth).mockReturnValue({
      isLoading: false,
      isAuthenticated: false,
      error: { source: 'signinCallback', message: 'Invalid state' },
      signinRedirect: vi.fn(),
      events,
    })
    render(<Authentication><Profile /></Authentication>)
    expect(screen.getByRole('alert').textContent).toMatch(/Authentication failed.*Invalid state/)
  })
})

// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { createMemoryHistory, createRouter, RouterProvider } from '@tanstack/react-router'
import { useAuth } from 'react-oidc-context'
import { routeTree } from '../src/routeTree.gen'

vi.mock('react-oidc-context', () => ({ useAuth: vi.fn() }))
const events = { addAccessTokenExpired: () => () => {} }

beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.resetAllMocks()
})

async function renderRoute(path) {
  const router = createRouter({ routeTree, history: createMemoryHistory({ initialEntries: [path] }) })
  await router.load()
  render(<RouterProvider router={router} />)
}

it('renders public pages without authentication', async () => {
  vi.mocked(useAuth).mockReturnValue({ isLoading: false, isAuthenticated: false, events })
  await renderRoute('/about')
  expect(await screen.findByRole('heading', { name: 'About' })).toBeTruthy()
})

it('shows a prompt instead of protected content while signed out', async () => {
  vi.mocked(useAuth).mockReturnValue({ isLoading: false, isAuthenticated: false, signinRedirect: vi.fn(), events })
  await renderRoute('/dashboard')
  expect(await screen.findByRole('button', { name: 'Sign in' })).toBeTruthy()
  expect(screen.queryByRole('heading', { name: 'Dashboard' })).toBeNull()
})

it.each([
  ['/dashboard', 'Dashboard'],
  ['/profile', 'Profile'],
])('renders %s when signed in', async (path, heading) => {
  vi.mocked(useAuth).mockReturnValue({
    isLoading: false,
    isAuthenticated: true,
    user: { profile: { sub: 'user-123' } },
    signoutRedirect: vi.fn(),
    events,
  })
  await renderRoute(path)
  expect(await screen.findByRole('heading', { name: heading })).toBeTruthy()
})

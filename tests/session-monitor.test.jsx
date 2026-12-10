// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import { ErrorResponse } from 'oidc-client-ts'
import { useAuth } from 'react-oidc-context'
import SessionMonitor from '../src/SessionMonitor'

vi.mock('react-oidc-context', () => ({ useAuth: vi.fn() }))

const interval = 6 * 60 * 1000
let manager
let auth
let onUserUnloaded

beforeEach(() => {
  vi.useFakeTimers()
  manager = { querySessionStatus: vi.fn() }
  auth = {
    isAuthenticated: true,
    user: { profile: { sub: 'user-123' } },
    removeUser: vi.fn().mockResolvedValue(undefined),
    events: { addUserUnloaded: (callback) => { onUserUnloaded = callback; return () => {} } },
  }
  vi.mocked(useAuth).mockImplementation(() => auth)
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.resetAllMocks()
})

function renderMonitor() {
  return render(<SessionMonitor manager={manager}><p>App</p></SessionMonitor>)
}

it('checks the provider every six minutes while signed in', async () => {
  manager.querySessionStatus.mockResolvedValue({ sub: 'user-123', session_state: 'session' })
  renderMonitor()
  await act(() => vi.advanceTimersByTimeAsync(interval - 1))
  expect(manager.querySessionStatus).not.toHaveBeenCalled()
  await act(() => vi.advanceTimersByTimeAsync(1))
  expect(manager.querySessionStatus).toHaveBeenCalledTimes(1)
  await act(() => vi.advanceTimersByTimeAsync(interval))
  expect(manager.querySessionStatus).toHaveBeenCalledTimes(2)
  expect(auth.removeUser).not.toHaveBeenCalled()
})

it.each([
  ['login required', () => Promise.reject(new ErrorResponse({ error: 'login_required' }))],
  ['another subject', () => Promise.resolve({ sub: 'other', session_state: 'session' })],
])('clears the local session when the provider reports %s', async (_description, result) => {
  manager.querySessionStatus.mockImplementation(result)
  renderMonitor()
  await act(() => vi.advanceTimersByTimeAsync(interval))
  expect(auth.removeUser).toHaveBeenCalledOnce()
})

it('warns without clearing the session when checks fail or are inconclusive, and recovers', async () => {
  manager.querySessionStatus
    .mockRejectedValueOnce(new Error('Network unavailable'))
    .mockResolvedValueOnce(null)
    .mockResolvedValueOnce({ sub: 'user-123', session_state: 'session' })
  renderMonitor()
  await act(() => vi.advanceTimersByTimeAsync(interval))
  expect(screen.getByRole('alert').textContent).toMatch(/Network unavailable/)
  await act(() => vi.advanceTimersByTimeAsync(interval))
  expect(screen.getByRole('alert').textContent).toMatch(/not return enough information/)
  await act(() => vi.advanceTimersByTimeAsync(interval))
  expect(screen.queryByRole('alert')).toBeNull()
  expect(auth.removeUser).not.toHaveBeenCalled()
})

it('reports renewal and local session removal failures', async () => {
  auth.error = { source: 'renewSilent', message: 'Renewal failed' }
  auth.removeUser.mockRejectedValue(new Error('Storage unavailable'))
  manager.querySessionStatus.mockRejectedValue(new ErrorResponse({ error: 'login_required' }))
  renderMonitor()
  expect(screen.getByRole('alert').textContent).toMatch(/Renewal failed/)
  await act(() => vi.advanceTimersByTimeAsync(interval))
  expect(screen.getByRole('alert').textContent).toMatch(/Could not clear the local session/)
})

it('does not overlap checks or apply results after sign-out', async () => {
  let resolveCheck
  manager.querySessionStatus.mockReturnValue(new Promise((resolve) => { resolveCheck = resolve }))
  const view = renderMonitor()
  await act(() => vi.advanceTimersByTimeAsync(interval * 2))
  expect(manager.querySessionStatus).toHaveBeenCalledTimes(1)
  auth.isAuthenticated = false
  view.rerender(<SessionMonitor manager={manager}><p>App</p></SessionMonitor>)
  await act(async () => { resolveCheck({ sub: 'other', session_state: 'session' }) })
  expect(auth.removeUser).not.toHaveBeenCalled()
  await act(() => vi.advanceTimersByTimeAsync(interval))
  expect(manager.querySessionStatus).toHaveBeenCalledTimes(1)
})

it('clears a stale check warning when the user signs out', async () => {
  manager.querySessionStatus.mockRejectedValue(new Error('Network unavailable'))
  const view = renderMonitor()
  await act(() => vi.advanceTimersByTimeAsync(interval))
  expect(screen.getByRole('alert').textContent).toMatch(/Network unavailable/)
  act(() => {
    onUserUnloaded()
    auth.isAuthenticated = false
    view.rerender(<SessionMonitor manager={manager}><p>App</p></SessionMonitor>)
  })
  auth.isAuthenticated = true
  view.rerender(<SessionMonitor manager={manager}><p>App</p></SessionMonitor>)
  expect(screen.queryByRole('alert')).toBeNull()
})

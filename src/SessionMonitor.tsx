import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { ErrorResponse, type UserManager } from 'oidc-client-ts'
import { useAuth } from 'react-oidc-context'

const checkInterval = 6 * 60 * 1000

function SessionMonitor({ manager, children }: { manager: UserManager, children: ReactNode }) {
  const auth = useAuth()
  const subject = auth.isAuthenticated ? auth.user?.profile.sub : undefined
  const removeUser = auth.removeUser
  const [warning, setWarning] = useState('')

  useEffect(() => auth.events.addUserUnloaded(() => setWarning('')), [auth.events])

  useEffect(() => {
    if (!subject) return

    let active = true
    let checking = false
    const clearSession = async () => {
      setWarning('')
      try {
        await removeUser()
      } catch (error) {
        if (active) setWarning(`Could not clear the local session: ${String(error)}`)
      }
    }
    const check = async () => {
      if (checking) return
      checking = true
      try {
        const session = await manager.querySessionStatus()
        if (!active) return
        if (!session) {
          setWarning('The provider did not return enough information to verify the session.')
        } else if (session.sub !== subject) {
          await clearSession()
        } else {
          setWarning('')
        }
      } catch (error) {
        if (!active) return
        if (error instanceof ErrorResponse && error.error === 'login_required') {
          await clearSession()
        } else {
          setWarning(`Could not check the provider session: ${String(error)}`)
        }
      } finally {
        checking = false
      }
    }

    const timer = window.setInterval(() => void check(), checkInterval)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [manager, removeUser, subject])

  const renewError = subject && auth.error?.source === 'renewSilent' ? auth.error.message : ''

  return (
    <>
      {subject && (warning || renewError) && (
        <div className="card error" role="alert">
          {warning && <p>{warning}</p>}
          {renewError && <p>Could not renew the session: {renewError}</p>}
        </div>
      )}
      {children}
    </>
  )
}

export default SessionMonitor

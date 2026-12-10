import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/_authenticated/dashboard')({
  component: Dashboard,
})

export function Dashboard() {
  return (
    <>
      <h2>Dashboard</h2>
      <p>This page is available when you are signed in.</p>
    </>
  )
}

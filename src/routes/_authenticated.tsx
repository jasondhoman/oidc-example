import { createFileRoute, Outlet } from '@tanstack/react-router'
import Authentication from '../Authentication'

export const Route = createFileRoute('/_authenticated')({
  component: AuthenticatedLayout,
})

export function AuthenticatedLayout() {
  return <Authentication><Outlet /></Authentication>
}

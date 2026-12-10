import { createFileRoute } from '@tanstack/react-router'
import Authentication from '../Authentication'
import Profile from '../Profile'

export const Route = createFileRoute('/_public/')({
  component: Home,
})

export function Home() {
  return (
    <>
      <h2>Home</h2>
      <p>This page is public.</p>
      <Authentication><Profile /></Authentication>
    </>
  )
}

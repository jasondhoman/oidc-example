import { createFileRoute } from '@tanstack/react-router'
import Profile from '../Profile'

export const Route = createFileRoute('/_authenticated/profile')({
  component: ProfilePage,
})

export function ProfilePage() {
  return (
    <>
      <h2>Profile</h2>
      <Profile />
    </>
  )
}

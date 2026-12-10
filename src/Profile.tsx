import { useAuth } from 'react-oidc-context'

function Profile() {
  const profile = useAuth().user?.profile

  if (!profile) return <p>Profile unavailable.</p>

  return (
    <dl>
      {profile.name && (
        <>
          <dt>Name</dt>
          <dd>{profile.name}</dd>
        </>
      )}
      {profile.preferred_username && (
        <>
          <dt>Username</dt>
          <dd>{profile.preferred_username}</dd>
        </>
      )}
      {profile.email && (
        <>
          <dt>Email</dt>
          <dd>{profile.email}</dd>
        </>
      )}
      <dt>Subject</dt>
      <dd>{profile.sub}</dd>
    </dl>
  )
}

export default Profile

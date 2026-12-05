import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { login } from '@shared/api'

// Demo accounts (synthetic): therapist1, orthodox1, muslim1, protestant1, catholic1, onestop1
// Password: mela-demo (or MELA_DEMO_PASSWORD on the server)
export default function Login() {
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  return (
    <main className="screen stack">
      <h1>Staff sign in</h1>
      <label className="field">
        Username
        <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" />
      </label>
      <label className="field">
        Password
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
      </label>
      {error && <p role="alert">{error}</p>}
      <button
        className="btn"
        onClick={async () => {
          try {
            const s = await login(username, password)
            navigate(s.staff.role === 'partner' ? '/partner' : '/queue', { replace: true })
          } catch {
            setError('Wrong username or password')
          }
        }}
      >
        Sign in
      </button>
    </main>
  )
}

import { FormEvent, useState, useTransition } from 'react'
import strings from '../i18n'
import { useAuth } from '../contexts/AuthContext'
import { APIError } from '../api/urls'

interface Props {
  onClose: () => void
}

export default function AuthModal({ onClose }: Props) {
  const { login, register } = useAuth()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    const action = mode === 'login' ? login : register
    startTransition(() => {
      action(email, password)
        .then(() => onClose())
        .catch((err) => {
          setError(err instanceof APIError ? err.code : 'internal_error')
        })
    })
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div style={{ background: 'white', padding: '1.5rem', borderRadius: '8px', width: '100%', maxWidth: 400 }}>
        <h2 style={{ marginTop: 0 }}>{mode === 'login' ? strings.auth.loginTitle : strings.auth.registerTitle}</h2>
        <p style={{ color: '#666' }}>{strings.auth.holdNotice}</p>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '0.25rem' }}>{strings.auth.email.label}</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={strings.auth.email.placeholder}
              required
              style={{ width: '100%', padding: '0.5rem', fontSize: '1rem', boxSizing: 'border-box' }}
            />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '0.25rem' }}>{strings.auth.password.label}</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={strings.auth.password.placeholder}
              required
              style={{ width: '100%', padding: '0.5rem', fontSize: '1rem', boxSizing: 'border-box' }}
            />
          </div>
          {error && (
            <p style={{ color: 'red', margin: 0 }}>
              {strings.error[error as keyof typeof strings.error] ?? strings.error.internal_error}
            </p>
          )}
          <button type="submit" disabled={isPending}>
            {mode === 'login' ? strings.auth.loginSubmit : strings.auth.registerSubmit}
          </button>
        </form>
        <button
          type="button"
          onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
          style={{ marginTop: '0.75rem', background: 'none', border: 'none', color: '#06c', cursor: 'pointer', padding: 0 }}
        >
          {mode === 'login' ? strings.auth.switchToRegister : strings.auth.switchToLogin}
        </button>
        <button
          type="button"
          onClick={onClose}
          style={{ marginTop: '0.75rem', display: 'block', background: 'none', border: 'none', color: '#666', cursor: 'pointer', padding: 0 }}
        >
          {strings.auth.cancel}
        </button>
      </div>
    </div>
  )
}

import strings from '../i18n'
import { useAuth } from '../contexts/AuthContext'

interface Props {
  onClose: () => void
}

export default function AuthModal({ onClose }: Props) {
  const { login, register } = useAuth()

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
        <h2 style={{ marginTop: 0 }}>{strings.auth.title}</h2>
        <p style={{ color: '#666' }}>{strings.auth.holdNotice}</p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <button type="button" onClick={login}>
            {strings.auth.login}
          </button>
          <button type="button" onClick={register}>
            {strings.auth.register}
          </button>
        </div>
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

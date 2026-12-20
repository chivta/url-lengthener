import strings from '../i18n'
import { useAuth } from '../contexts/AuthContext'

interface Props {
  title: string
  text: string
  onClose: () => void
}

export default function AuthModal({ title, text, onClose }: Props) {
  const { login, register } = useAuth()

  return (
    <div className="modal">
      <div className="modal__panel" role="dialog" aria-modal="true" aria-labelledby="auth-modal-title">
        <h2 id="auth-modal-title">{title}</h2>
        <p className="muted">{text}</p>
        <div className="modal__actions">
          <button type="button" className="btn" onClick={login}>
            {strings.auth.login}
          </button>
          <button type="button" className="btn btn--secondary" onClick={register}>
            {strings.auth.register}
          </button>
        </div>
        <button type="button" className="btn btn--ghost modal__cancel" onClick={onClose}>
          {strings.auth.cancel}
        </button>
      </div>
    </div>
  )
}

import { Link } from 'react-router-dom'
import strings from '../i18n'
import { useAuth } from '../contexts/AuthContext'

export default function Header() {
  const { user, logout } = useAuth()

  return (
    <header className="header">
      <div className="header__inner">
        <Link to="/" className="header__brand">{strings.app.title}</Link>
        {user && (
          <>
            <Link to="/my" className="header__link">{strings.header.myLinks}</Link>
            <button type="button" className="btn btn--secondary" onClick={logout}>{strings.header.logout}</button>
          </>
        )}
      </div>
    </header>
  )
}

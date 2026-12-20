import { Link } from 'react-router-dom'
import strings from '../i18n'
import { useAuth } from '../contexts/AuthContext'

export default function Header() {
  const { user, logout } = useAuth()

  return (
    <header style={{ display: 'flex', gap: '1rem', alignItems: 'center', padding: '1rem 2rem', borderBottom: '1px solid #ccc' }}>
      <Link to="/" style={{ marginRight: 'auto', fontWeight: 'bold' }}>{strings.app.title}</Link>
      {user && (
        <>
          <Link to="/my">{strings.header.myLinks}</Link>
          <button type="button" onClick={logout}>{strings.header.logout}</button>
        </>
      )}
    </header>
  )
}

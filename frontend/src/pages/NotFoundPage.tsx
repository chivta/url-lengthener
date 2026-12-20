import { Link } from 'react-router-dom'
import strings from '../i18n'

export default function NotFoundPage() {
  return (
    <main className="container center">
      <h1>{strings.notFound.title}</h1>
      <p className="muted">{strings.notFound.text}</p>
      <Link to="/">{strings.notFound.home}</Link>
    </main>
  )
}

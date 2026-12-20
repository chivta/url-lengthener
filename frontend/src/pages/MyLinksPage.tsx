import { useEffect, useState } from 'react'
import strings from '../i18n'
import { URLRecord, deleteURL, listURLs } from '../api/urls'
import { useAuth } from '../contexts/AuthContext'
import AuthModal from '../components/AuthModal'
import ShortURLQR from '../components/ShortURLQR'
import ExpandableText from '../components/ExpandableText'

const SLUG_PREVIEW_LENGTH = 40

export default function MyLinksPage() {
  const { user, loading } = useAuth()
  const [links, setLinks] = useState<URLRecord[]>([])
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null)
  const [qrSlug, setQrSlug] = useState<string | null>(null)

  useEffect(() => {
    if (!user) return
    listURLs().then(setLinks)
  }, [user])

  if (loading) return null
  if (!user) return <AuthModal title={strings.auth.myLinks.title} text={strings.auth.myLinks.text} onClose={() => window.location.assign('/')} />

  function shortURL(slug: string) {
    return `${window.location.origin}/${slug}`
  }

  function handleCopy(slug: string) {
    navigator.clipboard.writeText(shortURL(slug)).then(() => {
      setCopiedSlug(slug)
      setTimeout(() => setCopiedSlug(null), 2000)
    })
  }

  function handleDelete(slug: string) {
    if (!window.confirm(strings.myLinks.deleteConfirm)) return
    deleteURL(slug).then(() => setLinks((prev) => prev.filter((l) => l.slug !== slug)))
  }

  return (
    <main className="container container--wide">
      <h1>{strings.myLinks.title}</h1>
      {links.length === 0 && <p className="muted">{strings.myLinks.empty}</p>}
      <ul className="links">
        {links.map((l) => (
          <li key={l.slug} className="card">
            <ExpandableText
              text={l.slug.length > SLUG_PREVIEW_LENGTH ? `${l.slug.slice(0, SLUG_PREVIEW_LENGTH)}…` : l.slug}
              href={shortURL(l.slug)}
            />
            <div className="links__url muted">
              <ExpandableText text={l.original_url} />
            </div>
            <p className="muted small">
              {strings.myLinks.clicks}: {l.click_count} · {strings.myLinks.created}: {new Date(l.created_at).toLocaleDateString()}
            </p>
            <div className="actions">
              <button type="button" className="btn" onClick={() => handleCopy(l.slug)}>
                {copiedSlug === l.slug ? strings.result.copied : strings.result.copy}
              </button>
              <button type="button" className="btn btn--secondary" onClick={() => setQrSlug(qrSlug === l.slug ? null : l.slug)}>
                {strings.myLinks.qr}
              </button>
              <button type="button" className="btn btn--danger" onClick={() => handleDelete(l.slug)}>
                {strings.myLinks.delete}
              </button>
            </div>
            {qrSlug === l.slug && <ShortURLQR url={shortURL(l.slug)} />}
          </li>
        ))}
      </ul>
    </main>
  )
}

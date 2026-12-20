import { useEffect, useState } from 'react'
import strings from '../i18n'
import { URLRecord, deleteURL, listURLs } from '../api/urls'
import { useAuth } from '../contexts/AuthContext'
import AuthModal from '../components/AuthModal'
import ShortURLQR from '../components/ShortURLQR'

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
  if (!user) return <AuthModal onClose={() => window.location.assign('/')} />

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
    <main style={{ maxWidth: 800, margin: '0 auto', padding: '2rem' }}>
      <h1>{strings.myLinks.title}</h1>
      {links.length === 0 && <p>{strings.myLinks.empty}</p>}
      <ul style={{ listStyle: 'none', padding: 0, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {links.map((l) => (
          <li key={l.slug} style={{ padding: '1rem', border: '1px solid #ccc', borderRadius: '4px' }}>
            <a href={shortURL(l.slug)} target="_blank" rel="noopener noreferrer" style={{ wordBreak: 'break-all' }}>
              {l.slug.length > SLUG_PREVIEW_LENGTH ? `${l.slug.slice(0, SLUG_PREVIEW_LENGTH)}…` : l.slug}
            </a>
            <p style={{ margin: '0.5rem 0', wordBreak: 'break-all' }}>{l.original_url}</p>
            <p style={{ margin: '0 0 0.5rem', color: '#666' }}>
              {strings.myLinks.clicks}: {l.click_count} · {strings.myLinks.created}: {new Date(l.created_at).toLocaleDateString()}
            </p>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button type="button" onClick={() => handleCopy(l.slug)}>
                {copiedSlug === l.slug ? strings.result.copied : strings.result.copy}
              </button>
              <button type="button" onClick={() => setQrSlug(qrSlug === l.slug ? null : l.slug)}>
                {strings.myLinks.qr}
              </button>
              <button type="button" onClick={() => handleDelete(l.slug)}>
                {strings.myLinks.delete}
              </button>
            </div>
            {qrSlug === l.slug && <div style={{ marginTop: '0.5rem' }}><ShortURLQR url={shortURL(l.slug)} /></div>}
          </li>
        ))}
      </ul>
    </main>
  )
}

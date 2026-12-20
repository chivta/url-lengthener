import { useEffect } from 'react'
import { useParams } from 'react-router-dom'
import strings from '../i18n'

export default function RedirectPage() {
  const { slug } = useParams<{ slug: string }>()

  useEffect(() => {
    if (slug) window.location.replace(`/api/v1/r/${slug}`)
  }, [slug])

  return (
    <main style={{ maxWidth: 600, margin: '0 auto', padding: '2rem' }}>
      <p>{strings.redirect.loading}</p>
    </main>
  )
}

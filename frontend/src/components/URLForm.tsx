import React, { useEffect, useState, useTransition } from 'react'
import strings from '../i18n'
import { APIError, LengthenRequest, URLRecord, lengthenURL } from '../api/urls'
import { DEFAULT_SLUG_LENGTH } from '../constants/slug'
import { useAuth } from '../contexts/AuthContext'
import { clearPendingRequest, loadPendingRequest, savePendingRequest } from '../lib/pendingRequest'
import SlugLengthSlider from './SlugLengthSlider'
import MessengerFitList from './MessengerFitList'
import AuthModal from './AuthModal'

interface Props {
  onResult: (record: URLRecord) => void
}

export default function URLForm({ onResult }: Props) {
  const { user } = useAuth()
  const [url, setUrl] = useState('')
  const [slugLength, setSlugLength] = useState(DEFAULT_SLUG_LENGTH)
  const [error, setError] = useState<string | null>(null)
  const [showAuthModal, setShowAuthModal] = useState(false)
  const [isPending, startTransition] = useTransition()

  // A lengthener can't hand back something shorter than what you put in.
  const slugFloor = Math.max(url.length, 1)
  const effectiveSlugLength = Math.max(slugLength, slugFloor)

  function submitLengthen(req: LengthenRequest) {
    startTransition(() => {
      lengthenURL(req)
        .then(onResult)
        .catch((err) => {
          if (err instanceof APIError) {
            setError(err.code)
          } else {
            setError('internal_error')
          }
        })
    })
  }

  // Once login/register completes, replay whatever was pending instead of
  // making the user re-paste the URL they already typed.
  useEffect(() => {
    if (!user) return
    const pending = loadPendingRequest()
    if (!pending) return
    clearPendingRequest()
    submitLengthen(pending)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    const req: LengthenRequest = { url, slug_length: effectiveSlugLength }
    if (!user) {
      savePendingRequest(req)
      setShowAuthModal(true)
      return
    }
    submitLengthen(req)
  }

  return (
    <>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div>
          <label style={{ display: 'block', marginBottom: '0.25rem' }}>{strings.form.url.label}</label>
          <input
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder={strings.form.url.placeholder}
            required
            style={{ width: '100%', padding: '0.5rem', fontSize: '1rem', boxSizing: 'border-box' }}
          />
        </div>
        {url && (
          <>
            <SlugLengthSlider value={effectiveSlugLength} minLength={slugFloor} onChange={setSlugLength} />
            <MessengerFitList slugLength={effectiveSlugLength} />
          </>
        )}
        {error && (
          <p style={{ color: 'red', margin: 0 }}>
            {strings.error[error as keyof typeof strings.error] ?? strings.error.internal_error}
          </p>
        )}
        {url && (
          <button type="submit" disabled={isPending}>
            {strings.form.submit}
          </button>
        )}
      </form>
      {showAuthModal && <AuthModal onClose={() => setShowAuthModal(false)} />}
    </>
  )
}

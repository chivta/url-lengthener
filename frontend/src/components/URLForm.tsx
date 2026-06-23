import React, { useState, useTransition } from 'react'
import strings from '../i18n'
import { APIError, LengthenRequest, URLRecord, lengthenURL } from '../api/urls'
import { DEFAULT_SLUG_LENGTH } from '../constants/slug'
import SlugLengthSlider from './SlugLengthSlider'
import MessengerFitList from './MessengerFitList'

interface Props {
  onResult: (record: URLRecord) => void
}

export default function URLForm({ onResult }: Props) {
  const [url, setUrl] = useState('')
  const [customSlug, setCustomSlug] = useState('')
  const [slugLength, setSlugLength] = useState(DEFAULT_SLUG_LENGTH)
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  // A lengthener can't hand back something shorter than what you put in.
  const slugFloor = Math.max(url.length, 1)
  const effectiveSlugLength = Math.max(slugLength, slugFloor)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    const req: LengthenRequest = {
      url,
      custom_slug: customSlug || undefined,
      slug_length: customSlug ? undefined : effectiveSlugLength,
    }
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

  return (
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
          <div>
            <label style={{ display: 'block', marginBottom: '0.25rem' }}>{strings.form.customSlug.label}</label>
            <input
              type="text"
              value={customSlug}
              onChange={(e) => setCustomSlug(e.target.value)}
              placeholder={strings.form.customSlug.placeholder}
              style={{ width: '100%', padding: '0.5rem', fontSize: '1rem', boxSizing: 'border-box' }}
            />
          </div>
          <SlugLengthSlider
            value={effectiveSlugLength}
            minLength={slugFloor}
            onChange={setSlugLength}
            disabled={!!customSlug}
          />
          <MessengerFitList slugLength={customSlug ? customSlug.length : effectiveSlugLength} />
        </>
      )}
      {error && (
        <p style={{ color: 'red', margin: 0 }}>
          {strings.error[error as keyof typeof strings.error] ?? strings.error.internal_error}
        </p>
      )}
      <button type="submit" disabled={isPending}>
        {strings.form.submit}
      </button>
    </form>
  )
}

import { useState } from 'react'
import strings from '../i18n'
import { URLRecord } from '../api/urls'
import ShortURLQR from './ShortURLQR'
import ExpandableText from './ExpandableText'

interface Props {
  record: URLRecord
  baseURL?: string
}

export default function ResultCard({ record, baseURL = window.location.origin }: Props) {
  const [copied, setCopied] = useState(false)
  const longURL = `${baseURL}/${record.slug}`

  function handleCopy() {
    navigator.clipboard.writeText(longURL).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  return (
    <div className="card">
      <p className="card__title">{strings.result.longUrl}</p>
      <ExpandableText text={longURL} href={longURL} />
      <div className="actions">
        <button onClick={handleCopy} type="button" className="btn">
          {copied ? strings.result.copied : strings.result.copy}
        </button>
      </div>
      <ShortURLQR url={longURL} />
    </div>
  )
}

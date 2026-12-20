import { useState } from 'react'
import strings from '../i18n'

const CLAMP_THRESHOLD = 160

interface Props {
  text: string
  href?: string
}

export default function ExpandableText({ text, href }: Props) {
  const [expanded, setExpanded] = useState(false)
  const className = `break${expanded || text.length <= CLAMP_THRESHOLD ? '' : ' clamp'}`

  return (
    <div>
      {href ? (
        <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
          {text}
        </a>
      ) : (
        <span className={className}>{text}</span>
      )}
      {text.length > CLAMP_THRESHOLD && (
        <div>
          <button type="button" className="btn--link" onClick={() => setExpanded(!expanded)}>
            {expanded ? strings.result.collapse : strings.result.expand}
          </button>
        </div>
      )}
    </div>
  )
}

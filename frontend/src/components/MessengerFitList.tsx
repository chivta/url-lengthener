import strings from '../i18n'
import { evaluateMessengerFit } from '../constants/messengerLimits'
import { PRODUCTION_BASE_URL } from '../constants/slug'

interface Props {
  slugLength: number
}

const STATUS_ICON: Record<string, string> = {
  fits: '✓',
  splits: '⚠',
  rejected: '✗',
  unaffected: '➖',
}

const GROUPS = ['rejected', 'splits'] as const

export default function MessengerFitList({ slugLength }: Props) {
  const totalLength = PRODUCTION_BASE_URL.length + slugLength
  const results = evaluateMessengerFit(totalLength).filter((r) => r.status === 'rejected' || r.status === 'splits')

  return (
    <div className="fit">
      <p className="fit__heading">{strings.messengerFit.heading}</p>
      <p className="muted small">{strings.messengerFit.totalLength(totalLength)}</p>
      {results.length === 0 ? (
        <p className="muted">{strings.messengerFit.allFit}</p>
      ) : (
        GROUPS.map((status) => {
          const group = results.filter((r) => r.status === status)
          if (group.length === 0) return null
          return (
            <div key={status} className="fit__group">
              <span className={`badge badge--${status}`}>
                {STATUS_ICON[status]} {strings.messengerFit.status[status]}
              </span>
              <ul className="fit__items">
                {group.map((r) => (
                  <li key={r.id} className="fit__item">
                    {r.platform} — {r.context}
                  </li>
                ))}
              </ul>
            </div>
          )
        })
      )}
    </div>
  )
}

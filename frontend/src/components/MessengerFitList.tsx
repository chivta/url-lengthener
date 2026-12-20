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

export default function MessengerFitList({ slugLength }: Props) {
  const totalLength = PRODUCTION_BASE_URL.length + slugLength
  const results = evaluateMessengerFit(totalLength).filter((r) => r.status === 'rejected' || r.status === 'splits')

  return (
    <div>
      <p style={{ fontWeight: 'bold', margin: '0 0 0.25rem' }}>{strings.messengerFit.heading}</p>
      <p style={{ margin: '0 0 0.5rem', color: '#666' }}>{strings.messengerFit.totalLength(totalLength)}</p>
      {results.length === 0 ? (
        <p style={{ margin: 0, color: '#666' }}>{strings.messengerFit.allFit}</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          {results.map((r) => (
            <li key={r.id}>
              {STATUS_ICON[r.status]} {r.platform} — {r.context}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

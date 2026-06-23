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
  const results = evaluateMessengerFit(totalLength)

  return (
    <div>
      <p style={{ fontWeight: 'bold', margin: '0 0 0.25rem' }}>{strings.messengerFit.heading}</p>
      <p style={{ margin: '0 0 0.5rem', color: '#666' }}>{strings.messengerFit.totalLength(totalLength)}</p>
      <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
        {results.map((r) => (
          <li key={r.id} style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
            <span>{STATUS_ICON[r.status]} {r.platform} — {r.context}</span>
            <span style={{ color: '#666' }}>{strings.messengerFit[r.status]}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

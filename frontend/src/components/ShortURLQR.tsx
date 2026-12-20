import { QRCodeSVG } from 'qrcode.react'
import strings from '../i18n'
import { QR_MAX_BYTES } from '../constants/qr'

interface Props {
  url: string
}

export default function ShortURLQR({ url }: Props) {
  const bytes = new TextEncoder().encode(url).length
  if (bytes > QR_MAX_BYTES) {
    return <p style={{ margin: 0, color: '#666' }}>{strings.qr.tooLong(bytes)}</p>
  }
  return <QRCodeSVG value={url} level="L" />
}

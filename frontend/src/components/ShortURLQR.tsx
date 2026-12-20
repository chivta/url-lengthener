import { QRCodeSVG } from 'qrcode.react'
import strings from '../i18n'
import { QR_MAX_BYTES } from '../constants/qr'

interface Props {
  url: string
}

export default function ShortURLQR({ url }: Props) {
  const bytes = new TextEncoder().encode(url).length
  if (bytes > QR_MAX_BYTES) {
    return <p className="muted small qr qr--note">{strings.qr.tooLong(bytes)}</p>
  }
  return (
    <div className="qr">
      <QRCodeSVG value={url} level="L" />
    </div>
  )
}

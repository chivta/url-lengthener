import { ChangeEvent, useState } from 'react'
import strings from '../i18n'
import { MAX_SLUG_LENGTH } from '../constants/slug'

interface Props {
  value: number
  minLength: number
  onChange: (length: number) => void
  disabled?: boolean
}

export default function SlugLengthSlider({ value, minLength, onChange, disabled }: Props) {
  const [showTooShortMessage, setShowTooShortMessage] = useState(false)

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const requested = Number(e.target.value)
    if (requested < minLength) {
      setShowTooShortMessage(true)
      onChange(minLength)
      return
    }
    setShowTooShortMessage(false)
    onChange(requested)
  }

  return (
    <div>
      <label style={{ display: 'block', marginBottom: '0.25rem' }}>
        {strings.form.slugLength.label}: {value}
      </label>
      <input
        type="range"
        min={1}
        max={MAX_SLUG_LENGTH}
        value={value}
        disabled={disabled}
        onChange={handleChange}
        style={{ width: '100%' }}
      />
      <p style={{ fontSize: '0.85rem', color: '#666', margin: '0.25rem 0 0' }}>
        {strings.form.slugLength.help}
      </p>
      {showTooShortMessage && (
        <p style={{ color: 'red', margin: '0.25rem 0 0' }}>{strings.form.slugLength.tooShort(minLength)}</p>
      )}
    </div>
  )
}

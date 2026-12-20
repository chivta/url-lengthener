import { ChangeEvent, useState } from 'react'
import strings from '../i18n'
import { MAX_SLUG_LENGTH } from '../constants/slug'

interface Props {
  value: number
  minLength: number
  onChange: (length: number) => void
}

export default function SlugLengthSlider({ value, minLength, onChange }: Props) {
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
    <div className="field">
      <label htmlFor="slug-length" className="field__label">
        {strings.form.slugLength.label}: {value}
      </label>
      <input
        id="slug-length"
        type="range"
        min={1}
        max={MAX_SLUG_LENGTH}
        value={value}
        onChange={handleChange}
        className="range"
      />
      <p className="muted small">
        {strings.form.slugLength.help}
      </p>
      {showTooShortMessage && (
        <p className="error">{strings.form.slugLength.tooShort(minLength)}</p>
      )}
    </div>
  )
}

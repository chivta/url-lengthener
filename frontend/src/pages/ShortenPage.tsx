import { useState } from 'react'
import strings from '../i18n'
import URLForm from '../components/URLForm'
import ResultCard from '../components/ResultCard'
import { URLRecord } from '../api/urls'

export default function LengthenPage() {
  const [result, setResult] = useState<URLRecord | null>(null)

  return (
    <main className="container">
      <h1>{strings.app.title}</h1>
      <div className="stack">
        <URLForm onResult={setResult} />
        {result && <ResultCard record={result} />}
      </div>
    </main>
  )
}

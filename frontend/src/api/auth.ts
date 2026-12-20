import { APIError, bearerHeaders } from './urls'

const base = (import.meta.env.VITE_API_BASE_URL as string) || ''

export interface User {
  id: string
  email: string
  created_at: string
}

export async function me(): Promise<User> {
  const res = await fetch(`${base}/api/v1/auth/me`, { headers: await bearerHeaders() })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new APIError(res.status, (body as { code?: string }).code ?? 'internal_error')
  }
  return res.json()
}

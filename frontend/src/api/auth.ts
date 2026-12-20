import { APIError } from './urls'

const base = (import.meta.env.VITE_API_BASE_URL as string) || ''

export interface User {
  id: string
  email: string
  created_at: string
}

async function parseUserOrThrow(res: Response): Promise<User> {
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new APIError(res.status, (body as { code?: string }).code ?? 'internal_error')
  }
  return res.json()
}

export async function register(email: string, password: string): Promise<User> {
  const res = await fetch(`${base}/api/v1/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  return parseUserOrThrow(res)
}

export async function login(email: string, password: string): Promise<User> {
  const res = await fetch(`${base}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  return parseUserOrThrow(res)
}

export async function logout(): Promise<void> {
  await fetch(`${base}/api/v1/auth/logout`, { method: 'POST' })
}

export async function me(): Promise<User> {
  const res = await fetch(`${base}/api/v1/auth/me`)
  return parseUserOrThrow(res)
}

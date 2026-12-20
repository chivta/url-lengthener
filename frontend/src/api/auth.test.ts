import { describe, it, expect, vi, afterEach } from 'vitest'
import { register, login, me, logout } from './auth'
import { APIError } from './urls'

function mockFetch(status: number, body: unknown) {
  return vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  })
}

describe('register', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('returns a User on 201', async () => {
    const user = { id: '1', email: 'user@example.com', created_at: '' }
    vi.stubGlobal('fetch', mockFetch(201, user))
    const result = await register('user@example.com', 'password123')
    expect(result.email).toBe('user@example.com')
  })

  it('throws APIError with code on 409', async () => {
    vi.stubGlobal('fetch', mockFetch(409, { code: 'email_taken' }))
    await expect(register('user@example.com', 'password123')).rejects.toBeInstanceOf(APIError)
  })
})

describe('login', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('returns a User on 200', async () => {
    const user = { id: '1', email: 'user@example.com', created_at: '' }
    vi.stubGlobal('fetch', mockFetch(200, user))
    const result = await login('user@example.com', 'password123')
    expect(result.id).toBe('1')
  })

  it('throws APIError with code on 401', async () => {
    vi.stubGlobal('fetch', mockFetch(401, { code: 'invalid_credentials' }))
    try {
      await login('user@example.com', 'wrong')
    } catch (e) {
      expect(e).toBeInstanceOf(APIError)
      expect((e as APIError).code).toBe('invalid_credentials')
    }
  })
})

describe('me', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('returns a User on 200', async () => {
    const user = { id: '1', email: 'user@example.com', created_at: '' }
    vi.stubGlobal('fetch', mockFetch(200, user))
    const result = await me()
    expect(result.email).toBe('user@example.com')
  })

  it('throws APIError on 401 when not logged in', async () => {
    vi.stubGlobal('fetch', mockFetch(401, { code: 'unauthorized' }))
    await expect(me()).rejects.toBeInstanceOf(APIError)
  })
})

describe('logout', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('calls the logout endpoint', async () => {
    const fetchMock = mockFetch(204, {})
    vi.stubGlobal('fetch', fetchMock)
    await logout()
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('/api/v1/auth/logout'), expect.objectContaining({ method: 'POST' }))
  })
})

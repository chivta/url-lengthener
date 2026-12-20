import { describe, it, expect, vi, afterEach } from 'vitest'
import { me } from './auth'
import { APIError } from './urls'
import { auth } from '../lib/zitadelAuth'

function mockFetch(status: number, body: unknown) {
  return vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  })
}

describe('me', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('returns a User on 200 and sends the bearer token', async () => {
    const user = { id: '1', email: 'user@example.com', created_at: '' }
    const fetchMock = mockFetch(200, user)
    vi.stubGlobal('fetch', fetchMock)
    vi.spyOn(auth, 'accessToken').mockResolvedValue('tok')
    const result = await me()
    expect(result.email).toBe('user@example.com')
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/v1/auth/me'),
      expect.objectContaining({ headers: { Authorization: 'Bearer tok' } }),
    )
  })

  it('throws APIError on 401 when not logged in', async () => {
    vi.stubGlobal('fetch', mockFetch(401, { code: 'unauthorized' }))
    await expect(me()).rejects.toBeInstanceOf(APIError)
  })
})

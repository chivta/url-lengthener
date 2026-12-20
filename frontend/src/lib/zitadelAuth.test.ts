import { describe, it, expect } from 'vitest'
import { ZitadelAuth } from './zitadelAuth'
import {
  ZITADEL_CLIENT_ID,
  ZITADEL_ISSUER,
  ZITADEL_POST_LOGOUT_REDIRECT_URI,
  ZITADEL_REDIRECT_URI,
  ZITADEL_SCOPES,
} from '../constants/auth'

class MemoryStorage {
  values = new Map<string, string>()
  getItem(key: string) {
    return this.values.get(key) ?? null
  }
  setItem(key: string, value: string) {
    this.values.set(key, value)
  }
  removeItem(key: string) {
    this.values.delete(key)
  }
}

function browser(search = '') {
  const assigned: string[] = []
  const replaced: string[] = []
  const location = { search, pathname: '/auth/callback', assign: (url: string) => assigned.push(url) } as unknown as Location
  const history = {
    replaceState: (_state: unknown, _title: string, url?: string | URL | null) => replaced.push(String(url)),
  } as unknown as History
  return { location, history, assigned, replaced }
}

const fixedRandom = (size: number) => new Uint8Array(size).fill(size === 32 ? 3 : 7)
const fixedDigest = async () => new Uint8Array(32).buffer

describe('ZitadelAuth', () => {
  it('signIn redirects to Zitadel with PKCE and the project audience scope', async () => {
    const storage = new MemoryStorage()
    const page = browser()
    const auth = new ZitadelAuth({
      storage: storage as unknown as Storage,
      location: page.location,
      history: page.history,
      randomBytes: fixedRandom,
      digest: fixedDigest,
    })
    await auth.signIn()
    const url = new URL(page.assigned[0])
    expect(`${url.origin}${url.pathname}`).toBe(`${ZITADEL_ISSUER}/oauth/v2/authorize`)
    expect(url.searchParams.get('client_id')).toBe(ZITADEL_CLIENT_ID)
    expect(url.searchParams.get('redirect_uri')).toBe(ZITADEL_REDIRECT_URI)
    expect(url.searchParams.get('scope')).toBe(ZITADEL_SCOPES.join(' '))
    expect(url.searchParams.get('code_challenge_method')).toBe('S256')
    expect(url.searchParams.get('state')).toBe(storage.getItem('pkce_state'))
    expect(url.searchParams.get('prompt')).toBeNull()
  })

  it('signIn(true) asks Zitadel to create an account', async () => {
    const page = browser()
    const auth = new ZitadelAuth({
      storage: new MemoryStorage() as unknown as Storage,
      location: page.location,
      history: page.history,
      randomBytes: fixedRandom,
      digest: fixedDigest,
    })
    await auth.signIn(true)
    expect(new URL(page.assigned[0]).searchParams.get('prompt')).toBe('create')
  })

  it('handleCallback exchanges a matching code and strips it from the URL', async () => {
    const storage = new MemoryStorage()
    storage.setItem('pkce_verifier', 'verifier')
    storage.setItem('pkce_state', 'state')
    const page = browser('?code=abc&state=state')
    const requests: Request[] = []
    const auth = new ZitadelAuth({
      storage: storage as unknown as Storage,
      location: page.location,
      history: page.history,
      clock: () => 10_000,
      fetcher: async (input, init) => {
        requests.push(new Request(input, init))
        return Response.json({ access_token: 'access', refresh_token: 'refresh', expires_in: 3600 })
      },
    })
    expect(await auth.handleCallback()).toBe(true)
    expect(requests).toHaveLength(1)
    expect(new URLSearchParams(await requests[0].text()).get('code_verifier')).toBe('verifier')
    expect(page.replaced).toEqual(['/auth/callback'])
    expect(storage.getItem('access_token')).toBe('access')
    expect(storage.getItem('pkce_state')).toBeNull()
    expect(await auth.accessToken()).toBe('access')
  })

  it('mismatched state never contacts Zitadel', async () => {
    const storage = new MemoryStorage()
    storage.setItem('pkce_verifier', 'verifier')
    storage.setItem('pkce_state', 'expected')
    const page = browser('?code=abc&state=other')
    let requests = 0
    const auth = new ZitadelAuth({
      storage: storage as unknown as Storage,
      location: page.location,
      history: page.history,
      fetcher: async () => {
        requests++
        return Response.json({})
      },
    })
    expect(await auth.handleCallback()).toBe(false)
    expect(requests).toBe(0)
  })

  it('parallel accessToken calls share one refresh request', async () => {
    const storage = new MemoryStorage()
    storage.setItem('access_token', 'old')
    storage.setItem('refresh_token', 'refresh')
    storage.setItem('access_token_expires_at', '1000')
    let requests = 0
    const auth = new ZitadelAuth({
      storage: storage as unknown as Storage,
      clock: () => 10_000,
      fetcher: async () => {
        requests++
        await new Promise((resolve) => setTimeout(resolve, 5))
        return Response.json({ access_token: 'new', expires_in: 3600 })
      },
    })
    expect(await Promise.all([auth.accessToken(), auth.accessToken()])).toEqual(['new', 'new'])
    expect(requests).toBe(1)
    expect(storage.getItem('refresh_token')).toBe('refresh')
  })

  it('signOut clears tokens and ends the Zitadel session', () => {
    const storage = new MemoryStorage()
    storage.setItem('access_token', 'old')
    const page = browser()
    const auth = new ZitadelAuth({ storage: storage as unknown as Storage, location: page.location, history: page.history })
    auth.signOut()
    expect(storage.getItem('access_token')).toBeNull()
    const url = new URL(page.assigned[0])
    expect(url.pathname).toBe('/oidc/v1/end_session')
    expect(url.searchParams.get('post_logout_redirect_uri')).toBe(ZITADEL_POST_LOGOUT_REDIRECT_URI)
  })
})

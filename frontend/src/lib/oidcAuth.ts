import {
  OIDC_AUTHORIZE_URL,
  OIDC_CLIENT_ID,
  OIDC_END_SESSION_URL,
  OIDC_POST_LOGOUT_REDIRECT_URI,
  OIDC_REDIRECT_URI,
  OIDC_SCOPES,
  OIDC_TOKEN_URL,
} from '../constants/auth'

const VERIFIER_KEY = 'pkce_verifier'
const STATE_KEY = 'pkce_state'
const RETURN_PATH_KEY = 'return_path'
const DEFAULT_RETURN_PATH = '/'
const ACCESS_TOKEN_KEY = 'access_token'
const REFRESH_TOKEN_KEY = 'refresh_token'
const ID_TOKEN_KEY = 'id_token'
const EXPIRES_AT_KEY = 'access_token_expires_at'
const REFRESH_MARGIN_MS = 60_000
const INVALID_GRANT = 'invalid_grant'
const VERIFIER_BYTES = 32
const STATE_BYTES = 16

export function saveReturnPath(): void {
  sessionStorage.setItem(RETURN_PATH_KEY, window.location.pathname + window.location.search)
}

export function consumeReturnPath(): string {
  const path = sessionStorage.getItem(RETURN_PATH_KEY)
  sessionStorage.removeItem(RETURN_PATH_KEY)
  return path ?? DEFAULT_RETURN_PATH
}

export class TokenException extends Error {
  readonly error?: string
  constructor(error?: string) {
    super(`TokenException: ${error ?? ''}`)
    this.error = error
  }
}

interface Tokens {
  access: string
  refresh?: string
  idToken?: string
  expiresAt: number
}

interface AuthOptions {
  storage?: Storage
  location?: Location
  history?: History
  fetcher?: typeof fetch
  clock?: () => number
  randomBytes?: (size: number) => Uint8Array
  digest?: (value: string) => Promise<ArrayBuffer>
}

function base64Url(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function secureRandom(size: number): Uint8Array {
  const bytes = new Uint8Array(size)
  globalThis.crypto.getRandomValues(bytes)
  return bytes
}

async function sha256(value: string): Promise<ArrayBuffer> {
  return globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
}

export class OidcAuth {
  private readonly storage: Storage
  private readonly location: Location
  private readonly history: History
  private readonly fetcher: typeof fetch
  private readonly clock: () => number
  private readonly randomBytes: (size: number) => Uint8Array
  private readonly digest: (value: string) => Promise<ArrayBuffer>
  private access?: string
  private refresh?: string
  private idToken?: string
  private expiresAt?: number
  private refreshing?: Promise<string | null>

  constructor(options: AuthOptions = {}) {
    this.storage = options.storage ?? window.localStorage
    this.location = options.location ?? window.location
    this.history = options.history ?? window.history
    this.fetcher = options.fetcher ?? fetch.bind(globalThis)
    this.clock = options.clock ?? Date.now
    this.randomBytes = options.randomBytes ?? secureRandom
    this.digest = options.digest ?? sha256
    this.load()
  }

  async signIn(): Promise<void> {
    const verifier = base64Url(this.randomBytes(VERIFIER_BYTES))
    const state = base64Url(this.randomBytes(STATE_BYTES))
    this.storage.setItem(VERIFIER_KEY, verifier)
    this.storage.setItem(STATE_KEY, state)
    const query = new URLSearchParams({
      response_type: 'code',
      client_id: OIDC_CLIENT_ID,
      redirect_uri: OIDC_REDIRECT_URI,
      scope: OIDC_SCOPES.join(' '),
      code_challenge: base64Url(new Uint8Array(await this.digest(verifier))),
      code_challenge_method: 'S256',
      state,
    })
    this.location.assign(`${OIDC_AUTHORIZE_URL}?${query.toString()}`)
  }

  // Exchanges the code in the callback URL.
  async handleCallback(): Promise<boolean> {
    const params = new URLSearchParams(this.location.search)
    const code = params.get('code')
    const verifier = this.storage.getItem(VERIFIER_KEY)
    const expectedState = this.storage.getItem(STATE_KEY)
    this.storage.removeItem(VERIFIER_KEY)
    this.storage.removeItem(STATE_KEY)
    this.history.replaceState(null, '', this.location.pathname)
    if (!code || !verifier || !expectedState || params.get('state') !== expectedState) return false
    try {
      const tokens = await this.postToken({
        grant_type: 'authorization_code',
        code,
        redirect_uri: OIDC_REDIRECT_URI,
        client_id: OIDC_CLIENT_ID,
        code_verifier: verifier,
      })
      this.save(tokens)
      return true
    } catch (error) {
      if (error instanceof TokenException) return false
      throw error
    }
  }

  async accessToken(): Promise<string | null> {
    if (!this.access || this.expiresAt === undefined || this.clock() + REFRESH_MARGIN_MS < this.expiresAt) {
      return this.access ?? null
    }
    return (this.refreshing ??= this.refreshToken().finally(() => {
      this.refreshing = undefined
    }))
  }

  signOut(): void {
    const idToken = this.idToken!
    this.save({})
    const query = new URLSearchParams({
      id_token_hint: idToken,
      post_logout_redirect_uri: OIDC_POST_LOGOUT_REDIRECT_URI,
    })
    this.location.assign(`${OIDC_END_SESSION_URL}?${query.toString()}`)
  }

  private load(): void {
    this.access = this.storage.getItem(ACCESS_TOKEN_KEY) ?? undefined
    this.refresh = this.storage.getItem(REFRESH_TOKEN_KEY) ?? undefined
    this.idToken = this.storage.getItem(ID_TOKEN_KEY) ?? undefined
    const expiry = this.storage.getItem(EXPIRES_AT_KEY)
    this.expiresAt = expiry === null ? undefined : Number(expiry)
  }

  private async refreshToken(): Promise<string | null> {
    const oldRefresh = this.refresh
    if (!oldRefresh) {
      this.save({})
      return null
    }
    try {
      const tokens = await this.postToken({
        grant_type: 'refresh_token',
        refresh_token: oldRefresh,
        client_id: OIDC_CLIENT_ID,
      })
      this.save({ ...tokens, refresh: tokens.refresh ?? oldRefresh })
      return this.access ?? null
    } catch (error) {
      if (!(error instanceof TokenException) || error.error !== INVALID_GRANT) throw error
      // Another tab may have rotated the refresh token first.
      if (this.storage.getItem(REFRESH_TOKEN_KEY) !== oldRefresh) {
        this.load()
        return this.access ?? null
      }
      this.save({})
      return null
    }
  }

  private async postToken(body: Record<string, string>): Promise<Tokens> {
    const response = await this.fetcher(OIDC_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams(body).toString(),
    })
    const json = (await response.json()) as {
      access_token?: string
      refresh_token?: string
      id_token?: string
      expires_in?: number
      error?: string
    }
    if (!response.ok) throw new TokenException(json.error)
    return {
      access: json.access_token!,
      refresh: json.refresh_token,
      idToken: json.id_token,
      expiresAt: this.clock() + (json.expires_in ?? 0) * 1000,
    }
  }

  private save(tokens: Partial<Tokens>): void {
    this.access = tokens.access
    this.refresh = tokens.refresh
    this.idToken = tokens.idToken
    this.expiresAt = tokens.expiresAt
    this.write(ACCESS_TOKEN_KEY, tokens.access)
    this.write(REFRESH_TOKEN_KEY, tokens.refresh)
    this.write(ID_TOKEN_KEY, tokens.idToken)
    this.write(EXPIRES_AT_KEY, tokens.expiresAt?.toString())
  }

  private write(key: string, value?: string): void {
    if (value === undefined) this.storage.removeItem(key)
    else this.storage.setItem(key, value)
  }
}

export const auth = new OidcAuth()

export const OIDC_AUTHORIZE_URL = 'https://auth.chivtar.dev/application/o/authorize/'
export const OIDC_TOKEN_URL = 'https://auth.chivtar.dev/application/o/token/'
export const OIDC_END_SESSION_URL = 'https://auth.chivtar.dev/application/o/url-lengthener/end-session/'
export const OIDC_CLIENT_ID = 'url-lengthener'
export const OIDC_SCOPES = ['openid', 'profile', 'email', 'offline_access']
export const AUTH_CALLBACK_PATH = '/auth/callback'
export const OIDC_REDIRECT_URI = `${window.location.origin}${AUTH_CALLBACK_PATH}`
export const OIDC_POST_LOGOUT_REDIRECT_URI = `${window.location.origin}/`

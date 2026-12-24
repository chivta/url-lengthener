export const OIDC_ISSUER = 'https://auth.chivtar.dev'
export const OIDC_CLIENT_ID = import.meta.env.VITE_OIDC_CLIENT_ID as string
export const OIDC_PROJECT_ID = import.meta.env.VITE_OIDC_PROJECT_ID as string
export const OIDC_SCOPES = [
  'openid',
  'profile',
  'email',
  'offline_access',
  `urn:zitadel:iam:org:project:id:${OIDC_PROJECT_ID}:aud`,
]
export const AUTH_CALLBACK_PATH = '/auth/callback'
export const OIDC_REDIRECT_URI = `${window.location.origin}${AUTH_CALLBACK_PATH}`
export const OIDC_POST_LOGOUT_REDIRECT_URI = `${window.location.origin}/`

export const ZITADEL_ISSUER = 'https://auth.chivtar.dev'
export const ZITADEL_CLIENT_ID = import.meta.env.VITE_ZITADEL_CLIENT_ID as string
export const ZITADEL_PROJECT_ID = import.meta.env.VITE_ZITADEL_PROJECT_ID as string
export const ZITADEL_SCOPES = [
  'openid',
  'profile',
  'email',
  'offline_access',
  `urn:zitadel:iam:org:project:id:${ZITADEL_PROJECT_ID}:aud`,
]
export const AUTH_CALLBACK_PATH = '/auth/callback'
export const ZITADEL_REDIRECT_URI = `${window.location.origin}${AUTH_CALLBACK_PATH}`
export const ZITADEL_POST_LOGOUT_REDIRECT_URI = `${window.location.origin}/`

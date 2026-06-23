// Mirrors api/internal/service/slug.go — this is a lengthener, not a shortener.
// There's no fixed minimum slug length: the floor is "no shorter than the URL
// you gave us" (see URLForm's slugFloor), enforced both client- and server-side.
export const MAX_SLUG_LENGTH = 8192
export const DEFAULT_SLUG_LENGTH = 1024

// The production hostname is itself absurdly long (see infra/k8s/ingress.yaml) — it's
// part of the joke, and it's what actually gets shared in a message, so the messenger
// fit calculation has to account for it rather than whatever host the app happens to
// be running on (e.g. localhost during dev).
export const PRODUCTION_BASE_URL =
  'https://yet-another-overengineered-url-shortener-learning.project-except-its-actually-lengthening-urls-this-time-so-the.domain-has-to-be-255-symbols-in-total-and.reach-rfc2181-domain-name-length-limit.confusing-anyone-who-encounters-this-saas-online.chivtar.dev/'

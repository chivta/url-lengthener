import { LengthenRequest } from '../api/urls'

// Survives the login/register round trip (modal close/reopen, or a hard
// refresh) so the URL the user pasted before being prompted to log in isn't lost.
const STORAGE_KEY = 'lengthener:pendingRequest'

export function savePendingRequest(req: LengthenRequest): void {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(req))
}

export function loadPendingRequest(): LengthenRequest | null {
  const raw = sessionStorage.getItem(STORAGE_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as LengthenRequest
  } catch {
    return null
  }
}

export function clearPendingRequest(): void {
  sessionStorage.removeItem(STORAGE_KEY)
}

import { describe, it, expect, beforeEach } from 'vitest'
import { savePendingRequest, loadPendingRequest, clearPendingRequest } from './pendingRequest'

describe('pendingRequest', () => {
  beforeEach(() => sessionStorage.clear())

  it('returns null when nothing is saved', () => {
    expect(loadPendingRequest()).toBeNull()
  })

  it('round-trips a saved request', () => {
    savePendingRequest({ url: 'https://example.com', slug_length: 1024 })
    expect(loadPendingRequest()).toEqual({ url: 'https://example.com', slug_length: 1024 })
  })

  it('clears the saved request', () => {
    savePendingRequest({ url: 'https://example.com' })
    clearPendingRequest()
    expect(loadPendingRequest()).toBeNull()
  })

  it('returns null for malformed stored data', () => {
    sessionStorage.setItem('lengthener:pendingRequest', 'not-json')
    expect(loadPendingRequest()).toBeNull()
  })
})

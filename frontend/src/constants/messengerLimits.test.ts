import { describe, it, expect } from 'vitest'
import { evaluateMessengerFit } from './messengerLimits'

describe('evaluateMessengerFit', () => {
  it('marks platforms under the limit as fitting', () => {
    const results = evaluateMessengerFit(100)
    expect(results.find((r) => r.id === 'sms')?.status).toBe('fits')
    expect(results.find((r) => r.id === 'discord')?.status).toBe('fits')
  })

  it('marks split-behavior platforms over the limit as splits', () => {
    const results = evaluateMessengerFit(1000)
    expect(results.find((r) => r.id === 'sms')?.status).toBe('splits')
  })

  it('marks reject-behavior platforms over the limit as rejected', () => {
    const results = evaluateMessengerFit(2001)
    expect(results.find((r) => r.id === 'viber')?.status).toBe('rejected')
    expect(results.find((r) => r.id === 'discord')?.status).toBe('rejected')
  })

  it('marks link-wrapping platforms as unaffected regardless of length', () => {
    const results = evaluateMessengerFit(100000)
    expect(results.find((r) => r.id === 'x_post')?.status).toBe('unaffected')
    expect(results.find((r) => r.id === 'mastodon')?.status).toBe('unaffected')
  })

  it('does not treat Threads as link-wrapping, unlike X/Mastodon', () => {
    const results = evaluateMessengerFit(1000)
    expect(results.find((r) => r.id === 'threads')?.status).toBe('rejected')
  })

  it('has a unique id for every platform/context entry', () => {
    const results = evaluateMessengerFit(0)
    const ids = results.map((r) => r.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})

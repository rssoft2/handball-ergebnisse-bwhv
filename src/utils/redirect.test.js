import { afterEach, describe, expect, it, vi } from 'vitest'
import { appRedirectUrl } from './redirect.js'

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('appRedirectUrl', () => {
  it('liefert Origin mit Unterpfad', () => {
    expect(
      appRedirectUrl({
        origin: 'https://rssoft2.github.io',
        pathname: '/handball-ergebnisse-bwhv/',
      }),
    ).toBe('https://rssoft2.github.io/handball-ergebnisse-bwhv/')
  })

  it('ergänzt einen fehlenden Trailing Slash', () => {
    expect(
      appRedirectUrl({
        origin: 'https://rssoft2.github.io',
        pathname: '/handball-ergebnisse-bwhv',
      }),
    ).toBe('https://rssoft2.github.io/handball-ergebnisse-bwhv/')
  })

  it('entfernt index.html', () => {
    expect(
      appRedirectUrl({
        origin: 'https://rssoft2.github.io',
        pathname: '/handball-ergebnisse-bwhv/index.html',
      }),
    ).toBe('https://rssoft2.github.io/handball-ergebnisse-bwhv/')
  })

  it('liefert im Dev-Root die Origin mit Slash', () => {
    expect(appRedirectUrl({ origin: 'http://localhost:5173', pathname: '/' })).toBe(
      'http://localhost:5173/',
    )
  })

  it('bevorzugt VITE_SITE_URL', () => {
    vi.stubEnv('VITE_SITE_URL', 'https://example.com/app/')
    expect(
      appRedirectUrl({ origin: 'http://localhost:5173', pathname: '/' }),
    ).toBe('https://example.com/app/')
  })
})

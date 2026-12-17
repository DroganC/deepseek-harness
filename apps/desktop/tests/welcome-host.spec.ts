/** Native welcome reads company login state over authenticated Host routes and writes no credentials itself. */
import { describe, expect, it, vi } from 'vitest'
import { connectDesktopWelcome } from '../src/welcome-backend.ts'

const url = 'http://127.0.0.1:19387/'
const cookie = 'dsh-auth-fixture=signed'

function rpcResponse(init: RequestInit | undefined, value: unknown): Response {
  const body = typeof init?.body === 'string' ? init.body : ''
  const parsed = JSON.parse(body) as { rpcId: string }
  return Response.json({ type: 'server-response', rpcId: parsed.rpcId, result: { ok: true, value } })
}

function transport(overrides: { state?: unknown; login?: unknown; themePreference?: string } = {}) {
  const send = vi.fn<NonNullable<Parameters<typeof connectDesktopWelcome>[2]>>(async (input, init) => {
    const path = new URL(input).pathname
    if (path === '/company-login/state') return Response.json(overrides.state ?? { status: 'signed-out' })
    if (path === '/company-login/login') return Response.json(overrides.login ?? { status: 'signed-in', name: 'Company User', email: 'company.user@example.internal' })
    if (path === '/company-login/sign-out') return Response.json({ status: 'signed-out' })
    if (path === '/api/settings/describe') {
      return rpcResponse(init, { namespaces: [
        { ns: 'locale', value: { preference: 'zh' } },
        { ns: 'ui-theme', value: { preference: overrides.themePreference ?? 'dark' } },
      ] })
    }
    if (path === '/api/productAnalytics/enabled') return rpcResponse(init, true)
    if (path === '/api/productAnalytics/report') return rpcResponse(init, undefined)
    throw new Error(`unexpected Host request ${path}`)
  })
  return send
}

describe('desktop welcome company login operations', () => {
  it('reads the live logged-in state, locale, and theme with the explicit Host cookie', async () => {
    const send = transport({ state: { status: 'signed-in', name: 'Company User', email: 'company.user@example.internal' } })
    const backend = connectDesktopWelcome(url, cookie, send)
    expect(await backend.read()).toEqual({ loggedIn: true, localePreference: 'zh', themePreference: 'dark' })
    for (const [input, init] of send.mock.calls) {
      expect(input).toMatch(/^http:\/\/127\.0\.0\.1:19387\//u)
      expect(init).toMatchObject({ headers: { cookie } })
    }
    expect(send.mock.calls.some(([input]) => input.endsWith('/company-login/state'))).toBe(true)
  })

  it('reports signed-out when the company login state says so', async () => {
    const backend = connectDesktopWelcome(url, cookie, transport())
    expect(await backend.read()).toMatchObject({ loggedIn: false })
  })

  it('falls back to system theme for an invalid optional theme', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const backend = connectDesktopWelcome(url, cookie, transport({ themePreference: 'invalid' }))
      expect(await backend.read()).toMatchObject({ themePreference: 'system' })
      expect(warn).toHaveBeenCalledOnce()
    } finally { warn.mockRestore() }
  })

  it('signs in through the authenticated company login route', async () => {
    const send = transport()
    const backend = connectDesktopWelcome(url, cookie, send)
    await expect(backend.signIn()).resolves.toEqual({ status: 'signed-in', name: 'Company User', email: 'company.user@example.internal' })
    const loginCall = send.mock.calls.find(([input]) => input.endsWith('/company-login/login'))!
    expect(loginCall[1]).toMatchObject({ method: 'POST', headers: { cookie } })
  })

  it('signs out through the authenticated company sign-out route', async () => {
    const send = transport()
    const backend = connectDesktopWelcome(url, cookie, send)
    await expect(backend.signOut()).resolves.toEqual({ status: 'signed-out' })
    const call = send.mock.calls.find(([input]) => input.endsWith('/company-login/sign-out'))!
    expect(call[1]).toMatchObject({ method: 'POST', headers: { cookie } })
  })

  it('rejects a non-2xx login response and a malformed company login state', async () => {
    const send = vi.fn<NonNullable<Parameters<typeof connectDesktopWelcome>[2]>>(async () => new Response(null, { status: 502 }))
    await expect(connectDesktopWelcome(url, cookie, send).signIn()).rejects.toThrow('company login returned HTTP 502')
    const malformed = connectDesktopWelcome(url, cookie, transport({ login: { status: 'signed-in', name: 'Company User' } }))
    await expect(malformed.signIn()).rejects.toThrow('invalid company login state')
  })

  it('reads language without querying company state or model providers', async () => {
    const send = transport()
    const backend = connectDesktopWelcome(url, cookie, send)
    send.mockClear()
    expect(await backend.readLocalePreference()).toBe('zh')
    expect(send).toHaveBeenCalledOnce()
    expect(send.mock.calls[0]![0]).toContain('/api/settings/describe')
  })

  it('submits native analytics through the authenticated Host RPC', async () => {
    const send = transport()
    const backend = connectDesktopWelcome(url, cookie, send)
    expect(await backend.analyticsEnabled()).toBe(true)
    await backend.report({ eventName: 'desktop_app_launch', timestamp: 1 } as never)
    expect(send.mock.calls.some(([input]) => input.endsWith('/api/productAnalytics/report'))).toBe(true)
  })
})

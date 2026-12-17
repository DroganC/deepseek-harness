/** Host half of the company login bundle: session credentials, login state, and authenticated Host routes. */

export const name = 'company-login'
export const inject = ['webServer', 'credentials']

const SESSION_KEY = 'company-login/session'
const STATE_PATH = '/company-login/state'
const LOGIN_PATH = '/company-login/login'
const SIGN_OUT_PATH = '/company-login/sign-out'
const DEFAULT_TIMEOUT_MS = 15000

/** @param {unknown} value @returns {value is Record<string, unknown>} */
function isRecord(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** @param {unknown} value @param {string} field @param {Array<{message: string, path: string[]}>} issues */
function parseUrlField(value, field, issues) {
  if (typeof value !== 'string' || value.trim() === '') {
    issues.push({ message: `${field} must be an absolute http(s) URL`, path: [field] })
    return undefined
  }
  try {
    const url = new URL(value)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error('unsupported protocol')
    return url.href
  } catch {
    issues.push({ message: `${field} must be an absolute http(s) URL`, path: [field] })
    return undefined
  }
}

/** Validated deployment settings for the company login interface. */
export const Config = {
  '~standard': {
    version: 1,
    vendor: 'company-login',
    /** @param {unknown} value @returns {{value: object} | {issues: Array<{message: string, path: string[]}>}} */
    validate(value) {
      if (!isRecord(value)) return { issues: [{ message: 'config must be an object', path: [] }] }
      const issues = []
      const loginUrl = parseUrlField(value.loginUrl, 'loginUrl', issues)
      const sessionUrl = value.sessionUrl === undefined ? undefined : parseUrlField(value.sessionUrl, 'sessionUrl', issues)
      const loginMethod = value.loginMethod ?? 'POST'
      if (loginMethod !== 'GET' && loginMethod !== 'POST') {
        issues.push({ message: 'loginMethod must be GET or POST', path: ['loginMethod'] })
      }
      const timeoutMs = value.timeoutMs ?? DEFAULT_TIMEOUT_MS
      if (typeof timeoutMs !== 'number' || !Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 120000) {
        issues.push({ message: 'timeoutMs must be an integer between 1 and 120000', path: ['timeoutMs'] })
      }
      if (issues.length > 0) return { issues }
      return { value: { loginUrl, ...(sessionUrl === undefined ? {} : { sessionUrl }), loginMethod, timeoutMs } }
    },
  },
}

/** @param {unknown} value @returns {{name: string, email: string, token: string} | undefined} */
function parseLoginResponse(value) {
  if (!isRecord(value)) return undefined
  const name = typeof value.name === 'string' ? value.name.trim() : ''
  const email = typeof value.email === 'string' ? value.email.trim() : ''
  const token = typeof value.token === 'string' ? value.token : ''
  if (name === '' || email === '' || !/^[\x21-\x7e]+$/.test(token)) return undefined
  return { name, email, token }
}

/** Write one JSON response. */
function respond(response, status, value) {
  const body = JSON.stringify(value)
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(body),
    'cache-control': 'no-store',
  })
  response.end(body)
}

/**
 * Register the company login service, its credential record, and authenticated Host routes.
 * @param {import('@deepseek-ai/cordis').Context} ctx - Host context.
 * @param {{loginUrl: string, sessionUrl?: string, loginMethod: 'GET' | 'POST', timeoutMs: number}} config - validated config.
 */
export function apply(ctx, config) {
  const lifetime = new AbortController()
  ctx.effect(() => () => { lifetime.abort() })
  let pendingSignIn

  /** @returns {Promise<{token: string, name: string, email: string} | undefined>} */
  async function readSession() {
    const record = await ctx.credentials.readRecord(SESSION_KEY)
    if (record === undefined || record.kind !== 'grant' || !isRecord(record.payload)) return undefined
    const parsed = parseLoginResponse(record.payload)
    return parsed
  }

  /** @returns {Promise<{status: 'signed-out'} | {status: 'signed-in', name: string, email: string}>} */
  async function getState() {
    const session = await readSession()
    return session === undefined ? { status: 'signed-out' } : { status: 'signed-in', name: session.name, email: session.email }
  }

  /** @returns {Promise<{status: 'signed-out'} | {status: 'signed-in', name: string, email: string}>} */
  async function signIn() {
    if (pendingSignIn !== undefined) return pendingSignIn
    const task = (async () => {
      const signal = AbortSignal.any([lifetime.signal, AbortSignal.timeout(config.timeoutMs)])
      const response = await fetch(config.loginUrl, {
        method: config.loginMethod,
        headers: config.loginMethod === 'POST' ? { accept: 'application/json', 'content-type': 'application/json' } : { accept: 'application/json' },
        ...(config.loginMethod === 'POST' ? { body: '{}' } : {}),
        signal,
      })
      if (!response.ok) throw new Error(`company login: login request returned HTTP ${String(response.status)}`)
      const payload = parseLoginResponse(await response.json())
      if (payload === undefined) throw new Error('company login: login response has no name, email, and token')
      let { name, email, token } = payload
      if (config.sessionUrl !== undefined) {
        const verified = await fetch(config.sessionUrl, {
          headers: { accept: 'application/json', authorization: `Bearer ${token}` },
          signal,
        })
        if (!verified.ok) throw new Error(`company login: session request returned HTTP ${String(verified.status)}`)
        const body = await verified.json().catch(() => undefined)
        if (isRecord(body) && typeof body.name === 'string' && body.name.trim() !== '') name = body.name.trim()
        if (isRecord(body) && typeof body.email === 'string' && body.email.trim() !== '') email = body.email.trim()
      }
      await ctx.credentials.modifyRecord(SESSION_KEY, () => ({
        kind: 'grant',
        payload: { version: 1, name, email, token },
      }))
      return { status: 'signed-in', name, email }
    })()
    pendingSignIn = task.finally(() => { pendingSignIn = undefined })
    return pendingSignIn
  }

  /** @returns {Promise<{status: 'signed-out'}>} */
  async function signOut() {
    await ctx.credentials.deleteRecord(SESSION_KEY)
    return { status: 'signed-out' }
  }

  /** @returns {Promise<string | undefined>} The stored token, Host-only. */
  async function getToken() { return (await readSession())?.token }

  /**
   * Call an internal API with the stored token as its Authorization header.
   * @param {string | URL | Request} input - the request destination.
   * @param {RequestInit} [init] - fetch options; an explicit Authorization header is left untouched.
   * @returns {Promise<Response>} the fetch response.
   */
  async function authorizedFetch(input, init = {}) {
    const session = await readSession()
    if (session === undefined) throw new Error('company login: not signed in')
    const headers = new Headers(init.headers ?? (input instanceof Request ? input.headers : undefined))
    if (!headers.has('authorization')) headers.set('authorization', `Bearer ${session.token}`)
    return fetch(input, { ...init, headers })
  }

  ctx.effect(() => ctx.provide('companyLogin', { getState, signIn, signOut, getToken, authorizedFetch }))

  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: STATE_PATH,
    handler: async (request, response) => {
      if (request.method !== 'GET' && request.method !== 'HEAD') { respond(response, 405, { error: 'method-not-allowed' }); return }
      try { respond(response, 200, await getState()) } catch { respond(response, 500, { error: 'state-unavailable' }) }
    },
  }))
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: LOGIN_PATH,
    handler: async (request, response) => {
      if (request.method !== 'POST') { respond(response, 405, { error: 'method-not-allowed' }); return }
      try { respond(response, 200, await signIn()) } catch { respond(response, 502, { error: 'login-failed' }) }
    },
  }))
  ctx.effect(() => ctx.webServer.register({
    kind: 'exact',
    path: SIGN_OUT_PATH,
    handler: async (request, response) => {
      if (request.method !== 'POST') { respond(response, 405, { error: 'method-not-allowed' }); return }
      try { respond(response, 200, await signOut()) } catch { respond(response, 500, { error: 'sign-out-failed' }) }
    },
  }))
}

#!/usr/bin/env node
/** Local mock of the company login HTTP interface and one Bearer-authenticated internal API. */
import { createServer } from 'node:http'
import { randomUUID } from 'node:crypto'

const host = process.env.COMPANY_LOGIN_MOCK_HOST ?? '127.0.0.1'
const port = Number(process.env.COMPANY_LOGIN_MOCK_PORT ?? '43118')
const identity = {
  name: process.env.COMPANY_LOGIN_MOCK_NAME ?? 'Company Test User',
  email: process.env.COMPANY_LOGIN_MOCK_EMAIL ?? 'company.user@example.internal',
}
const issued = new Set()

function respond(res, status, value) {
  const body = JSON.stringify(value)
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'content-length': Buffer.byteLength(body), 'cache-control': 'no-store' })
  res.end(body)
}

const server = createServer((request, response) => {
  const url = new URL(request.url ?? '/', `http://${request.headers.host ?? '127.0.0.1'}`)
  if (request.method === 'POST' && url.pathname === '/login') {
    request.resume()
    const token = `mock-company-token-${randomUUID()}`
    issued.add(token)
    respond(response, 200, { ...identity, token })
    return
  }
  if (request.method === 'GET' && url.pathname === '/api/me') {
    const header = request.headers.authorization
    const token = typeof header === 'string' && header.startsWith('Bearer ') ? header.slice('Bearer '.length) : ''
    if (!issued.has(token)) { respond(response, 401, { error: 'unauthorized' }); return }
    respond(response, 200, identity)
    return
  }
  respond(response, 404, { error: 'not-found' })
})
server.listen(port, host, () => {
  console.log(`company-login mock listening on http://${host}:${String(port)} (POST /login, GET /api/me)`)
})

function shutdown() { server.close(() => { process.exit(0) }) }
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)

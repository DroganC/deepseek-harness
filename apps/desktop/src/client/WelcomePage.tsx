/** Desktop first-run welcome: one company login action. */
import { useEffect, useRef, useState } from 'react'
import type { WelcomeApi } from '../welcome-api.ts'

/**
 * Render the standalone welcome flow using shell-owned company login.
 * @param props.api - isolated preload API; no account credentials reach the renderer.
 * @returns the welcome page with a single login action.
 */
export function Welcome({ api }: { api: WelcomeApi }) {
  const { messages: m } = api
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const busyRef = useRef(false)

  useEffect(() => {
    document.documentElement.lang = api.id
    document.title = m.welcomeTitle
  }, [api.id, m.welcomeTitle])

  async function signIn(): Promise<void> {
    if (busyRef.current) return
    busyRef.current = true
    setBusy(true)
    setFailed(false)
    try {
      const state = await api.signIn()
      if (state.status !== 'signed-in') setFailed(true)
    } catch {
      setFailed(true)
    } finally {
      busyRef.current = false
      setBusy(false)
    }
  }

  return <>
    <div className="titlebar" aria-hidden="true" />
    <main className="welcome" aria-labelledby="welcome-heading" aria-busy={busy}>
      <img className="brand" src="assets/welcome-brand.svg" alt={m.welcomeBrand} width="472" height="40" />
      <div className="sign-in-content">
        <div id="tagline" className="tagline">
          <h1 id="welcome-heading"><span>{m.welcomeTaglineBefore}</span><em>{m.welcomeTaglineBrand}</em><span>{m.welcomeTaglineAfter}</span></h1>
          <p id="welcome-description">{m.welcomeDescription}</p>
        </div>
        <p id="sign-in-error" className="sign-in-error" role="alert" hidden={!failed}>{m.welcomeAuthFailed}</p>
      </div>
      <div id="entry-actions" className="actions">
        <button id="sign-in" className="primary" type="button" disabled={busy} onClick={() => { void signIn() }}>
          {m.welcomeSignIn}
        </button>
      </div>
    </main>
  </>
}

// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Welcome } from '../src/client/WelcomePage.tsx'
import { resolveDesktopLocale } from '../src/locale.ts'
import type { CompanyLoginState, WelcomeApi } from '../src/welcome-api.ts'

afterEach(cleanup)

type SignIn = () => Promise<CompanyLoginState>

function mount(language = 'zh-CN', signIn: SignIn = vi.fn(async () => ({ status: 'signed-in' as const, name: 'Company User', email: 'company.user@example.internal' }))) {
  cleanup()
  const api: WelcomeApi = { ...resolveDesktopLocale(language), signIn }
  render(<Welcome api={api} />)
  return { api, signIn, button: () => document.querySelector<HTMLButtonElement>('#sign-in')! }
}

describe('desktop company login welcome', () => {
  it.each(['zh-CN', 'en'])('renders %s as one company login button only', (language) => {
    const view = mount(language)
    expect(document.documentElement.lang).toBe(language)
    expect(document.title).toBe(view.api.messages.welcomeTitle)
    expect(document.querySelector('img')!.getAttribute('src')).toBe('assets/welcome-brand.svg')
    expect([...document.querySelectorAll('button')].map(item => item.id)).toEqual(['sign-in'])
    expect(view.button().textContent).toBe(view.api.messages.welcomeSignIn)
    expect(document.querySelector('#api-key')).toBeNull()
    expect(document.querySelector('input, form')).toBeNull()
    expect(document.querySelector<HTMLElement>('#sign-in-error')!.hidden).toBe(true)
  })

  it('starts one company login and ignores clicks while it is pending', async () => {
    const pending = Promise.withResolvers<CompanyLoginState>()
    const view = mount('zh-CN', vi.fn(() => pending.promise))
    fireEvent.click(view.button())
    fireEvent.click(view.button())
    fireEvent.click(view.button())
    expect(view.signIn).toHaveBeenCalledOnce()
    expect(view.button().disabled).toBe(true)
    expect(document.querySelector('main')!.getAttribute('aria-busy')).toBe('true')
    pending.resolve({ status: 'signed-in', name: 'Company User', email: 'company.user@example.internal' })
    await vi.waitFor(() => { expect(view.button().disabled).toBe(false) })
  })

  it('shows one alert after a failed login and retries on the next click', async () => {
    const signIn = vi.fn<SignIn>()
      .mockRejectedValueOnce(new Error('login endpoint unavailable'))
      .mockResolvedValueOnce({ status: 'signed-in', name: 'Company User', email: 'company.user@example.internal' })
    const view = mount('zh-CN', signIn)
    fireEvent.click(view.button())
    await vi.waitFor(() => { expect(document.querySelector<HTMLElement>('#sign-in-error')!.hidden).toBe(false) })
    expect(document.querySelector('#sign-in-error')!.textContent).toBe(view.api.messages.welcomeAuthFailed)
    expect(view.button().disabled).toBe(false)
    fireEvent.click(view.button())
    expect(signIn).toHaveBeenCalledTimes(2)
    await vi.waitFor(() => { expect(document.querySelector<HTMLElement>('#sign-in-error')!.hidden).toBe(true) })
  })

  it('treats a signed-out result as a failed login', async () => {
    const view = mount('zh-CN', vi.fn(async () => ({ status: 'signed-out' as const })))
    fireEvent.click(view.button())
    await vi.waitFor(() => { expect(document.querySelector<HTMLElement>('#sign-in-error')!.hidden).toBe(false) })
  })
})

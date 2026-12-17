/** Operations available to the isolated native welcome renderer. */

import type { DesktopLocale } from './locale.ts'

/** Private native welcome channels, installed only while its window exists. */
export const WELCOME_IPC = {
  signIn: 'dsh-welcome:sign-in',
} as const

/** Login state the welcome renderer may display; it never carries a credential. */
export type CompanyLoginState =
  | { readonly status: 'signed-out' }
  | { readonly status: 'signed-in'; readonly name: string; readonly email: string }

/** Host-owned operations used by the welcome window. */
export interface WelcomeOperations {
  /** Run the company login interface once. @returns the login state after the request. */
  signIn(): Promise<CompanyLoginState>
}

/** The renderer receives localized copy and the single company login operation. */
export type WelcomeApi = DesktopLocale & WelcomeOperations

/**
 * Decide whether a cold start requires the welcome window.
 * @param loggedIn - whether a company login session is stored.
 * @returns true only while no company login session exists.
 */
export function needsWelcome(loggedIn: boolean): boolean {
  return !loggedIn
}

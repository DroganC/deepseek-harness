/** Client half of company login: shows the signed-in company account in Settings. */
window.__ModuleLoader__.load({
  id: '@local/dsh-company-login',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'company-login'
    const en = {
      nav: 'Company account',
      title: 'Company account',
      loading: 'Loading company account…',
      failed: 'Could not load the company account.',
      signedOut: 'Not signed in to the company account.',
      name: 'Name',
      email: 'Email',
      signOut: 'Sign out',
      signOutConfirm: 'Sign out of the company account? You will return to the login window.',
      cancel: 'Cancel',
      signingOut: 'Signing out…',
      signOutFailed: 'Sign out failed. Try again.',
    }
    const zh = {
      nav: '公司账号',
      title: '公司账号',
      loading: '正在读取公司账号…',
      failed: '无法读取公司账号信息。',
      signedOut: '当前未登录公司账号。',
      name: '姓名',
      email: '邮箱',
      signOut: '退出登录',
      signOutConfirm: '退出后将返回登录窗口。确定退出公司账号吗？',
      cancel: '取消',
      signingOut: '正在退出…',
      signOutFailed: '退出登录失败，请重试。',
    }
    const styles = `
      .dsh-company-account {
        display: flex;
        flex-direction: column;
        gap: 16px;
        padding: 8px 0;
        color: var(--dsw-alias-label-primary);
        font-size: 13px;
        line-height: 22px;
      }
      .dsh-company-account h2 {
        margin: 0;
        font-size: 20px;
        font-weight: 500;
        line-height: 28px;
      }
      .dsh-company-account p {
        margin: 0;
        color: var(--dsw-alias-label-secondary);
      }
      .dsh-company-card {
        display: flex;
        align-items: center;
        gap: 12px;
        min-width: 0;
        padding: 16px;
        box-sizing: border-box;
        border: 0.5px solid var(--dsw-alias-settings-card-stroke);
        border-radius: var(--dsw-radius-xl);
        background: var(--dsw-alias-settings-card-fill);
      }
      .dsh-company-account-avatar {
        flex: none;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 40px;
        height: 40px;
        border-radius: 50%;
        background: var(--dsw-alias-bg-skeleton);
        color: var(--dsw-alias-label-tertiary);
        font-size: 16px;
        font-weight: 500;
      }
      .dsh-company-identity { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
      .dsh-company-name { font-size: 14px; line-height: 22px; font-weight: 500; overflow-wrap: anywhere; }
      .dsh-company-email { font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-tertiary); overflow-wrap: anywhere; }
      .dsh-company-launcher { flex: 1; min-width: 0; }
      .dsh-company-launcher-trigger {
        user-select: none;
        display: flex;
        align-items: center;
        width: 100%;
        height: 44px;
        gap: 8px;
        padding: 6px 8px;
        border: 0;
        border-radius: var(--dsw-radius-md, 8px);
        background: transparent;
        color: var(--dsw-alias-label-primary);
        font: inherit;
        font-size: 14px;
        cursor: pointer;
        box-sizing: border-box;
      }
      .dsh-company-launcher-trigger[data-collapsed='true'] {
        width: 36px;
        height: 36px;
        justify-content: center;
        gap: 0;
        padding: 0;
      }
      @media (hover: hover) {
        .dsh-company-launcher-trigger:hover { background-color: var(--dsw-alias-interactive-bg-hover); }
      }
      .dsh-company-launcher-trigger:focus-visible {
        outline: 2px solid var(--dsw-alias-label-primary);
        outline-offset: 2px;
      }
      .dsh-company-avatar {
        display: flex;
        align-items: center;
        justify-content: center;
        flex: none;
        width: 24px;
        height: 24px;
        border-radius: 50%;
        background: var(--dsw-alias-bg-skeleton);
        color: var(--dsw-alias-label-tertiary);
        font-size: 12px;
        font-weight: 500;
      }
      .dsh-company-label {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .dsh-company-signout { display: flex; flex-direction: column; gap: 12px; }
      .dsh-company-signout p { margin: 0; }
      .dsh-company-signout-actions { display: flex; justify-content: flex-end; gap: 8px; }
      .dsh-company-signout button {
        height: 36px;
        padding: 0 14px;
        border: 0.5px solid var(--dsw-alias-border-l3);
        border-radius: var(--dsw-radius-md);
        background: transparent;
        color: var(--dsw-alias-label-primary);
        font: inherit;
        font-size: 14px;
        line-height: 22px;
        cursor: pointer;
      }
      .dsh-company-signout button:disabled { cursor: not-allowed; opacity: 0.5; }
      .dsh-company-signout button:focus-visible {
        outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
        outline-offset: 2px;
      }
      @media (hover: hover) {
        .dsh-company-signout button:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
      }
    `
    function useCompanyLoginState() {
      const [state, setState] = React.useState(undefined)
      React.useEffect(() => {
        let cancelled = false
        const load = () => {
          fetch('company-login/state', { headers: { accept: 'application/json' } })
            .then(response => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
            .then(value => { if (!cancelled) setState(value) })
            .catch(() => { if (!cancelled) setState({ status: 'error' }) })
        }
        load()
        window.addEventListener('focus', load)
        document.addEventListener('visibilitychange', load)
        return () => {
          cancelled = true
          window.removeEventListener('focus', load)
          document.removeEventListener('visibilitychange', load)
        }
      }, [])
      return state
    }
    function CompanyAccountSection({ t, close }) {
      const state = useCompanyLoginState()
      const [confirming, setConfirming] = React.useState(false)
      const [signingOut, setSigningOut] = React.useState(false)
      const [signOutFailed, setSignOutFailed] = React.useState(false)
      async function signOut() {
        if (signingOut) return
        setSigningOut(true)
        setSignOutFailed(false)
        try {
          const desktop = globalThis.dshDesktop
          if (desktop === undefined || desktop.companyLogin === undefined) throw new Error('sign out is unavailable')
          await desktop.companyLogin.signOut()
          setConfirming(false)
          close()
        } catch {
          setSignOutFailed(true)
        } finally {
          setSigningOut(false)
        }
      }
      const signedIn = state?.status === 'signed-in'
      const initial = signedIn ? Array.from(state.name.trim())[0]?.toUpperCase() ?? '' : ''
      return h(
        'section',
        { className: 'dsh-company-account', 'data-company-account': '', 'aria-labelledby': 'company-account-title' },
        h('style', null, styles),
        h('h2', { id: 'company-account-title' }, t('title')),
        state === undefined
          ? h('p', { role: 'status' }, t('loading'))
          : state.status === 'signed-in'
            ? h('div', { className: 'dsh-company-card' },
              h('span', { className: 'dsh-company-account-avatar', 'aria-hidden': 'true' }, initial),
              h('div', { className: 'dsh-company-identity' },
                h('span', { className: 'dsh-company-name' }, state.name),
                h('span', { className: 'dsh-company-email' }, state.email)))
            : state.status === 'signed-out'
              ? h('p', null, t('signedOut'))
              : h('p', { role: 'alert' }, t('failed')),
        signedIn && globalThis.dshDesktop?.companyLogin !== undefined
          ? h('div', { className: 'dsh-company-signout' },
            confirming
              ? h(React.Fragment, null,
                h('p', null, t('signOutConfirm')),
                h('div', { className: 'dsh-company-signout-actions' },
                  h('button', { type: 'button', className: 'dsh-company-signout-confirm', disabled: signingOut,
                    onClick: () => { void signOut() } }, signingOut ? t('signingOut') : t('signOut')),
                  h('button', { type: 'button', disabled: signingOut,
                    onClick: () => { setConfirming(false); setSignOutFailed(false) } }, t('cancel'))))
              : h('div', { className: 'dsh-company-signout-actions' },
                h('button', { type: 'button', className: 'dsh-company-signout-open',
                  onClick: () => { setConfirming(true) } }, t('signOut'))),
            signOutFailed ? h('p', { role: 'alert' }, t('signOutFailed')) : null)
          : null,
      )
    }
    function CompanyAccountLauncher({ wide, openSettings, t }) {
      const state = useCompanyLoginState()
      const signedIn = state?.status === 'signed-in'
      const name = signedIn ? state.name : null
      const initial = name === null ? '' : Array.from(name.trim())[0]?.toUpperCase() ?? ''
      return h(
        'div',
        { className: 'dsh-company-launcher', 'data-company-login-launcher': '' },
        h('style', null, styles),
        h('button', {
          type: 'button',
          className: 'dsh-company-launcher-trigger',
          'data-collapsed': !wide,
          'aria-label': signedIn ? `${name} · ${t('nav')}` : t('nav'),
          title: signedIn ? `${name} · ${state.email}` : t('nav'),
          onClick: () => openSettings('company-account'),
        },
        h('span', { className: 'dsh-company-avatar', 'aria-hidden': 'true' }, signedIn ? initial : '·'),
        wide ? h('span', { className: 'dsh-company-label' }, signedIn ? name : t('nav')) : null),
      )
    }
    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { en, zh }), 'company-login: dictionaries')
        const t = ctx.locale.bind(NS)
        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: 'company-account',
          order: 30,
          label: () => t('nav'),
          locale: NS,
        }, CompanyAccountSection))
        ctx.slots.inject('settings.launcher', () => ctx.slots.register({
          name: 'settings.launcher',
          locale: NS,
        }, CompanyAccountLauncher))
      },
    }
  },
})

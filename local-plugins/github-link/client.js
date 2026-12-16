window.__ModuleLoader__.load({
  id: '@local/dsh-github-link',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'github-link'
    const en = {
      label: 'GitHub',
      ariaLabel: 'Open GitHub in your default browser',
    }
    const zh = {
      label: 'GitHub',
      ariaLabel: '在默认浏览器中打开 GitHub',
    }
    const styles = `
      .dsh-github-link {
        flex: none;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        height: 42px;
        margin: 8px 0 0 2px;
        padding: 0 10px;
        border-radius: 12px;
        color: var(--dsw-alias-label-primary);
        font-family: inherit;
        font-size: 14px;
        line-height: 20px;
        text-decoration: none;
        white-space: nowrap;
      }
      @media (hover: hover) {
        .dsh-github-link:hover {
          background: var(--dsw-alias-interactive-bg-hover);
        }
      }
      .dsh-github-link:focus-visible {
        outline-offset: 2px;
      }
    `

    function GitHubAction({ wide, t }) {
      if (!wide) return null
      return h(
        React.Fragment,
        null,
        h('style', null, styles),
        h(
          'a',
          {
            className: 'dsh-github-link',
            href: 'https://github.com',
            target: '_blank',
            rel: 'noopener noreferrer',
            'aria-label': t('ariaLabel'),
            'data-dsh-github-link': 'true',
          },
          h('span', null, t('label')),
          h(
            'svg',
            {
              width: 16,
              height: 16,
              viewBox: '0 0 16 16',
              fill: 'none',
              'aria-hidden': 'true',
            },
            h('path', {
              d: 'M6.75 3H4.5A1.5 1.5 0 0 0 3 4.5v7A1.5 1.5 0 0 0 4.5 13h7a1.5 1.5 0 0 0 1.5-1.5V9.25',
              stroke: 'currentColor',
              strokeWidth: 1.4,
              strokeLinecap: 'round',
              strokeLinejoin: 'round',
            }),
            h('path', {
              d: 'M9.5 3H13v3.5M12.5 3.5l-5 5',
              stroke: 'currentColor',
              strokeWidth: 1.4,
              strokeLinecap: 'round',
              strokeLinejoin: 'round',
            }),
          ),
        ),
      )
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(
          () => ctx.locale.register(NS, { en, zh }),
          'github-link: dictionaries',
        )
        ctx.slots.inject('sidebar.footer.action', () =>
          ctx.slots.register({
            name: 'sidebar.footer.action',
            id: 'github-link',
            order: 10,
            locale: NS,
          }, GitHubAction),
        )
      },
    }
  },
})

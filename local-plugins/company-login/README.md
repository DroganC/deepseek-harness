# Company login

Replaces the Desktop first-run welcome window's DeepSeek account sign-in with the company HTTP login interface. After a successful login the welcome window closes and the workspace opens.

## Host plugin

The bundle inserts the `company-login` row and disables the rows that only served the DeepSeek account sign-in: `deepseek-account`, `llm-deepseek-account`, `ui-settings-account`, `ui-account-notifications`, `deepseek-chat-import`, and `product-analytics`. It also turns off `ui-settings-models` credential onboarding so the first-run flow has only the company login button.

Configuration:

- `loginUrl` — absolute HTTP(S) endpoint called to sign in. A successful response is JSON with non-empty string `name`, `email`, and `token`.
- `loginMethod` — `POST` (default) or `GET`. POST sends `{}` as JSON.
- `sessionUrl` — optional absolute HTTP(S) endpoint called after login with `Authorization: Bearer <token>`. A non-2xx answer fails the login; string `name`/`email` in its JSON replace the login response values.
- `timeoutMs` — request deadline in milliseconds (default 15000).

The token is stored as the `company-login/session` grant credential record; the Host plugin never returns it to the renderer or writes it to configuration or logs. Other Host plugins can read the bearer through the `companyLogin` service: `getState()`, `signIn()`, `signOut()`, `getToken()`, and `authorizedFetch(input, init)`. `authorizedFetch` adds `Authorization: Bearer <token>` when the request has no Authorization header. For example, `const companyLogin = ctx.get('companyLogin'); await companyLogin.authorizedFetch('https://internal.example/api/...')`.

Host routes (all require an authenticated Host peer; the Desktop main process sends its private session cookie):

- `GET /company-login/state` → `{status: 'signed-in', name, email}` or `{status: 'signed-out'}`.
- `POST /company-login/login` → the login state after the company HTTP call.
- `POST /company-login/sign-out` → clears the stored session.

## Client settings section

`client.js` registers an additional **Company account** section in Settings (`settings.section`, id `company-account`) and a `settings.launcher` entry at the bottom-left of the sidebar: a round avatar with the first character of the name plus the signed-in name (the label is hidden when the sidebar is collapsed). Clicking the launcher opens the company account section. Both read `GET /company-login/state` and show the signed-in `name` and `email`, or a signed-out/error message. They are the bundle's own UI; it does not reuse `@deepseek-ai/dsh-client-ui-settings-account`, whose account data comes from the `account` Remote namespace. The avatar is the name initial because the login response currently has no avatar field. When signed in, the company account section has a **Sign out** button (with an inline confirmation). It calls the Desktop bridge `dshDesktop.companyLogin.signOut()`, which clears the `company-login/session` credential record and reopens the welcome login window.

## Mock

Run the local mock while developing:

```sh
node local-plugins/company-login/mock/server.mjs
```

It listens on `127.0.0.1:43118` by default (`COMPANY_LOGIN_MOCK_PORT` changes the port):

- `POST /login` → `{name, email, token}` with a fresh mock token.
- `GET /api/me` → the same identity only for `Authorization: Bearer <token>` issued by this mock; otherwise 401.

The bundle's default `loginUrl` and `sessionUrl` point to this mock. Replace them with the real company interface.

## 中文

将 Desktop 首次启动欢迎窗中的 DeepSeek 账号登录替换为公司内部 HTTP 登录接口。登录成功后关闭欢迎窗并进入工作区。

`loginUrl` 返回非空字符串 `name`、`email`、`token`。`sessionUrl` 可选，会在登录后带 `Authorization: Bearer <token>` 调用，非 2xx 视为登录失败。token 保存在 `company-login/session` 凭据记录里，不会返回给渲染层。其他 Host 插件可通过 `companyLogin` 服务的 `getState`、`signIn`、`signOut`、`getToken`、`authorizedFetch` 使用它。

本地 mock：`node local-plugins/company-login/mock/server.mjs`，默认监听 `127.0.0.1:43118`，提供 `POST /login` 和需要 Bearer 的 `GET /api/me`。

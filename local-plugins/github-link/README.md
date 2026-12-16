# GitHub link

Adds a GitHub action to the DeepSeek Harness sidebar footer. With the sidebar expanded, select **GitHub** to open `https://github.com` in the system default browser.

This is a local, Client-rendered DSH bundle. The Host entry is empty; the Client registers one action through `sidebar.footer.action`. It does not create sessions, switch panels, persist state, or send data.

## Limits

- The action is hidden while the sidebar is collapsed to the 56 px rail.
- DSH's desktop shell does not report default-browser launch failures to the page, so the action has no failure feedback.
- The destination is fixed and has no settings page.

## 中文

在 DeepSeek Harness 侧边栏底部添加 GitHub 操作。侧边栏展开时，点击 **GitHub** 即可在系统默认浏览器中打开 `https://github.com`。

这是一个仅在 Client 渲染的本地 DSH bundle。Host 入口为空，Client 通过 `sidebar.footer.action` 注册一个操作；它不会新建会话、切换面板、保存状态或发送数据。

限制：

- 侧边栏收起为 56px 窄栏时，入口隐藏。
- DSH 桌面壳层不会把默认浏览器的启动失败回传给页面，因此此操作没有失败提示。
- 目标地址固定，不提供设置页。

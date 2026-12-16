# AGENTS.md — local-plugins

本目录只存放 fork 本地使用的 DeepSeek Harness（DSH）插件。开发新插件的标准来源是仓库内的 [dsh-doc 技能](../packages/preset/agent-preset/skills/dsh-doc/SKILL.md)、它的 `references/` 和 `templates/`；本文件只是索引，不能替代官方文档。开始工作前先读该技能入口，再按任务读取对应参考和模板；实际可用的 API 以当前安装版本为准，用 `cordis_inspect` 核对。同时遵守仓库根 [AGENTS.md](../AGENTS.md) 与 [CUSTOM_DEVELOPMENT.md](../CUSTOM_DEVELOPMENT.md)。

## 先判断是否应该做插件

- 先写清用户结果、触发入口、数据来源、失败表现和验收方式。需求或边界不清时先问，不靠猜测扩大范围。
- 能用现有插件、配置、skill 或一次性脚本解决的事情，不新增插件。插件用于需要重复使用、跨会话生效或需要获得新的 Host/Client 能力的行为。
- 默认只写插件，不改 `packages/` 或 `apps/`。只有现有扩展点确实无法满足时才修改 DSH 核心，并在动手前取得明确同意。
- 优先使用最弱的扩展机制：提示和 skill 负责流程说明，tool 负责可调用动作，`ctx.tools.restrict()` 只隐藏工具，`ctx.tools.guard()` 负责不能绕过的最终拒绝。不要为了展示或说明去新增服务或监听。
- 先检查当前安装版本，而不是当前 checkout 或记忆。插件 API 仍会变化；用 `cordis_inspect` 查询当前接口，再读对应安装版本的包文档与源码。

## 扩展点选择

- 给模型增加知识、步骤或工作方式：优先使用 skill 或 `ctx.systemPrompt.section()`，不要为一组操作写新循环逻辑。
- 给模型增加动作：注册 tool。工具的实现、参数、结果和 UI 展示一起设计，先读 [工具设计](../packages/preset/agent-preset/skills/dsh-doc/references/tool-design.md)，具体接口以所属包的 README 与源码为准。
- 给用户增加可见操作：优先注册已有 slot，例如 `sidebar.footer.action`。只有现成位置无法表达需求时才考虑替换所有者界面；先确认该 slot 的用途和 `replaceRisk`。
- 隐藏或限制工具：用 `ctx.tools.restrict()`，不要只过滤提示词或展示。强硬且不可绕过的拒绝使用同步的 `ctx.tools.guard()`；需要在执行前询问用户时，从 `tools/pre-execute` 返回 `ask`。
- 观察或改写工具结果：最终审计使用 `tools/result`，需要改写结果时才使用 `tools/post-execute`。拦截事件是 waterfall：不拥有决定时必须 `return next()`，改写已有决定时要保留其他字段。
- 不要监听 `system-prompt/assemble` 来增删工具或提示文本。提示文本用 `ctx.systemPrompt.section()`；每个 Agent 的临时上下文用 `agent.inject()`，会产生新一步的后续工作用 `agent.followup()`。
- 界面操作和 Agent 工具如果操作同一份应用数据，应先实现一个有明确返回值和失败原因的 Host 方法，再由两条入口调用同一方法。纯展示交互不需要工具；授权确认必须保持为用户专属操作。参见 [用户操作与 Agent 工具](../packages/preset/agent-preset/skills/dsh-doc/references/user-actions.md)。

## Bundle 和本地安装

- 每个插件独占 `local-plugins/<plugin-name>/`。一个可安装 bundle 至少包含 `package.json`、`cordis.patch.yml` 和模板要求的入口；可参考现有的 [github-link](./github-link/package.json)。
- `package.json` 用 `dsh.bundle.patch` 声明配置层；有界面时再用 `dsh.client` 声明 `platform: "web"` 和 `./client` 导出。本地插件设为 `private: true`，并保留准确的 `description`、`exports`、`files` 和 `engines.dsh`。
- `engines.dsh` 的下界取当前运行版本。用 `cordis_inspect` 的 Host `Runtime.getVersion` 读取；不要从 profile 的 `node_modules` 或旧 checkout 猜版本。
- 通过 `plugin_manager` 的 `install_bundle` 传入**绝对路径**安装，读取返回的 `application` 判断是否已经生效。不要手改 profile 的 `package.json`、`cordis.patch.yml`，不要直接在 `$DSH_HOME` 下创建包。`plugin_manager` 不可用时，把 bundle 留在这里，并告诉用户从 Plugins > Add plugin 安装。
- 本地 bundle 以链接方式进入 profile。安装后不要移动或删除源目录；需要重命名目录时，先移除旧 bundle，再从新绝对路径重新安装，最后确认 slot 依然注册。
- 插件的用户可见元数据也是功能的一部分：在 `locale/en.json` 和 `locale/zh.json` 中提供准确的 `meta.title` 和 `meta.description`，说明入口位置、用法、数据影响和限制；提供可辨识的 `icon.svg`，并在 README 或详情文档中写清限制。描述只能声称实际验证过的行为。

## 标准目录与官方模板

- 按插件类型从官方模板或清单起步，不自行另立目录规范：UI bundle 使用 [decoration 模板](../packages/preset/agent-preset/skills/dsh-doc/templates/decoration/package.json)，MCP bundle 使用 [mcp 模板](../packages/preset/agent-preset/skills/dsh-doc/templates/mcp/package.json)，仅 Host 的 bundle 按 [host-plugin.md](../packages/preset/agent-preset/skills/dsh-doc/references/host-plugin.md) 的 manifest 和 patch 示例。
- `decoration` 模板的 UI bundle 结构：

```text
<plugin>/
  package.json
  cordis.patch.yml
  index.js
  client.js
  icon.svg
  locale/<lang>.json
  docs/DETAIL.md
  docs/preview.svg
```

- `docs/` 只用于单图详情页。不使用预览图时，按 [plugin-details.md](../packages/preset/agent-preset/skills/dsh-doc/references/plugin-details.md) 从每个 locale 中删除 `meta.detail`，并删除未使用的详情文件及 `files` 中的 `docs`；没有 `meta.detail` 时，详情页回退到 package README。
- 模板是起点，可以删除不需要的详情资源、补用户语言，但不要为一个小组件预先创建 `src/`、`lib/`、`dist/` 或 `shared/`。只有确实引入编译或独立共享包时，才按官方构建和包规则处理，不能把自行设想的源码布局当成标准。
- 不要把多个无关功能塞进同一个 bundle。插件代码放在 `local-plugins/<plugin>/`；这个目录本身不会被自动加载，每个插件仍须通过 `plugin_manager` 安装到 profile。

## Host 侧规则

- 函数插件使用 `export function apply(ctx)`，可选导出 `inject`、`Config`、`name`；服务类插件使用默认导出的 Service 类。两种形式不能混用。
- 必需服务写进 `inject`；可选服务用 `ctx.get()` 检查，避免插件在没有该服务的 profile 中抛错。不要在未声明依赖时通过 `ctx.<service>` 属性访问服务。
- 所有注册和监听都必须归属于 Cordis context。定时器、监听器、连接、Worker 等需要手动释放的资源用 `ctx.effect()` 注册清理函数。插件卸载、Agent 释放、slot 折叠和 HMR 后不能留下资源。
- 针对单个 Agent 的行为注册在 `agent.ctx` 上，并由 plugin 自己的 effect 同时兜底清理；不能只依赖卸载插件来回收它。
- 会话日志是唯一事实来源。模型能看到的内容必须能从会话事件重建；不要随意新增会话事件类型。运行中追加未知类型会造成会话无法重开。会话派生状态优先用 `ctx.sessionProjections`，不要扫描完整事件数组。
- 不要在模块级保存可变的缓存、当前 Agent、当前会话或选择状态；状态属于服务、实例或会话。不要轮询 `agent/status`；用持久事件和流事件驱动状态。

## UI 规则

- 先读取目标 slot 的 catalog、owner props 和现有占用者，再用 `ctx.slots.inject(...)` 注册。不要用 `document.body`、额外的 iframe 或另一套应用替换宿主页面。
- 外部 Client bundle 用 `window.__ModuleLoader__.load({ id: packageName, factory(require) { ... } })`；`id` 必须等于包名。React 从 `require('react')` 获取，不要另装一份或引用 CDN。
- 不要在运行时 import `@deepseek-ai/dsh-client-ui-*` 等宿主 Client 包；用注入的 Cordis service、slot 和数据类型。共享控件的行为可以照现有实现重写为自有控件，不要依赖其内部源码。
- 用户可见文字必须通过 `ctx.locale` 的 dictionary 和 `t`，文案同时提供英文与中文。`dsh.client.inject` 只表达加载顺序；真实依赖写在 Cordis 的 `inject` 中。
- 功能 CSS 只使用主题 token，并检查浅色和深色主题。复用相邻控件的间距、字号、圆角、悬停和焦点样式；不要写字面颜色、渐变或自造一套设计系统。
- 交互控件必须有可访问名称、键盘操作、可见焦点和必要提示；图标按钮必须解释含义。折叠 rail 可能没有空间，宿主传入的 `wide` 等状态应按实际可用空间处理。
- 如果要新增 Chat 行，先注册 event/renderer 定义，再注册 keyed renderer；不要绕过 Conversation 层自己拼事件或分页。不要把 Client 作为事实来源，wire 数据从 Host projection 读取。
- 只靠源码或单元测试不能确认界面成功。按 [UI 开发流程](../.agents/skills/dsh-client-ui-ux/SKILL.md) 检查实际页面；没有可用的界面验证时，报告未验证，不要用 mock 页面冒充实际验证。

## 配置、状态与安全

- 部署会变化的值放进带校验的 `Config`，不要硬编码成常量。配置缺失或无效应尽早、明确地失败。
- 运行时修改自己的配置使用 `ctx.get('configEditor')` 和所属 entry，不要读取、过滤或重写用户的 `cordis.patch.yml`。修改后报告被拒绝或无权限的情况。
- 凭据、token 等秘密放到 `ctx.credentials` 的记录中，不要写进配置、日志、README 或提交。
- 有外部影响或不可逆效果的操作要有明确触发和可见结果。需要用户授权的行为不能被 Agent 工具或 UI 自己批准；权限拒绝优先用 guard，而不是只靠提示文案。
- 不把用户数据、会话内容或凭据发到外部服务，除非用户明确要求且范围可见。输出和错误要限制大小，不要静默吞错；失败要提供可操作的下一步。

## 工具与模型上下文

- 只有模型确实需要采取动作时才增加 tool。工具名、描述和参数从模型的视角写，说明它能做什么和返回什么，不写内部实现。
- 给参数写清默认值、范围和组合约束；同一条信息只写一次，不把工具描述、参数说明和系统提示重复三遍。
- 输出保持有界，用 id、路径或下一步调用让模型继续取详情；截断和省略要明确说明。不要一次返回整份日志或文档。
- 新工具要规划 UI 展示和失败路径；新增的模型可见上下文必须可以记入会话日志。参见 [插件实践与生命周期](../packages/preset/agent-preset/skills/dsh-doc/references/practices.md)。

## 验证与交付

- 先用当前环境做最小检查：静态 JS 用 `node --check`，JSON/manifest 用解析器，图标用 SVG/XML 解析；再按变更范围检查实际实现。本地小插件先运行覆盖本次变更的检查，不默认运行全仓测试。
- 通过 `plugin_manager` 安装后，确认返回为 `application: applied`，并用 `cordis_inspect` 检查 Host 行和 Client slot 占用者都处于 active。更新已经安装的包或修改 Client bundle 后，不能只看旧 slot：重新确认模块新版本已加载，必要时重启应用。
- 实际走一遍用户流程，检查新入口与相邻控件、展开/收起、键盘焦点、浅色/深色和相关失败状态。若当前环境没有桌面/浏览器控制能力，只报告静态检查和 live 注册结果，并明确说明哪些视觉与点击验证没有做。
- 安装、卸载或重命名后检查 profile 的链接和运行状态。只提交本次改动涉及的源码，不提交 profile 文件、日志、缓存或构建产物。
- fork 流程按 [CUSTOM_DEVELOPMENT.md](../CUSTOM_DEVELOPMENT.md)：在特性分支提交，不推送到 upstream，不自动合并或推送 master。交付时报告插件路径、profile 链接、实际运行过的检查和未验证项。

## 权威文档入口

- [dsh-doc 技能入口](../packages/preset/agent-preset/skills/dsh-doc/SKILL.md)
- [持久插件开发流程](../packages/preset/agent-preset/skills/dsh-doc/references/plugin-development.md)
- [Bundle 与 Host 插件](../packages/preset/agent-preset/skills/dsh-doc/references/host-plugin.md)
- [Web UI 插件](../packages/preset/agent-preset/skills/dsh-doc/references/ui-plugin.md)
- [插件实践与生命周期](../packages/preset/agent-preset/skills/dsh-doc/references/practices.md)
- [插件详情与图标](../packages/preset/agent-preset/skills/dsh-doc/references/plugin-details.md)
- [插件验证](../packages/preset/agent-preset/skills/dsh-doc/references/verification.md)
- [工具设计](../packages/preset/agent-preset/skills/dsh-doc/references/tool-design.md)
- [UI 模板](../packages/preset/agent-preset/skills/dsh-doc/templates/decoration/package.json)
- [MCP 模板](../packages/preset/agent-preset/skills/dsh-doc/templates/mcp/package.json)

仓库级实现规范继续遵循 [Web Client 规则](../packages/client/AGENTS.md)、[Slots](../docs/subsystems/slots.md) 和 [Web 样式](../docs/web-styling.md)。如果本文件与 `packages/preset/agent-preset/skills/dsh-doc/` 中的标准冲突，以该目录的文档和模板为准，并修正本文件。

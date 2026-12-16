# Fork 二次开发操作指引（Agent SOP）

本仓库是 `DroganC/deepseek-harness` fork 的本地检出。本文件规定在该 fork 中进行自定义（二次）开发时 agent 必须遵循的标准流程。根目录 [AGENTS.md](AGENTS.md) 及其引用的规范继续适用于代码、文档和验证；本文件只补充 fork 的分支、上游同步和交付约定。

## 1. 适用范围与原则

- 新行为优先通过扩展点实现：Cordis 插件、bundle、profile/patch 或新增 workspace 包。只有现有扩展点无法满足时才修改 harness 核心。
- 一次任务只解决一个问题，保持改动最小；不重构无关代码，不升级无关依赖。
- 动手前先读规范；需求、边界或验收标准不明确时先向用户确认。
- 只报告实际执行过的验证命令和结果。未运行的检查必须说明原因。
- 本文件是 fork 专用流程；不要把这些约定反向提交到上游文档。

## 2. 远程与分支模型

| 引用 | 含义 | 用途 |
|---|---|---|
| `origin` | `git@github.com:DroganC/deepseek-harness.git` | 你的 fork；拉取和推送 |
| `upstream` | `git@github.com:deepseek-ai/deepseek-harness.git` | 上游；只用于同步 |
| `master` | 本地主分支，跟踪 `origin/master` | 主分支，可包含经确认的自定义提交 |
| `feat/<topic>`、`fix/<topic>` 等 | 本地特性分支 | 所有新开发都在这里完成 |

- `master` 初始与 `upstream/master` 相同。任务开始前必须同步上游；`master` 已有自定义提交时用 merge 保留历史，不要 rebase 或重置。
- 上游目前不接受外部 PR（见 [CONTRIBUTING.md](CONTRIBUTING.md)）。不要向 `upstream` 推送，也不要自行向上游发起 PR。
- 首次检出如果缺少 `upstream` 远程，执行：

```sh
git remote add upstream git@github.com:deepseek-ai/deepseek-harness.git
git fetch upstream --prune
git remote set-url --push upstream no_push
```

## 3. 硬性限制

- 不向 `upstream` 推送；不向 `master` 或任何共享分支强推（包括 `--force` 和 `--force-with-lease`）。
- 未经用户明确要求，不把特性分支合并进 `master`，不推送 `master` 上的自定义提交，也不改变 `master` 作为主分支的定位。
- 不跳过 Git hook 或仓库门禁（例如 `--no-verify`）；不用降低阈值、`--passWithNoTests` 或批量改写期望值的方式让检查通过。
- 冲突处理不得使用 `-X ours`/`-X theirs`、`git checkout --ours .` 等批量策略覆盖上游改动。
- 不手改生成的文档区域、目录或 catalog；通过仓库生成器更新。
- 不提交密钥、`.env`、`node_modules`、构建产物、Heap 快照或 report 文件。
- 不改任务范围外的文件；不修改 vendored 源码，除非按 `vendor/README.md` 走同步流程并更新 manifest。

## 4. 标准流程

### 步骤 1：检查环境

```sh
node --version
pnpm --version
```

- `node` 版本必须满足根 `package.json` 的 `engines`（当前为 `^24.22.3 || >=26.13.1`）；不满足时不要继续，先报告并让用户升级。
- 仓库锁定 pnpm `11.28.5`，通过 Corepack 启用；版本不符时先执行 `corepack enable`。
- 首次检出或依赖缺失时执行 `pnpm install`；它会安装依赖并配置 Lefthook hooks。首次安装后按 [docs/development.md](docs/development.md) 的 Setup tutorial 运行 `pnpm run typecheck`。

### 步骤 2：同步上游并创建特性分支

```sh
git status --short --branch
git fetch --all --prune
git switch master
git merge --ff-only upstream/master && git push origin master
git switch -c feat/<topic> master
```

- 工作区不干净时停止并询问用户；不要自动 stash、reset 或提交用户的未完成改动。
- `merge --ff-only` 成功表示 `master` 没有本地自定义提交；此时继续即可。
- 如果 `merge --ff-only` 失败，说明 `master` 存在自定义提交：改用 `git merge upstream/master`，按第 5 节处理冲突。合并完成后先确认用户是否允许推送 `master`；默认不推送包含自定义提交的 `master`。不要为了让快进成功而重置或 rebase `master`。
- 特性分支从同步后的 `master` 创建。分支名只使用小写英文、数字和 `-`/`/`。

### 步骤 3：阅读规范并选择扩展点

必须先阅读：

- [AGENTS.md](AGENTS.md)（包括其中引用的全部规范）；
- [docs/architecture.md](docs/architecture.md)（修改 `packages/` 前必读）；
- [docs/core-guidelines/README.md](docs/core-guidelines/README.md)；
- [docs/defensive-patterns/README.md](docs/defensive-patterns/README.md)；
- [docs/AGENTS.md](docs/AGENTS.md)（涉及文档时）；
- 与任务匹配的 `.agents/skills/` 技能和对应的 package README、subsystem 页面。

然后根据目标选择落点：

| 目标 | 首选方式 | 起点 |
|---|---|---|
| 新增工具、命令、服务、模型适配器、Web 节点或其他能力 | 独立 Cordis 插件或 bundle；必须随本仓库分发时才新增 workspace 包 | [docs/user/develop/basic/index.md](docs/user/develop/basic/index.md)、[docs/user/develop/basic/publish.md](docs/user/develop/basic/publish.md) |
| 只调整组合、覆盖配置、启用可选能力 | profile 的 `cordis.patch.yml` 或 `--patch` overlay | [docs/user/develop/basic/config.md](docs/user/develop/basic/config.md) |
| 改变 harness 现有行为或修复 fork 内的核心问题 | 修改 `packages/` 或 `apps/` 中的所有者代码 | [docs/architecture.md](docs/architecture.md)、[docs/cookbook/extension-cookbook.md](docs/cookbook/extension-cookbook.md)、[docs/cookbook/adding-a-package.md](docs/cookbook/adding-a-package.md) |

- 先查 [docs/architecture.md](docs/architecture.md) 的 "Where new behavior goes" 和 [docs/cookbook/extension-cookbook.md](docs/cookbook/extension-cookbook.md)，确认机制归属；不要修改 agent loop 或把逻辑硬编码进核心服务。
- 能用插件解决的能力不要修改核心包；自定义插件或包如果只需本机使用，优先放在上游目录之外并通过 `dsh plugin` 或 patch 安装，避免和上游同步冲突。
- 新增 workspace 包时严格按 [docs/cookbook/adding-a-package.md](docs/cookbook/adding-a-package.md) 注册到编译器聚合和 `tsconfig` 路径。

### 步骤 4：澄清与计划

- 需求存在多种解释、涉及用户可见行为或公共 API/持久化格式时，先向用户提出简短问题；不要自行扩大范围。
- 多步骤任务先写下简短计划：目标、非目标、扩展点、涉及文件、测试与文档、风险。执行中更新计划。
- 为模型可见、成品可见或持久化的行为变化同时规划测试、文档和（如需）snapshot 更新。

### 步骤 5：实现

- 遵循 [AGENTS.md](AGENTS.md) 引用的全部规则；特别注意：注册通过 `ctx.effect()`/`ctx.on()`；事件用声明合并；switch 覆盖 discriminant 或使用 `assertNever`；错误使用结构化、可操作的报告；不新增 `as unknown`；空 catch 要写明错误和原因；注释保持局部。
- 只对静态类型无法保证的边界做运行时校验（config、model/tool JSON、持久化、worker、进程、wire）；不要为同进程类型化值添加冗余校验。
- 行为、公共接口、README/JSDoc、文档和测试一起更新。文档双语对按 [docs/i18n/README.md](docs/i18n/README.md) 同步更新并重新记录。
- 保持 fork 自定义改动可识别：独立 commit，尽量少改上游维护的文件（尤其是 `AGENTS.md`、根配置和生成文件）。本文件承载 fork 专属流程。
- 不在输出、commit、日志或文档中暴露密钥。真实 API 测试使用环境变量或根目录 `.env`（已 gitignore）。

### 步骤 6：验证

先运行覆盖改动的最小检查，再按影响面扩展；不要默认运行全量测试。常用命令：

```sh
pnpm exec vitest run packages/<group>/<pkg>/tests/<file>.spec.ts
pnpm run test:snapshot <snapshot-path> -t '<scenario>'
pnpm run doc-sync
pnpm run build:artifacts
pnpm run build:check
pnpm run build
pnpm run lint
pnpm run hygiene
git diff --check
```

- 命令选择以 [AGENTS.md](AGENTS.md) 的 "Run relevant checks locally" 和 [.agents/skills/dsh-pre-push-checks/SKILL.md](.agents/skills/dsh-pre-push-checks/SKILL.md) 为准；只列会运行的命令。
- 文档改动后按 [docs/AGENTS.md](docs/AGENTS.md) 更新双语对，并运行 `pnpm run verify-translation-pairing --write <pair>` 重新记录；冲突或改动了其中一侧时同样处理。
- 涉及构建产物、公共导出、package manifest 或构建配置时，运行 `pnpm run build` 和 `pnpm run hygiene`；涉及 UI 时按 [.agents/skills/dsh-client-ui-ux/SKILL.md](.agents/skills/dsh-client-ui-ux/SKILL.md) 的要求验证。
- 涉及模型、编辑器、CLI 或终端可见输出时，运行对应的 keyless snapshot 或可运行示例；真实 provider/agent 行为按需运行 e2e。
- 不要为了让检查通过而修改预期值、降低覆盖阈值或跳过失败用例；如果行为变更是有意的，连同测试和文档一起更新并说明原因。
- 汇报时写明实际运行的命令、结果和未运行的检查及原因。

### 步骤 7：提交与推送

```sh
git status --short
git diff
git diff --check
git add <intended-files>
git commit -m "feat(<scope>): <summary>"
git push -u origin <branch>
```

- 只提交本次任务涉及的文件；审查 diff，避免把生成的临时文件或无关改动带入。
- 提交信息沿用仓库现有风格：`feat|fix|docs|test|chore|refactor(<scope>): <summary>`；一个提交只做一件事。
- 默认只推送特性分支到 `origin`；同步上游后的 `master` 推送见步骤 2；是否把特性分支合并回 `master` 由用户决定。
- 已推送的特性分支如需改写历史，只能在该分支使用 `--force-with-lease`，且先确认没有其他协作者依赖它。

### 步骤 8：汇报与验收

完成时向用户报告：

- 目标与结果，改动文件及选择的扩展点；
- 实际运行的检查命令及结果；未运行的检查及原因；
- 尚未验证的风险、平台或环境限制；
- 分支名、提交、是否已推送到 `origin`，以及下一步（合并、上游同步等）；
- 没有达到验收标准时如实说明未完成项，不要声称完成。

## 5. 同步上游更新与冲突处理

- 每次任务开始前按步骤 2 同步。长期任务过程中如果上游有更新，再次 `git fetch --all --prune` 并根据需要合并。
- 解决冲突时先阅读上游改动意图和本地改动意图，保留双方语义；不要用批量策略丢弃任何一侧，也不要删除上游代码来消除冲突。
- 文档双语对冲突：修改 Markdown 两侧后运行 `pnpm run verify-translation-pairing --write <pair>`；生成文件冲突时重新运行生成器。
- 冲突涉及无法判断的行为、公共 API、持久化格式或大范围结构调整时，停止并向用户说明清楚，不要猜测。
- 同步或冲突解决后，重新运行受影响的最窄检查；汇报中说明同步了哪个上游提交范围。

## 6. 供用户复制的任务模板

```text
请在 DroganC/deepseek-harness 的 fork 中做二次开发。开始前先阅读根目录 AGENTS.md 和 CUSTOM_DEVELOPMENT.md，并严格按其中的步骤执行。
任务：<一句话描述目标>
约束：<允许/禁止修改的范围、必须保留的行为>
验收：<可验证的验收标准>
交付：特性分支 + 提交 + 已运行检查及结果；不要推送到 upstream，不要自动合并或推送 master。
```

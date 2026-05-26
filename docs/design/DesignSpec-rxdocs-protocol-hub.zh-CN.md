# Design Spec：RxDocs Protocol-First Documentation Hub

状态：评审草案
关联 PRD：[PRD-rxdocs-protocol-hub.zh-CN.md](../product/PRD-rxdocs-protocol-hub.zh-CN.md)
关联 Product Spec：[ProductSpec-rxdocs-protocol-hub.zh-CN.md](../product/ProductSpec-rxdocs-protocol-hub.zh-CN.md)
关联 Tech Spec：[TechSpec-rxdocs-protocol-hub.zh-CN.md](../engineering/TechSpec-rxdocs-protocol-hub.zh-CN.md)

## 1. 设计目标

RxDocs 的界面设计要传递三个核心信息：

- 这是一个多项目文档资产管理平台。
- 项目接入 RxDocs 的过程清晰、可校验、可恢复。
- 文档最终阅读体验统一、专业、适合人和 AI Agent 共同消费。

设计原则：

- 先展示真实产品能力，不做营销壳。
- 信息密度适中，偏工程工具风格。
- 入口清晰：GitHub 导入、本地连接、上传 bundle、CI publish、Agent/MCP。
- 状态明确：未接入、校验中、失败、可预览、已发布、过期。
- 错误可行动：每个错误都要告诉用户文件、原因、修复建议。
- 渲染体验保持精致，但管理界面应更克制和高效。

## 2. 信息架构

```mermaid
flowchart TD
  root["RxDocs Hub"]
  root --> dashboard["Workspace Dashboard"]
  root --> import["Import Project"]
  root --> projects["Projects"]
  root --> search["Global Search"]
  root --> settings["Workspace Settings"]

  projects --> project["Project Overview"]
  project --> docs["Rendered Docs"]
  project --> sources["Sources"]
  project --> validation["Validation Report"]
  project --> ingest["Ingest Runs"]
  project --> ai["AI and MCP"]
  project --> versions["Versions"]

  import --> github["Import from GitHub"]
  import --> local["Connect Local Project"]
  import --> upload["Upload Bundle"]
  import --> ci["CI Publish Setup"]
  import --> agent["Agent-assisted Publish"]
```

## 3. 核心界面

### 3.1 Workspace Dashboard

目的：让平台团队快速知道整个工作区的文档资产状态。

内容：

- 顶部：workspace 名称、全局搜索、Add Project。
- 项目状态摘要：Published、Failed、Stale、Draft。
- 最近导入失败列表。
- 最近发布项目列表。
- 需要处理的问题：broken links、invalid manifest、missing owner。
- Agent/MCP 接入提示。

关键交互：

- 点击 Add Project 进入接入向导。
- 点击状态卡片筛选项目。
- 点击失败记录进入 Validation Report。

### 3.2 Project List

目的：管理所有项目。

字段：

- Project name。
- Owner。
- Visibility。
- Source type。
- Last ingest。
- Status。
- Docs URL。
- Actions。

筛选：

- Status。
- Owner。
- Source type。
- Visibility。
- Stale / Failed。

### 3.3 Import Project Wizard

目的：帮助用户选择正确的接入模式。

入口卡片：

- Import from GitHub。
- Connect Local Project。
- Upload Bundle。
- CI Publish。
- Agent-assisted Publish。

每张卡片要显示：

- 适合什么场景。
- 是否会上传源码。
- 需要的权限。
- 预计耗时。

### 3.4 Connect Local Project

目的：让用户通过本地 bridge 安全预览项目文档。

界面流程：

1. 显示命令：

```npm
npx @rxdocs/cli init
npx @rxdocs/cli serve
```

1. 自动检测 `http://127.0.0.1:4777`。
2. 显示连接状态。
3. 显示检测到的项目名、manifest version、sources。
4. 显示 Preview Docs 按钮。
5. 显示 Register Project 按钮。

状态：

- Not detected。
- Detecting。
- Detected。
- Protocol incompatible。
- Connected。
- Disconnected。

### 3.5 GitHub Import

目的：从仓库 URL 直接导入。

流程：

1. 输入 repo URL。
2. 选择 public/private。
3. Fetch repo。
4. Detect docs assets。
5. Review generated manifest。
6. Validate。
7. Preview。
8. Publish。

关键状态：

- Fetching repository。
- No docs assets found。
- Manifest detected。
- Draft manifest generated。
- Validation failed。
- Ready to preview。

### 3.6 Validation Report

目的：把协议错误、路径错误、链接错误变成可修复任务。

信息结构：

- Summary：通过/失败、错误数、警告数。
- Error groups：manifest、sources、navigation、links、security、AI corpus。
- 每条错误包含：severity、file/path、message、suggested fix。
- 支持复制修复建议。
- 支持重新校验。

示例：

```txt
Error: Source path not found
Source: markdown ./docs
Fix: create ./docs or update sources[1].path in rxdocs.manifest.json
```

### 3.7 Rendered Docs

目的：最终文档阅读体验。

结构：

- 左侧：项目导航。
- 顶部：项目名、版本、搜索、Ask AI、Open in GitHub。
- 内容区：统一排版、代码块、OpenAPI、表格、callout。
- 右侧：TOC、Page actions、Copy Markdown、Open AI-readable route。

多项目导航：

- 顶部或左侧提供项目切换。
- 当前项目和版本必须清晰可见。
- 页面上显示 owner、last updated、source。

### 3.8 AI and MCP 页面

目的：让用户理解和配置 AI 消费能力。

内容：

- 项目 `llms.txt` URL。
- 项目 AI corpus 状态。
- MCP tools 可用状态。
- Agent publish instructions。
- Skill install/use instructions。
- 最近 Agent publish 记录。

### 3.9 Agent-assisted Publish

目的：把“让 Agent 发布文档”的能力显性化。

界面内容：

- 支持的 Agent：Codex、Claude Code、Cursor、其他 MCP client。
- 一键复制 MCP 配置。
- 一键复制 prompt：

```txt
Use RxDocs to scan this project, generate a manifest, validate it, publish docs, and return the hosted docs URL.
```

- 发布审批说明。
- 最近发布状态。

## 4. 关键交互流程

### 4.1 接入模式选择

```mermaid
flowchart TD
  start["User wants to add project"] --> choice{"Where are docs?"}
  choice -->|GitHub repo| github["Import from GitHub"]
  choice -->|Local machine| local["Connect Local Project"]
  choice -->|Existing artifact| upload["Upload Bundle"]
  choice -->|Production automation| ci["CI Publish"]
  choice -->|Using AI agent| agent["Agent-assisted Publish"]

  github --> validate["Validate"]
  local --> validate
  upload --> validate
  ci --> validate
  agent --> validate

  validate -->|pass| preview["Preview Docs"]
  validate -->|fail| report["Validation Report"]
  preview --> publish["Publish"]
  report --> fix["Fix and retry"]
  fix --> validate
```

### 4.2 校验错误恢复

```mermaid
sequenceDiagram
  actor User
  participant Hub as RxDocs Hub
  participant Validator as Validator
  participant Report as Validation Report

  User->>Hub: Submit manifest or source
  Hub->>Validator: Validate manifest and sources
  Validator-->>Hub: Diagnostics
  Hub->>Report: Group errors
  Report-->>User: Show file, reason, suggested fix
  User->>Hub: Apply fix or upload new manifest
  Hub->>Validator: Revalidate
  Validator-->>Hub: Pass
  Hub-->>User: Ready to preview
```

### 4.3 Agent 发布审批

```mermaid
flowchart TD
  prompt["User asks Agent to publish docs"] --> scan["Agent scans project"]
  scan --> manifest["Generate manifest"]
  manifest --> validate["Validate"]
  validate --> approval{"Publish requires approval?"}
  approval -->|yes| ask["Agent asks user to approve upload or register"]
  approval -->|no| build["Build bundle"]
  ask -->|approved| build
  ask -->|denied| stop["Stop with local report"]
  build --> publish["Publish to RxDocs Hub"]
  publish --> url["Return docs URL"]
```

## 5. 视觉与界面风格

### 管理界面

风格：

- 工程化、克制、高信息密度。
- 卡片只用于项目、错误组、导入方式等离散对象。
- 表格和状态标识要清晰。
- 避免过度营销式 hero。

色彩：

- 使用中性色作为主背景。
- 状态色必须稳定：success、warning、danger、info。
- 不要让整体变成单一紫色/蓝紫色主题。

组件：

- 导入入口用带图标的选项卡片。
- 状态用 badge。
- 动作用 icon button + tooltip。
- 搜索用 command/search dialog。
- 校验报告用分组列表。
- 危险操作需要确认。

### 文档渲染界面

风格：

- 保留精致技术文档体验。
- 内容优先。
- 代码块、API 文档、callout、tabs、TOC 保持高可读性。
- 页面 actions 不要干扰阅读。

## 6. 空状态、错误状态和加载状态

### 空状态

- No projects：显示 Add Project 和三种推荐入口。
- No docs assets found：说明可检测的资产类型，并给出 manifest 示例。
- No validation errors：显示可发布状态。
- No AI corpus：提示开启 `llm.include` 或检查 source。

### 错误状态

- GitHub fetch failed：显示 repo URL、HTTP/code、权限建议。
- Manifest invalid：显示 schema path 和修复建议。
- Local bridge disconnected：显示重试和命令。
- Publish denied：说明用户取消，不视为失败。
- Secret detected：阻断发布并展示安全说明，不显示 secret 内容。

### 加载状态

- Repository fetching。
- Source detection。
- Manifest validation。
- Ingesting pages。
- Building search index。
- Building AI corpus。
- Publishing docs URL。

## 7. Accessibility

- 所有图标按钮必须有 aria-label 和 tooltip。
- 状态色不能作为唯一信息来源。
- 表格支持键盘导航。
- Validation Report 错误要可复制。
- 搜索结果要有明确 heading 层级。
- Local Bridge 连接失败不能只用 toast，要在页面保留可读错误。

## 8. 需要确认的问题

- Hub 首页是 dashboard 还是 import wizard？如果产品早期没有项目，建议首页先显示 import wizard。
- 多项目文档阅读时，项目切换放在左侧、顶部，还是全局 command menu？
- Validation Report 是否允许直接编辑 manifest，还是只提供建议？
- Agent-assisted Publish 是否在 Hub 内做完整引导，还是主要放在文档和 Skill 中？
- 第一版是否需要团队/组织设置页？
- 是否需要为公开项目和内部项目设计不同视觉标识？

## 9. 已确认设计约束

- MVP 先以本地 Hub 和 Local Bridge 为主要体验，不要求第一版就有远程 hosted 服务。
- GitHub import 第一版只展示公开仓库导入路径；私有仓库入口可以显示为后续能力。
- Local Bridge 体验必须明确说明：它暴露的是规范化文档资产，不是任意本地文件访问。
- 发布、上传 bundle、远程注册、MCP publish 都必须有明确用户确认。
- 所有本地引导命令不得出现 Docker 或 Docker Compose。

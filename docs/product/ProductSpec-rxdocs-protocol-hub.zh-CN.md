# Product Spec：RxDocs Protocol-First Documentation Hub

状态：评审草案
关联 PRD：[PRD-rxdocs-protocol-hub.zh-CN.md](./PRD-rxdocs-protocol-hub.zh-CN.md)

## 1. 产品定义

RxDocs 是面向多项目团队的协议优先文档中心。它接收来自不同项目的文档资产声明或文档产物，统一完成协议校验、文档导入、索引生成、统一渲染、跨项目搜索、AI 可读输出和 Agent 发布协作。

一句话定位：

> 多项目文档资产的协议、注册、索引、渲染和 AI 消费层。

RxDocs 的产品边界：

- 项目侧负责产生或暴露文档资产。
- RxDocs 负责把这些资产变成可管理、可搜索、可渲染、可被 AI 消费的文档产品。
- 用户可以通过 UI、CLI、CI、GitHub、Local Bridge、MCP 和 Skill 接入。

## 2. 目标用户与核心任务

| 用户 | 核心目标 | 成功结果 |
| --- | --- | --- |
| 项目维护者 | 不搭文档站也能发布项目文档 | 拿到项目文档 URL，文档可被团队访问 |
| 平台团队 | 统一管理多个项目文档资产 | 有项目注册、状态、质量和搜索视图 |
| 文档消费者 | 快速找到可靠文档 | 可跨项目搜索、浏览、Ask AI |
| AI Agent 用户 | 让 Agent 帮忙发布文档 | Agent 返回可访问的远程文档 URL |
| 安全/管理者 | 控制私有资产和发布边界 | 有权限、审批、审计和安全错误提示 |

## 3. 用户故事

### 项目维护者

- 作为项目维护者，我希望运行一个命令即可生成 `rxdocs.manifest.json`，这样我不需要学习完整文档平台配置。
- 作为项目维护者，我希望本地预览文档，而不立刻上传源代码，这样我可以先确认效果。
- 作为项目维护者，我希望把 README、docs 目录和 OpenAPI 文件一起发布，这样项目文档更完整。
- 作为项目维护者，我希望看到校验错误和修复建议，这样我能快速修复路径、导航和协议问题。
- 作为项目维护者，我希望发布后拿到一个稳定 URL，这样我可以把它发给同事或用户。

### 平台团队

- 作为平台团队，我希望看到所有项目的文档状态，这样我知道哪些项目已接入、失败或过期。
- 作为平台团队，我希望强制 manifest schema 和协议版本，这样团队接入方式一致。
- 作为平台团队，我希望支持 GitHub 导入、CI publish、本地 bridge 和 bundle 上传，这样不同成熟度项目都能接入。
- 作为平台团队，我希望记录 owner、source、版本和上次成功导入时间，这样文档资产可追责。

### 文档消费者

- 作为工程师，我希望在一个入口搜索所有项目文档，这样我不用知道文档在哪个仓库。
- 作为工程师，我希望可以按项目、版本、source 类型筛选文档，这样搜索结果更准确。
- 作为工程师，我希望文档页面保持统一阅读体验，这样跨项目阅读不会割裂。
- 作为工程师，我希望能复制 AI-readable 文档或使用 Ask AI，这样我能把文档交给 Agent 使用。

### AI Agent 用户

- 作为 Agent 用户，我希望对 Agent 说“帮我发布当前项目文档”，这样我不用手动配置平台。
- 作为 Agent 用户，我希望 Agent 能扫描项目、生成 manifest、校验并发布，这样文档发布成为一个可自动化任务。
- 作为 Agent 用户，我希望 Agent 最终返回远程文档 URL 和校验说明，这样我能确认交付结果。

## 4. 产品架构

```mermaid
flowchart TD
  user["Human User"] --> hub["RxDocs Hub"]
  agent["AI Agent"] --> mcp["RxDocs MCP"]
  mcp --> hub

  subgraph project["Project Side"]
    repo["Repository"]
    manifest["rxdocs.manifest.json"]
    bridge["Local Bridge API"]
    bundle[".rxdocs Bundle"]
    ci["CI Publish"]
  end

  repo --> manifest
  repo --> bundle
  repo --> bridge
  ci --> bundle

  subgraph ingest["RxDocs Ingestion"]
    registry["Project Registry"]
    validator["Protocol Validator"]
    adapters["Source Adapters"]
    model["Document Asset Model"]
  end

  hub --> registry
  hub --> validator
  bridge --> validator
  bundle --> validator
  manifest --> validator
  validator --> adapters
  adapters --> model

  subgraph product["Product Surfaces"]
    docs["Rendered Docs"]
    search["Search"]
    ai["AI Corpus and llms.txt"]
    report["Validation Report"]
    dashboard["Project Dashboard"]
  end

  model --> docs
  model --> search
  model --> ai
  model --> report
  registry --> dashboard
```

## 5. 核心入口

### 5.1 GitHub 导入

第一版适用于公开仓库。长期支持授权后的私有仓库。用户给出仓库 URL，RxDocs 自动检测文档资产，生成草稿 manifest，执行校验并预览。

MVP 支持：

- 公开 GitHub repo URL。
- README、docs 目录、OpenAPI 文件检测。
- 生成 manifest 草稿。
- 导入状态和错误反馈。

后续支持：

- GitHub App。
- 私有仓库。
- webhook 自动刷新。
- PR preview。

### 5.2 本地桥接

适用于不想上传源代码、但想用远程 Hub 预览项目文档的用户。

用户运行：

```npm
npx @rxdocs/cli init
npx @rxdocs/cli serve
```

Hub 连接：

```txt
http://127.0.0.1:4777
```

本地 bridge 暴露规范化文档数据，而不是让远程服务器直接读取用户本地路径。

### 5.3 Bundle 上传

适用于离线导入或轻量试用。用户上传 zip、文件夹或 `.rxdocs/bundle`，RxDocs 解包、校验、预览。

### 5.4 CI 发布

适用于生产项目。CI 生成 bundle 并调用 publish API。Hub 接收后生成正式文档。

### 5.5 MCP 和 Skill 发布

适用于 AI Agent 工作流。Agent 使用 MCP 工具扫描、生成 manifest、校验、构建或发布，最后返回文档 URL。

## 6. 关键流程图

### 本地桥接预览

```mermaid
sequenceDiagram
  actor User
  participant CLI as RxDocs CLI
  participant Local as Local Bridge
  participant Browser as Browser
  participant Hub as RxDocs Hub

  User->>CLI: rxdocs init
  CLI-->>User: create or update manifest
  User->>CLI: rxdocs serve
  CLI->>Local: start localhost API
  User->>Browser: open RxDocs Hub
  Browser->>Local: GET /api/rxdocs/info
  Local-->>Browser: project and protocol info
  Browser->>Local: GET /api/rxdocs/manifest
  Browser->>Local: GET /api/rxdocs/pages
  Browser->>Hub: render with local bridge source
  Hub-->>Browser: docs UI shell and renderer
```

### GitHub 导入

```mermaid
flowchart TD
  start["Enter GitHub URL"] --> fetch["Clone or download repository"]
  fetch --> detect["Detect docs assets"]
  detect --> draft["Generate draft manifest if missing"]
  draft --> validate["Validate protocol and sources"]
  validate -->|pass| ingest["Ingest into document model"]
  validate -->|fail| report["Show validation report"]
  ingest --> render["Render project docs"]
  render --> publish["Create project URL"]
```

### Agent 辅助发布

```mermaid
sequenceDiagram
  actor User
  participant Agent as AI Agent
  participant Skill as RxDocs Skill
  participant MCP as RxDocs MCP
  participant Hub as RxDocs Hub

  User->>Agent: Publish docs for this project
  Agent->>Skill: load workflow guidance
  Agent->>MCP: rxdocs_scan_project
  MCP-->>Agent: detected sources
  Agent->>MCP: rxdocs_generate_manifest
  Agent->>MCP: rxdocs_validate_manifest
  MCP-->>Agent: validation result
  Agent->>MCP: rxdocs_publish_bundle
  MCP->>Hub: publish normalized docs asset
  Hub-->>MCP: project status and docs URL
  MCP-->>Agent: docs URL
  Agent-->>User: Published docs URL and notes
```

## 7. MVP 功能范围

必须有：

- 本地服务器优先的 MVP：先支持本地 Hub + Local Bridge，后续再上远程服务器。
- Manifest schema v0.1。
- `@rxdocs/protocol` 校验能力。
- `@rxdocs/cli init`。
- `@rxdocs/cli validate`。
- `@rxdocs/cli serve`。
- Local Bridge API。
- GitHub public repo import。
- Markdown / README / OpenAPI source adapters。
- Project registry basic list。
- 单项目渲染。
- 多项目 dashboard 初版。
- 校验报告页面。
- 项目级 search records。
- 项目级 AI-readable text。
- MCP 工具契约草案。
- RxDocs Skill 草案。

暂不做：

- 本地 Docker 相关能力、安装、运行或验证。
- 完整权限系统。
- 私有 GitHub App。
- 多租户计费。
- 完整 CMS 编辑。
- 自动生成完美文档。
- 全量 source adapter。

## 8. 产品需求

| 编号 | 需求 | 优先级 |
| --- | --- | --- |
| P1 | 用户可以创建或导入项目 | Must |
| P2 | 用户可以通过 manifest 声明 docs sources | Must |
| P3 | 用户可以校验 manifest 并看到错误 | Must |
| P4 | 用户可以通过 Local Bridge 预览项目 | Must |
| P5 | 用户可以通过 GitHub URL 导入公开仓库 | Must |
| P6 | 用户可以渲染 README、Markdown、OpenAPI | Must |
| P7 | 用户可以在 Hub 中查看多项目列表 | Must |
| P8 | 用户可以获得项目文档 URL | Must |
| P9 | Agent 可以通过 MCP 发布文档并返回 URL | Should |
| P10 | 用户可以上传 bundle | Should |
| P11 | CI 可以 publish bundle | Should |
| P12 | 用户可以跨项目搜索 | Should |
| P13 | 用户可以查看文档质量报告 | Should |
| P14 | 用户可以配置 owner 和 visibility | Could |

## 9. 成功指标

- Time to first preview：首次预览小于 10 分钟。
- Valid import rate：公开 GitHub 仓库导入成功率大于 80%。
- Manifest fix rate：校验错误能被用户根据报告修复的比例大于 70%。
- Agent handoff success：Agent 发布流程能返回可访问 URL 的比例大于 80%。
- Search usefulness：用户点击搜索结果的比例大于 30%。
- Render coverage：README、Markdown、OpenAPI 三类 source 的基础渲染通过率大于 95%。

## 10. 需要确认的问题

- 项目 URL 的最终路径格式是什么，例如 `/projects/:projectId` 还是 `/w/:workspace/:project`？
- 是否需要在 MVP 中支持中文文档和英文文档的 locale 路由？

## 11. 已确认产品决策

- MVP 先使用本地服务器形态：本地 Hub + Local Bridge，后续再上远程服务器。
- GitHub import 第一版只支持公开仓库。
- Local Bridge 第一版只暴露规范化文档资产，不提供任意原始文件读取。
- Renderer adapter 第一版直接对接现有 RxDocs 渲染能力，不通过生成临时 source 文件作为主路径。
- MCP publish 必须在发布、上传或注册前要求用户确认。
- 本项目禁止在本机使用、安装或运行任何 Docker 相关能力。

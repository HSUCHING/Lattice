# PRD：RxDocs 协议优先的多项目文档管理平台

状态：评审草案
负责人：产品 / 工程

## 1. 摘要

RxDocs 是面向多项目团队的协议优先文档管理平台。项目可以通过 manifest、本地桥接服务、上传 bundle、GitHub 导入、CI 发布流程，或面向 AI Agent 的 MCP 工作流暴露文档资产。RxDocs 负责统一校验、索引、渲染、搜索和管理这些文档。

目标不是让每个项目都搭建自己的文档站，而是让每个项目通过统一协议发布“文档能力”。RxDocs 则负责为人类用户、团队和 AI Agent 提供统一的文档产品体验。

## 2. 产品概念与定位

RxDocs 是一个多项目文档资产管理平台。它的核心概念是：文档不应该只是某个仓库里的零散文件，也不应该只是每个项目各自维护的网站；文档应该被当作可发布、可版本化、可校验、可搜索、可被 AI 消费的项目资产。

产品定位是：

> Protocol-first documentation hub for multi-project teams.

用中文表达就是：RxDocs 是面向多项目团队的协议优先文档中心，是多项目文档资产的协议、注册、索引、渲染和 AI 消费层。

RxDocs 围绕五个核心概念构建：

- 协议：每个项目都可以通过 `rxdocs.manifest.json`、bundle、本地桥接或受支持的导入路径描述自己的文档资产。
- 注册：Hub 知道有哪些项目、文档从哪里来、谁负责、当前发布的是哪个版本、最近一次导入是否健康。
- 索引：文档会被转换为结构化记录，用于导航、搜索、链接、质量检查、AI 上下文和未来的图谱视图。
- 渲染：Hub 用统一、精致的文档体验展示所有项目。
- AI 消费：人和 Agent 消费同一份文档来源，通过搜索、`llms.txt`、MCP 工具和 Agent 工作流使用文档。

RxDocs 不只是渲染器，也不是 CMS、Wiki 或通用文件浏览器。它是一个文档基础设施产品，把分散在各项目中的文档资产转化为一个可管理的文档系统。

### 核心产品对象

- Workspace：组织或团队级容器。
- Project：一个服务、库、SDK、产品或工具，对应一组文档资产。
- Manifest：协议文件，声明项目身份、source、挂载路径、导航、版本、搜索、AI 纳入规则、负责人和权限。
- Source：文档输入来源，例如 README、Markdown、OpenAPI、Typedoc、Storybook、changelog 或静态资源。
- Bundle：用于上传或 CI 发布的可移植生成产物。
- Local Bridge：本地 HTTP API，用于预览和注册规范化后的文档资产。
- Registry Entry：Hub 侧的项目记录，包含 source、状态、负责人和当前渲染 URL。
- Rendered Docs：面向人的文档阅读页面。
- Search Index：项目级和工作区级文档的结构化搜索表示。
- AI Corpus：供 `llms.txt`、MCP 和 Ask AI 流程使用的 AI 可读表示。

## 3. 联系人

| 名称 | 角色 | 说明 |
| --- | --- | --- |
| 产品负责人 | 产品方向 | 定义目标用户、产品范围和成功指标 |
| 工程负责人 | 平台架构 | 负责协议、导入、注册、渲染和部署 |
| 设计负责人 | 用户体验 | 负责信息架构、用户流程和视觉系统 |
| 早期项目维护者 | 试点客户 | 提供真实仓库、文档资产和反馈 |
| 安全评审人 | 风险与访问控制 | 评审本地桥接、GitHub 导入、鉴权和私有文档处理 |
| Agent 集成负责人 | MCP 与 Skill | 负责 AI Agent 工作流、MCP 工具和文档发布交付 |

## 4. 背景

现代工程团队会产出很多形态的文档：README、Markdown 指南、OpenAPI 规范、SDK 引用、changelog、架构说明、生成的 API 文档、设计文档和运维手册。这些资产通常分散在不同仓库里，也由不同团队负责。

常见做法是让每个项目自己搭建或维护文档站。这会带来重复配置、设计不一致、搜索分散、负责人不清晰、AI 消费困难等问题。文档也容易变成项目边缘任务，而不是被系统管理的产品资产。

RxDocs 要在平台层解决这个问题。项目只需要声明或暴露自己的文档资产；RxDocs 负责校验、导入、路由、渲染、搜索、AI 可读输出和长期管理。

### 设计参考

RxDocs 是一个新的独立产品，但它的设计吸收了两个成熟项目的经验：

- [Fumadocs](https://github.com/fuma-nama/fumadocs)：参考其高质量文档渲染体验、MDX-first 内容组织、OpenAPI 展示、搜索和 AI 可读文档路由。
- [GitNexus](https://github.com/abhigyanpatwari/GitNexus)：参考其本地桥接模式，即远程 Web 体验可以连接到本地项目服务，由本地服务通过 API 暴露结构化项目数据。

RxDocs 会把这些思路内化为自己的产品模型：面向多项目文档资产的文档协议、项目注册中心、导入层、统一渲染器和 AI 消费层。

AI 编程 Agent 也会成为重要入口。用户应该可以直接对 Agent 说“帮我把当前项目发布成文档”，Agent 随后扫描仓库、生成 manifest、校验、发布或注册项目，并返回一个已经渲染好的远程文档 URL。这个能力需要一套正式的 MCP 工具和 Skill 工作流，而不只是一个人类用户点击的界面。

为什么现在做：

- 团队越来越需要同时面向人和 AI Agent 的文档。
- 多仓库系统让分散的文档站越来越难发现和维护。
- README、Markdown、OpenAPI、Typedoc、Storybook、changelog、schema 文件本来就已经是文档资产，但它们分散在各处。
- 协议优先的文档层可以把这些分散资产变成一个可管理的文档产品。

## 5. 目标

把 RxDocs 构建成一个可以导入多项目文档、通过统一协议校验、并用统一体验渲染的文档管理平台。

产品需要帮助团队回答：

- 我们有哪些项目文档？
- 哪些文档已经过期、断链、缺失或没人负责？
- 一个项目如何发布文档，而不必自己搭建文档站？
- 人类用户和 AI Agent 如何消费同一个事实来源？
- API 文档、使用指南、README、生成文档和架构说明如何进入同一套导航？
- 用户如何让 AI Agent 帮忙发布文档，并拿到一个可访问的远程 URL？

### 关键结果

第一个可用版本需要达到：

- KR1：用户可以至少通过 3 种来源接入文档：本地桥接、上传 bundle、GitHub 仓库。
- KR2：包含 Markdown 和 OpenAPI 的项目，可以不创建自定义文档应用而直接在 RxDocs 渲染。
- KR3：RxDocs 可以校验 `rxdocs.manifest.json`，并对缺失文件、无效挂载路径、不支持版本、错误 source 声明给出可行动错误。
- KR4：Hub 页面可以展示至少 3 个项目，并支持独立导航、项目元数据和搜索范围。
- KR5：项目级和工作区级的 AI 可读输出可以生成。
- KR6：新项目可以在 10 分钟内通过 CLI 或 GitHub 导入完成首次预览。
- KR7：MCP 工作流可以扫描项目、创建或校验 manifest、发布文档，并返回托管 URL。
- KR8：RxDocs Skill 可以指导 AI Agent 完成本地桥接、GitHub 导入、bundle 发布和错误恢复。

## 6. 目标用户

### 主要用户：多项目工程团队

这些团队维护很多服务、包、SDK、API 和内部工具。他们希望有一个地方统一查看和搜索文档，而不是让每个仓库都维护一个文档应用。

核心任务：

- 发布多个仓库的文档。
- 让 API 和指南文档可发现。
- 给工程师和 AI Agent 提供可靠上下文。
- 跟踪文档负责人和新鲜度。

### 次要用户：平台团队

平台团队希望提供一个低摩擦的统一文档平台，让其他团队可以很容易接入。他们关心协议稳定性、校验、访问控制和自动化。

核心任务：

- 定义文档标准。
- 提供共享文档平台。
- 减少各仓库重复配置。
- 强制执行质量检查。

### 次要用户：开源维护者

开源维护者可能希望拥有精致的文档站，但不想采用复杂的文档框架。他们可以先通过 GitHub 导入或 manifest 发布开始。

核心任务：

- 把 README、docs 目录和 OpenAPI 文件变成可浏览站点。
- 避免维护文档基础设施。
- 让用户和 AI 工具更容易消费文档。

### 次要用户：AI Agent 用户

这些用户通过 Codex、Claude Code、Cursor 或其他 Agent 工具工作。他们希望 Agent 能从当前项目自动发布有用文档，而不需要自己学习 RxDocs 协议。

核心任务：

- 让 Agent 发布项目文档。
- 让 Agent 检查 README、docs 目录、OpenAPI 文件和生成资产。
- 拿到一个托管好的文档 URL。
- 后续可以搜索或提问已渲染文档。

## 7. 价值主张

### 对项目维护者

- 不需要搭建完整文档站。
- 可以从已有资产开始：README、Markdown、OpenAPI、Typedoc、Storybook、changelog 和 schema 文件。
- 发布前可以获得校验和预览。
- 项目仍然拥有文档源文件，渲染和管理交给 RxDocs。

### 对文档消费者

- 跨项目获得一致的阅读体验。
- 可以全局搜索，也可以只搜索某个项目。
- 可以在同一份文档上使用 AI。
- 可以看到版本、负责人、来源、新鲜度和可信度信号。

### 对平台负责人

- 得到的是协议，而不是一次次文档迁移。
- 可以支持多种接入模式，而不需要改变渲染器。
- 可以统一执行质量、兼容性和访问规则。
- 可以形成长期的组织级文档资产图谱。

### 对 AI Agent 工作流

- Agent 获得稳定工具，而不是脆弱的纯命令行流程。
- Agent 可以把真实文档 URL 作为最终交付。
- 团队可以标准化 Agent 发布和校验文档的方式。
- 同一个协议可以服务 CLI、UI、CI、MCP 和 Skill。

### 差异化

RxDocs 不只是文档渲染器，也不只是 Wiki。它是文档资产的协议和管理平台。

相比普通文档框架，RxDocs 更容易被多个项目接入。相比 Wiki，RxDocs 更贴近源代码仓库中的真实资产。相比纯 AI 代码理解工具，RxDocs 优先产出精致的人类可读文档，同时兼顾 AI 消费。

## 8. 解决方案

### 8.1 核心产品思路

RxDocs 定义一套文档协议。项目可以通过多个入口暴露文档资产。RxDocs 导入这些资产、校验它们、转换成统一文档模型，并用现有精致文档 UI 渲染。

协议核心包括：

- `rxdocs.manifest.json`：项目身份、文档来源、导航、版本、搜索、AI 纳入规则、负责人和权限。
- `/.well-known/rxdocs.json`：可选的服务发现端点。
- `.rxdocs/bundle`：可选的生成产物，用于上传或 CI 发布。
- 本地桥接 API：本地 HTTP 服务，让 Hub 可以在不上传源代码的情况下预览项目文档。
- RxDocs MCP Server：提供给 Agent 调用的扫描、校验、导入、发布、状态查询和 URL 获取工具。
- RxDocs Skill：指导 Agent 如何使用协议和 MCP 工具的标准工作流。

### 8.2 关键用户流程

#### 流程 A：从 GitHub 导入

1. 用户输入公开 GitHub 仓库 URL，或为私有仓库安装 GitHub App。
2. RxDocs clone 或下载仓库。
3. RxDocs 检测 README、docs 目录、OpenAPI 文件和已知生成文档。
4. 如果没有 manifest，RxDocs 创建草稿 manifest。
5. 用户检查检测结果。
6. RxDocs 校验、索引并渲染项目。

#### 流程 B：连接本地项目

1. 用户在项目里运行 `npx @rxdocs/cli init`。
2. CLI 检测文档资产，并创建或更新 `rxdocs.manifest.json`。
3. 用户运行 `npx @rxdocs/cli serve`。
4. RxDocs Hub 检测 `http://127.0.0.1:4777`，或用户手动输入地址。
5. Hub 通过本地桥接读取 manifest、页面、资产和索引。
6. 用户预览文档，并可选择注册项目。

#### 流程 C：上传文档 bundle

1. 用户上传文件夹、zip 或 `.rxdocs/bundle`。
2. RxDocs 在安全工作区中解压。
3. RxDocs 校验 manifest 和 sources。
4. 用户预览文档。
5. 用户发布，或下载校验反馈。

#### 流程 D：CI 发布

1. 项目 CI 运行 `rxdocs build`。
2. CI 生成带校验信息的 `.rxdocs/bundle`。
3. CI 运行 `rxdocs publish --token`。
4. RxDocs Hub 接收 bundle、校验并更新项目。

#### 流程 E：通过 MCP 和 Skill 的 Agent 辅助发布

1. 用户要求 AI Agent 为当前项目发布文档。
2. Agent 遵循 RxDocs Skill，并调用 RxDocs MCP 工具。
3. MCP 工具扫描项目资产，并创建或更新 `rxdocs.manifest.json`。
4. MCP 工具校验 manifest，如有问题则返回可行动错误。
5. MCP 工具构建 docs bundle，或注册 GitHub / 本地桥接来源。
6. RxDocs Hub 导入并渲染项目。
7. Agent 返回托管文档 URL 和校验说明。

### 8.3 关键功能

#### Manifest 协议

定义稳定 schema，覆盖项目身份、文档来源、挂载路径、导航、版本、搜索、AI 纳入规则和负责人。

#### Source 适配器

首批支持：

- Markdown 目录
- README
- OpenAPI
- 静态资源

未来支持：

- Typedoc
- Storybook
- Changelog
- JSON Schema
- AsyncAPI
- 自定义生成文档

#### 注册中心

存储已注册项目、source 类型、版本、负责人、导入状态、最近成功构建、校验错误和发布历史。

#### 渲染器

保留 RxDocs 自身的人类阅读体验。渲染器应该消费统一文档模型，而不是假设只有一个本地 docs 目录。

#### 搜索与 AI

从同一个文档模型生成搜索记录和 AI 可读文本。支持项目级搜索和工作区级搜索。

#### MCP 工具

暴露一组受控的 Agent 可调用工具：

- `rxdocs_scan_project`
- `rxdocs_generate_manifest`
- `rxdocs_validate_manifest`
- `rxdocs_connect_local_bridge`
- `rxdocs_import_github_repo`
- `rxdocs_build_bundle`
- `rxdocs_publish_bundle`
- `rxdocs_get_project_status`
- `rxdocs_get_doc_url`
- `rxdocs_search_docs`

#### RxDocs Skill

提供 Agent 工作流，说明：

- 什么时候使用 RxDocs。
- 如何检测文档资产。
- 如何选择本地桥接、GitHub 导入、上传 bundle 或 CI 发布。
- 如何从校验错误中恢复。
- 如何把最终文档 URL 返回给用户。

#### 校验

返回清晰错误：

- manifest schema 无效。
- 协议版本不支持。
- 文件缺失。
- 挂载路径重复。
- 导航断裂。
- 链接损坏。
- 负责人缺失。
- 路径不安全。
- 私有资产被错误纳入公开文档。

### 8.4 第一版非目标

- 完整 CMS 编辑体验。
- 大型企业级复杂权限系统。
- 从代码自动生成完美文档。
- 支持所有框架和所有生成文档格式。
- 实时协作。
- 替代源代码仓库中的文档。
- 让 Agent 在没有用户批准的情况下访问私有文件或发布内容。

### 8.5 假设

- 大多数项目至少已经有 README、docs 目录、OpenAPI 文件或生成文档。
- 项目团队更在意低摩擦接入，而不是第一天就拥有完美协议。
- 本地桥接可以提高隐私保护，并减少预览阶段上传源代码的需要。
- 对公开仓库来说，GitHub 导入会是最简单的入口。
- 现有 RxDocs 渲染质量是核心优势，必须保留。
- Agent-native 发布只有在能返回真实 URL 和清晰校验反馈时才有价值。

## 9. 发布计划

### 版本 0：规划与协议草案

交付：

- PRD
- Product Spec
- Technical Spec
- Design Spec
- Evaluation Spec
- 初始 manifest 示例
- 架构 notes

### 版本 1：本地协议原型

交付：

- 带 schema 和 validator 的 `@rxdocs/protocol`
- `@rxdocs/cli init`
- `@rxdocs/cli validate`
- `@rxdocs/cli serve`
- 本地桥接 API
- Markdown 和 OpenAPI source 支持
- Hub 对单个本地项目的预览
- MCP 工具契约草案
- RxDocs Skill 工作流草案

### 版本 2：多项目 Hub

交付：

- 项目注册中心
- 多项目导航
- 项目级搜索
- 工作区级搜索
- 校验报告 UI
- GitHub 公开仓库导入
- 单个本地项目的 Agent 辅助发布流程

### 版本 3：发布与自动化

交付：

- CI bundle 发布
- 私有仓库 GitHub App
- Webhook 刷新
- 版本化文档
- 基础负责人和新鲜度信号
- 项目级与工作区级 `llms.txt`
- MCP 发布工具
- Agent 工作流返回托管文档 URL

### 版本 4：质量与规模化

交付：

- 断链检查
- 过期文档检测
- 权限模型
- 更多 source 适配器
- AI 辅助文档草稿生成
- 文档资产图谱
- 组织级 Agent 策略和审批流

## 开放问题

- 托管版 RxDocs 应该存储源文件、规范化页面，还是只存储生成 bundle？
- 什么是最小但有用的 manifest？
- `rxdocs.manifest.json` 是否必须存在，还是 detection-only 模式也能发布草稿项目？
- 第一版如何处理私有文档？
- Hub 第一版是否支持多组织 / 多工作区？
- AI 生成能力应该进入第一版，还是第一版只做 AI 消费？
- MCP 发布应该支持 GitHub 导入、bundle 上传、本地桥接，还是三者都支持？
- RxDocs Skill 应该如何处理私有仓库和 secrets？

## 已确认决策

- MVP 先使用本地服务器体验：本地 Hub + Local Bridge，后续再上远程服务器。
- GitHub import v1 先支持公开仓库。
- Local Bridge v1 只暴露规范化文档资产，不提供任意原始文件读取。
- Renderer v1 直接对接现有 RxDocs 渲染能力；临时 source 生成只作为 fallback 或调试路径。
- MCP publish、bundle 上传和远程注册必须要求用户明确确认。
- 本地开发和评估不得安装、运行或依赖 Docker / Docker Compose。

## Manifest 草案示例

```json title="rxdocs.manifest.json" tab="Manifest"
{
  "schemaVersion": "0.1",
  "project": {
    "id": "billing-service",
    "name": "Billing Service",
    "repository": "https://github.com/acme/billing-service",
    "owner": "platform-team"
  },
  "sources": [
    {
      "type": "readme",
      "path": "./README.md",
      "mount": "/billing/overview"
    },
    {
      "type": "markdown",
      "path": "./docs",
      "mount": "/billing"
    },
    {
      "type": "openapi",
      "path": "./openapi.yaml",
      "mount": "/billing/api"
    }
  ],
  "navigation": {
    "mode": "auto"
  },
  "search": {
    "enabled": true
  },
  "llm": {
    "include": true
  }
}
```

# Tech Spec：RxDocs Protocol-First Documentation Hub

状态：评审草案
关联 PRD：[PRD-rxdocs-protocol-hub.zh-CN.md](../product/PRD-rxdocs-protocol-hub.zh-CN.md)
关联 Product Spec：[ProductSpec-rxdocs-protocol-hub.zh-CN.md](../product/ProductSpec-rxdocs-protocol-hub.zh-CN.md)

## 1. 技术目标

构建一个协议优先的多项目文档平台，使 RxDocs 可以从 GitHub、本地桥接、bundle 上传、CI publish 和 MCP 工作流中接收文档资产，并统一转换成 Document Asset Model，再由现有文档渲染体验进行展示、搜索和 AI 消费。

技术目标：

- 协议稳定：manifest schema 可版本化、可校验、可演进。
- 输入解耦：source adapters 隔离 README、Markdown、OpenAPI、未来 Typedoc/Storybook 等来源。
- 渲染解耦：renderer 消费统一文档模型，而不是直接绑定某个 repo 目录。
- 本地安全：Local Bridge 只暴露受控 API，避免远程服务直接读取本机路径。
- Agent-ready：MCP tools 与 CLI 共享核心能力，避免重复实现。
- 可观测：每次 ingest、validate、publish 都有状态、错误和审计记录。

已确认技术约束：

- MVP 先以本地服务器形态构建，后续再部署到远程服务器。
- 第一版 GitHub import 只支持公开仓库。
- Local Bridge 只暴露规范化文档资产，不提供任意原始文件读取。
- Renderer 第一版直接对接现有 RxDocs 渲染能力。
- MCP publish、远程注册、上传 bundle 前必须要求用户确认。
- 本项目禁止在本机安装、运行或依赖任何 Docker 相关能力；本地验证只使用 Node/CLI/测试命令。

## 2. 建议工程结构

基于当前 monorepo 继续演进，新增 hub 和协议相关包。

```txt
apps/
  docs/                         # 当前文档站和渲染体验基线
  hub/                          # 新的 RxDocs 多项目文档 Hub

packages/
  protocol/                     # manifest schema, types, validator
  cli/                          # rxdocs init/validate/serve/build/publish
  local-bridge/                 # localhost API server
  ingest/                       # source adapters and ingest pipeline
  registry/                     # project registry domain logic
  document-model/               # normalized document asset model
  renderer/                     # model -> RxDocs renderer source
  search/                       # search records and indexes
  ai/                           # llms.txt, chunks, AI corpus
  mcp/                          # MCP server and tool bindings
  skill/                        # RxDocs skill artifact and workflow docs
```

第一阶段可以合并一些包以降低成本，但边界应该先设计清楚。

## 3. 总体技术架构

```mermaid
flowchart TD
  subgraph clients["Clients"]
    ui["Hub UI"]
    cli["RxDocs CLI"]
    agent["AI Agent"]
    ci["CI Runner"]
  end

  subgraph ingress["Ingress"]
    github["GitHub Import"]
    upload["Bundle Upload"]
    bridge["Local Bridge"]
    publish["Publish API"]
    mcp["MCP Server"]
  end

  subgraph core["Core Services"]
    protocol["Protocol Validator"]
    ingest["Ingest Pipeline"]
    registry["Registry Service"]
    model["Document Model Service"]
    render["Renderer Adapter"]
    search["Search Indexer"]
    ai["AI Corpus Builder"]
  end

  subgraph storage["Storage"]
    db["Relational DB"]
    object["Object Storage"]
    index["Search Index"]
    cache["Cache"]
  end

  ui --> github
  ui --> upload
  ui --> bridge
  cli --> bridge
  cli --> publish
  ci --> publish
  agent --> mcp

  github --> protocol
  upload --> protocol
  bridge --> protocol
  publish --> protocol
  mcp --> protocol

  protocol --> ingest
  ingest --> model
  model --> render
  model --> search
  model --> ai
  ingest --> registry

  registry --> db
  model --> object
  search --> index
  ai --> object
  render --> cache
```

## 4. 核心对象设计

### 4.1 Domain Objects

```mermaid
classDiagram
  class Workspace {
    id
    slug
    name
    createdAt
    updatedAt
  }

  class Project {
    id
    workspaceId
    slug
    name
    owner
    repositoryUrl
    visibility
    createdAt
    updatedAt
  }

  class Manifest {
    id
    projectId
    schemaVersion
    rawJson
    normalizedJson
    validationStatus
    createdAt
  }

  class Source {
    id
    projectId
    type
    path
    mount
    config
    status
  }

  class IngestRun {
    id
    projectId
    trigger
    status
    startedAt
    finishedAt
    errorSummary
  }

  class DocumentPage {
    id
    projectId
    versionId
    sourceId
    path
    url
    title
    description
    contentRef
    hash
  }

  class SearchRecord {
    id
    projectId
    pageId
    title
    body
    tags
    weight
  }

  class AICorpusChunk {
    id
    projectId
    pageId
    textRef
    tokenEstimate
    visibility
  }

  Workspace "1" --> "*" Project
  Project "1" --> "*" Manifest
  Project "1" --> "*" Source
  Project "1" --> "*" IngestRun
  Project "1" --> "*" DocumentPage
  DocumentPage "1" --> "*" SearchRecord
  DocumentPage "1" --> "*" AICorpusChunk
```

### 4.2 Manifest v0.1

最小协议：

```ts title="rxdocs.manifest.ts" tab="Protocol Types"
export interface RxDocsManifestV01 {
  schemaVersion: '0.1';
  project: {
    id: string;
    name: string;
    owner?: string;
    repository?: string;
    description?: string;
  };
  sources: Array<
    | { type: 'readme'; path: string; mount: string }
    | { type: 'markdown'; path: string; mount: string; include?: string[]; exclude?: string[] }
    | { type: 'openapi'; path: string; mount: string }
  >;
  navigation?: {
    mode: 'auto' | 'manual';
    items?: unknown[];
  };
  search?: {
    enabled: boolean;
  };
  llm?: {
    include: boolean;
    exclude?: string[];
  };
}
```

### 4.3 Document Asset Model

统一文档模型应避免绑定 MDX 文件系统。建议第一版包含：

```ts title="document-asset.ts" tab="Document Model"
export interface DocumentAsset {
  project: ProjectIdentity;
  manifest: NormalizedManifest;
  pages: DocumentPageAsset[];
  navTree: NavNode[];
  assets: StaticAssetRef[];
  searchRecords: SearchRecordAsset[];
  aiChunks: AICorpusChunkAsset[];
  diagnostics: Diagnostic[];
}

export interface DocumentPageAsset {
  id: string;
  sourceId: string;
  sourceType: 'readme' | 'markdown' | 'openapi';
  path: string;
  url: string;
  title: string;
  description?: string;
  format: 'markdown' | 'mdx' | 'openapi-operation' | 'openapi-overview';
  content: string;
  frontmatter?: Record<string, unknown>;
  links: LinkRef[];
}
```

## 5. 状态设计

### 5.1 Project 状态

```mermaid
stateDiagram-v2
  [*] --> Draft
  Draft --> Validating: manifest submitted
  Validating --> ReadyToIngest: valid
  Validating --> Invalid: validation failed
  Invalid --> Validating: user fixes manifest
  ReadyToIngest --> Ingesting: ingest started
  Ingesting --> Published: ingest succeeded
  Ingesting --> Failed: ingest failed
  Published --> Ingesting: refresh
  Published --> Archived: archive project
  Failed --> Ingesting: retry
  Archived --> [*]
```

### 5.2 IngestRun 状态

```mermaid
stateDiagram-v2
  [*] --> Queued
  Queued --> Fetching
  Fetching --> Validating
  Validating --> Adapting
  Adapting --> BuildingModel
  BuildingModel --> Indexing
  Indexing --> Rendering
  Rendering --> Succeeded
  Fetching --> Failed
  Validating --> Failed
  Adapting --> Failed
  BuildingModel --> Failed
  Indexing --> Failed
  Rendering --> Failed
  Succeeded --> [*]
  Failed --> [*]
```

### 5.3 Local Bridge 连接状态

```mermaid
stateDiagram-v2
  [*] --> NotDetected
  NotDetected --> Detected: localhost responds
  Detected --> Handshaking: user connects
  Handshaking --> Connected: protocol compatible
  Handshaking --> Rejected: incompatible or denied
  Connected --> Disconnected: server stops
  Disconnected --> Detected: server returns
  Rejected --> NotDetected: reset
```

## 6. Local Bridge API

本地 bridge 运行在：

```txt
http://127.0.0.1:4777
```

第一版 API：

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/rxdocs/info` | 获取 bridge 版本、项目名、协议版本 |
| GET | `/api/rxdocs/manifest` | 返回 manifest |
| POST | `/api/rxdocs/validate` | 返回校验结果 |
| GET | `/api/rxdocs/sources` | 返回 source 列表 |
| GET | `/api/rxdocs/pages` | 返回规范化页面列表 |
| GET | `/api/rxdocs/assets/:id` | 返回受控静态资源 |
| GET | `/api/rxdocs/search-index` | 返回本地生成的搜索记录 |
| GET | `/api/rxdocs/ai-corpus` | 返回 AI-readable 文档文本 |

安全约束：

- 默认只监听 `127.0.0.1`。
- 不暴露任意文件读取 API。
- 所有文件必须来自 manifest 声明或扫描结果。
- 可选一次性连接 token。
- 返回 CORS 只允许已知 RxDocs Hub origin 或本地开发 origin。
- 私有文件匹配 `.env`, secrets, keys, `.git` 时必须阻断。

### 6.1 规范化文档资产 vs 原始文件读取

Local Bridge 有两种可能设计：

- 原始文件读取：远程 Hub 或浏览器可以请求业务项目中的任意文件，平台再判断如何解析。
- 规范化文档资产：本地 CLI/Bridge 先按 manifest 和 adapter 把项目转换成 pages、assets、search records、AI corpus，再只暴露这些受控结果。

RxDocs 选择第二种。原因：

- 符合产品定位：RxDocs 管理的是文档资产协议，不是业务项目文件系统。
- 更解耦：业务项目只要按协议暴露文档能力，不需要把自己的内部项目结构交给 RxDocs。
- 更安全：远程体验无法随意读取源码、环境变量、私钥、`.git` 或未声明文件。
- 更稳定：不同语言、框架和目录结构都可以被 adapter 归一化为同一 Document Asset Model。
- 更适合 Agent：Agent 可以生成、修复和确认 manifest，再发布规范化产物，而不是把整个项目交给平台猜。

## 7. Ingest Pipeline

```mermaid
flowchart TD
  input["Input Source"] --> fetch["Fetch or read assets"]
  fetch --> normalize["Normalize path and source metadata"]
  normalize --> validate["Validate manifest and source access"]
  validate --> adapt["Run source adapters"]
  adapt --> pages["Build pages and nav tree"]
  pages --> links["Extract links and diagnostics"]
  links --> search["Build search records"]
  links --> ai["Build AI corpus"]
  search --> persist["Persist model and indexes"]
  ai --> persist
  persist --> render["Expose rendered docs URL"]
```

Adapter contract：

```ts
export interface SourceAdapter<TConfig> {
  type: string;
  detect(context: DetectContext): Promise<DetectedSource[]>;
  validate(source: SourceConfig<TConfig>, fs: SourceFileSystem): Promise<Diagnostic[]>;
  ingest(source: SourceConfig<TConfig>, fs: SourceFileSystem): Promise<AdapterOutput>;
}
```

## 8. Renderer Integration

Renderer 不直接读取业务 repo 文件。Renderer 接收 `DocumentAsset` 并输出：

- page tree
- route params
- page content
- OpenAPI pages
- metadata
- markdown/llms routes

第一阶段直接对接现有 RxDocs 渲染能力，把 `DocumentAsset.pages` 转换成 renderer 可消费的 source。生成临时 source 文件只作为调试或兼容手段，不作为主路径。长期目标是 `packages/renderer` 成为独立层。

## 9. MCP Server

MCP server 应复用 protocol、ingest、registry 和 publish 逻辑。

工具定义：

| Tool | Purpose | Safety |
| --- | --- | --- |
| `rxdocs_scan_project` | 扫描当前项目文档资产 | read-only |
| `rxdocs_generate_manifest` | 生成 manifest 草案 | writes manifest only with approval |
| `rxdocs_validate_manifest` | 校验 manifest | read-only |
| `rxdocs_connect_local_bridge` | 启动或连接本地 bridge | local network |
| `rxdocs_import_github_repo` | 导入 GitHub 仓库 | remote fetch approval |
| `rxdocs_build_bundle` | 构建 `.rxdocs/bundle` | local write |
| `rxdocs_publish_bundle` | 发布 bundle 到 Hub | explicit approval |
| `rxdocs_get_project_status` | 查询项目状态 | read-only |
| `rxdocs_get_doc_url` | 获取文档 URL | read-only |
| `rxdocs_search_docs` | 搜索已发布文档 | read-only |

## 10. 存储设计

MVP 可以先用文件存储或 SQLite/Postgres，取决于是否马上做 hosted service。

建议生产结构：

- Relational DB：workspace、project、manifest、source、ingest run、diagnostics、publish history。
- Object Storage：normalized page content、bundle、assets、AI corpus。
- Search Index：Orama/FlexSearch/Meilisearch/Typesense 之一。
- Cache：render cache、bridge session cache、GitHub import cache。

## 11. 安全与权限

第一版重点：

- 禁止路径逃逸：`../`、绝对路径、symlink 越界。
- 默认不读取 `.env*`、private keys、`.git`、node_modules 大体积文件。
- 上传 bundle 要限制大小和文件类型。
- GitHub import 要 sandbox clone。
- Local Bridge 默认只本机访问。
- MCP publish 必须有用户明确批准。
- 错误报告不能泄露 secret 内容。

## 12. Observability

每次导入记录：

- trigger：github/local-bridge/upload/ci/mcp。
- manifest schema version。
- source count。
- page count。
- diagnostics count。
- duration。
- failure stage。
- published URL。

需要有：

- ingest logs。
- validation diagnostics。
- project status timeline。
- MCP tool audit log。

## 13. 迁移和兼容策略

- `schemaVersion` 必填。
- `packages/protocol` 提供 `parseManifest` 和 `migrateManifest`。
- Hub 接收旧版本时先迁移到当前 normalized manifest。
- 不支持版本返回明确错误和升级建议。

## 14. 需要确认的问题

- Hosted MVP 是否使用 Postgres + object storage，还是先用 repo-local JSON 文件加快原型？
- Search 第一版沿用当前项目已有能力，还是单独封装 `packages/search`？
- Local Bridge 是否需要一次性 token 和用户确认页？
- MCP server 是作为 `packages/mcp` 独立发布，还是先作为 Hub API 的一部分？
- 是否要从第一版开始支持 workspace/team auth？

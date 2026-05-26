# Tech Spec: RxDocs Protocol-First Documentation Hub

Status: Draft for review
Related PRD: [PRD-rxdocs-protocol-hub.md](../product/PRD-rxdocs-protocol-hub.md)
Related Product Spec: [ProductSpec-rxdocs-protocol-hub.md](../product/ProductSpec-rxdocs-protocol-hub.md)

## 1. Technical Goals

Build a protocol-first documentation platform that receives assets from GitHub import, Local Bridge, bundle upload, CI publish, and MCP workflows, converts them into a shared Document Asset Model, and renders/searches/publishes them through RxDocs.

Goals:

- Stable protocol with versioned manifest schema.
- Decoupled inputs through source adapters.
- Decoupled rendering through a normalized document model.
- Local safety through controlled Local Bridge APIs.
- Agent readiness through shared CLI/MCP core logic.
- Observability for validation, ingest, publish, and audit events.

Confirmed constraints:

- MVP is local-server-first: local Hub plus Local Bridge. Remote hosted deployment comes later.
- GitHub import v1 supports public repositories first.
- Local Bridge exposes normalized documentation assets only.
- Renderer v1 directly integrates with existing RxDocs rendering capability.
- MCP publish, bundle upload, and remote registration require explicit user approval.
- Local development and evaluation must not install, run, or depend on Docker or Docker Compose.

## 2. Proposed Monorepo Structure

```txt
apps/
  docs/                         # current docs and renderer baseline
  hub/                          # new multi-project RxDocs Hub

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

Packages can be merged during prototyping, but these boundaries should guide implementation.

## 3. Architecture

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
    db["Relational DB or local JSON"]
    object["Object Storage or local artifacts"]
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

## 4. Core Object Model

Key domain objects:

- Workspace: organization or team container.
- Project: one service, library, SDK, tool, or product.
- Manifest: raw and normalized protocol declaration.
- Source: one declared documentation input.
- IngestRun: one validation/import/render attempt.
- DocumentPage: one normalized page.
- SearchRecord: one searchable unit.
- AICorpusChunk: one AI-readable chunk.

```mermaid
classDiagram
  class Workspace {
    id
    slug
    name
  }
  class Project {
    id
    workspaceId
    slug
    name
    owner
    repositoryUrl
    visibility
  }
  class Manifest {
    id
    projectId
    schemaVersion
    rawJson
    normalizedJson
    validationStatus
  }
  class Source {
    id
    projectId
    type
    path
    mount
    status
  }
  class IngestRun {
    id
    projectId
    trigger
    status
    errorSummary
  }
  class DocumentPage {
    id
    projectId
    sourceId
    url
    title
    contentRef
  }
  Workspace "1" --> "*" Project
  Project "1" --> "*" Manifest
  Project "1" --> "*" Source
  Project "1" --> "*" IngestRun
  Project "1" --> "*" DocumentPage
```

## 5. Manifest v0.1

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
  navigation?: { mode: 'auto' | 'manual'; items?: unknown[] };
  search?: { enabled: boolean };
  llm?: { include: boolean; exclude?: string[] };
}
```

## 6. Document Asset Model

Renderer and search should consume a normalized model, not arbitrary project files.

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
```

## 7. State Design

```mermaid
stateDiagram-v2
  [*] --> Draft
  Draft --> Validating
  Validating --> ReadyToIngest: valid
  Validating --> Invalid: failed
  Invalid --> Validating: fixed
  ReadyToIngest --> Ingesting
  Ingesting --> Published: success
  Ingesting --> Failed: failure
  Published --> Ingesting: refresh
  Failed --> Ingesting: retry
```

## 8. Local Bridge API

Runs at:

```txt
http://127.0.0.1:4777
```

API:

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/rxdocs/info` | Bridge version, project, protocol |
| GET | `/api/rxdocs/manifest` | Manifest |
| POST | `/api/rxdocs/validate` | Validation result |
| GET | `/api/rxdocs/sources` | Declared sources |
| GET | `/api/rxdocs/pages` | Normalized pages |
| GET | `/api/rxdocs/assets/:id` | Controlled static assets |
| GET | `/api/rxdocs/search-index` | Search records |
| GET | `/api/rxdocs/ai-corpus` | AI-readable text |

### Normalized Assets vs Raw File Reads

RxDocs chooses normalized documentation assets, not arbitrary raw file reads.

Why:

- It matches the product model: RxDocs manages documentation assets, not the project filesystem.
- It decouples RxDocs from unknown project internals.
- It prevents broad access to source code, `.env`, private keys, `.git`, and undeclared files.
- It gives all frameworks one common Document Asset Model.
- It lets agents generate, validate, and confirm the manifest before publishing controlled outputs.

## 9. Ingest Pipeline

```mermaid
flowchart TD
  input["Input Source"] --> fetch["Fetch or read controlled assets"]
  fetch --> normalize["Normalize paths and metadata"]
  normalize --> validate["Validate manifest and access"]
  validate --> adapt["Run source adapters"]
  adapt --> pages["Build pages and nav tree"]
  pages --> links["Extract links and diagnostics"]
  links --> search["Build search records"]
  links --> ai["Build AI corpus"]
  search --> persist["Persist model and indexes"]
  ai --> persist
  persist --> render["Expose rendered docs URL"]
```

## 10. Renderer Integration

Renderer does not read business repo files directly. It receives `DocumentAsset` and produces page tree, routes, page content, metadata, OpenAPI pages, Markdown routes, and `llms.txt`.

V1 directly integrates with the existing RxDocs rendering capability. Temporary source-file generation is only a fallback or debugging path.

## 11. MCP Server

MCP tools reuse protocol, ingest, registry, and publish logic.

| Tool | Purpose | Safety |
| --- | --- | --- |
| `rxdocs_scan_project` | Scan docs assets | read-only |
| `rxdocs_generate_manifest` | Generate manifest draft | approval before write |
| `rxdocs_validate_manifest` | Validate manifest | read-only |
| `rxdocs_connect_local_bridge` | Connect local bridge | local network |
| `rxdocs_import_github_repo` | Import public GitHub repo | remote fetch approval |
| `rxdocs_build_bundle` | Build `.rxdocs/bundle` | local write |
| `rxdocs_publish_bundle` | Publish bundle | explicit approval |
| `rxdocs_get_project_status` | Query project status | read-only |
| `rxdocs_get_doc_url` | Get docs URL | read-only |
| `rxdocs_search_docs` | Search published docs | read-only |

## 12. Security Requirements

- Prevent path traversal and symlink escape.
- Exclude `.env*`, private keys, `.git`, `node_modules`, and large build output by default.
- Limit upload size and file types.
- Sandbox GitHub import.
- Local Bridge listens on `127.0.0.1` by default.
- MCP publish requires explicit approval.
- Error reports must not expose secret values.
- No local Docker dependency or Docker-based validation.

## 13. Observability

Each ingest records trigger, schema version, source count, page count, diagnostics count, duration, failure stage, and published URL.

Needed views:

- ingest logs
- validation diagnostics
- project status timeline
- MCP tool audit log

## 14. Open Questions

- Should MVP persistence use local JSON first or Postgres plus object storage?
- Should search v1 reuse existing capabilities or start with `packages/search`?
- Does Local Bridge need one-time token and user confirmation page?
- Should MCP server ship as `packages/mcp` or as part of Hub API first?
- Should workspace/team auth exist in v1?

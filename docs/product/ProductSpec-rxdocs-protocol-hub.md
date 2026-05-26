# Product Spec: RxDocs Protocol-First Documentation Hub

Status: Draft for review
Related PRD: [PRD-rxdocs-protocol-hub.md](./PRD-rxdocs-protocol-hub.md)

## 1. Product Definition

RxDocs is a protocol-first documentation hub for multi-project teams. It receives documentation declarations or generated documentation assets from many projects, validates them through a shared protocol, indexes them, renders them with one consistent experience, and makes them usable by humans and AI agents.

Positioning:

> The protocol, registry, indexing, rendering, and AI consumption layer for multi-project documentation assets.

Product boundaries:

- Project-side tools expose or generate documentation assets.
- RxDocs validates, ingests, renders, searches, and publishes those assets.
- Users can connect through UI, CLI, CI, GitHub import, Local Bridge, MCP, and skills.

## 2. Target Users

| User | Goal | Success |
| --- | --- | --- |
| Project maintainer | Publish docs without building a docs site | Receives a working docs URL |
| Platform team | Manage documentation across projects | Sees registry, health, ownership, and quality |
| Docs consumer | Find reliable docs quickly | Searches and browses across projects |
| AI-agent user | Ask an agent to publish docs | Agent returns a hosted docs URL |
| Security reviewer | Control private assets and publishing | Sees approval, audit, and safety checks |

## 3. User Stories

Project maintainers:

- As a maintainer, I want to generate `rxdocs.manifest.json` with one command, so I do not need to learn the full platform first.
- As a maintainer, I want local preview without uploading source code.
- As a maintainer, I want README, Markdown docs, and OpenAPI specs rendered together.
- As a maintainer, I want actionable validation errors.
- As a maintainer, I want a stable docs URL after publishing.

Platform teams:

- As a platform owner, I want a dashboard of all project docs and health status.
- As a platform owner, I want schema and protocol version enforcement.
- As a platform owner, I want GitHub import, Local Bridge, bundle upload, CI publish, and MCP workflows.
- As a platform owner, I want owner, source, version, and last ingest metadata.

AI-agent users:

- As an agent user, I want to say "publish docs for this project" and receive a hosted URL.
- As an agent user, I want the agent to scan, generate, validate, and publish through approved tools.
- As an agent user, I want validation notes together with the final URL.

## 4. Product Architecture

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

  subgraph surfaces["Product Surfaces"]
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

## 5. Primary Entry Points

### GitHub Import

V1 supports public GitHub repositories. Users provide a repo URL; RxDocs detects README, docs folders, and OpenAPI specs, then creates or validates a manifest and renders a preview.

### Local Bridge

Users run:

```npm
npx @rxdocs/cli init
npx @rxdocs/cli serve
```

The Hub connects to:

```txt
http://127.0.0.1:4777
```

The bridge exposes normalized documentation assets, not arbitrary raw files.

### Bundle Upload

Users upload a folder, zip, or `.rxdocs/bundle`. RxDocs extracts, validates, previews, and publishes.

### CI Publish

CI builds `.rxdocs/bundle` and publishes it to the Hub after approval or token-based authorization.

### MCP and Skill Publish

AI agents use RxDocs MCP tools and the RxDocs skill to scan, generate manifest, validate, publish, and return a hosted docs URL. Publish actions require explicit user approval.

## 6. MVP Scope

Must include:

- Local-server-first MVP: local Hub plus Local Bridge, with remote hosted deployment later.
- Manifest schema v0.1.
- `@rxdocs/protocol` validator.
- `@rxdocs/cli init`, `validate`, and `serve`.
- Local Bridge API.
- Public GitHub repo import.
- README, Markdown, and OpenAPI adapters.
- Basic project registry.
- Single-project rendering.
- Initial multi-project dashboard.
- Validation report.
- Project-level search records.
- Project-level AI-readable text.
- Draft MCP tool contract.
- Draft RxDocs skill workflow.

Out of scope for MVP:

- Local Docker usage, installation, execution, or validation.
- Private GitHub App.
- Full permission system.
- Billing or multi-tenant enterprise controls.
- Full CMS editing.
- Perfect automatic docs generation.
- All possible source adapters.

## 7. Requirements

| ID | Requirement | Priority |
| --- | --- | --- |
| P1 | Create or import a project | Must |
| P2 | Declare docs sources through manifest | Must |
| P3 | Validate manifest with actionable errors | Must |
| P4 | Preview through Local Bridge | Must |
| P5 | Import a public GitHub repo | Must |
| P6 | Render README, Markdown, and OpenAPI | Must |
| P7 | Show projects in Hub | Must |
| P8 | Return project docs URL | Must |
| P9 | Publish through MCP and return URL | Should |
| P10 | Upload bundle | Should |
| P11 | Publish from CI | Should |
| P12 | Search across projects | Should |
| P13 | Show documentation quality report | Should |
| P14 | Configure owner and visibility | Could |

## 8. Success Metrics

- Time to first preview under 10 minutes.
- Public GitHub import success rate above 80%.
- Manifest fix rate above 70%.
- Agent handoff success above 80%.
- Search result click-through above 30%.
- Basic render coverage above 95% for README, Markdown, and OpenAPI.

## 9. Confirmed Decisions

- MVP starts with local Hub plus Local Bridge; remote hosted deployment comes later.
- GitHub import v1 supports public repositories first.
- Local Bridge v1 exposes normalized documentation assets, not arbitrary raw file reads.
- Renderer v1 directly integrates with existing RxDocs rendering capability.
- MCP publish requires explicit user approval before upload, registration, or publishing.
- Local development must not install, run, or depend on Docker or Docker Compose.

## 10. Open Questions

- What is the final docs URL format: `/projects/:projectId` or `/w/:workspace/:project`?
- Does MVP need locale routing for Chinese and English docs?
- Should first release include login/workspace, or single-user local/public preview only?

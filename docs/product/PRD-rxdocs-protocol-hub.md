# PRD: RxDocs Protocol-First Documentation Hub

Status: Draft for review
Owner: Product / Engineering

## 1. Summary

RxDocs is a protocol-first documentation hub for multi-project teams. It lets projects expose documentation assets through a simple manifest, local bridge, uploaded bundle, GitHub import, CI publish flow, or agent-native MCP workflow. RxDocs then validates, indexes, renders, searches, and manages those docs in one place.

The goal is not to force every project to build its own docs site. The goal is to let every project publish documentation capability through a shared protocol, while RxDocs owns the unified product experience for humans, teams, and AI agents.

## 2. Product Concept and Positioning

RxDocs is a multi-project documentation asset management platform. Its core concept is that documentation should be treated as a publishable, versioned, validated, searchable, and AI-consumable asset, not as a one-off website owned separately by each repository.

The product position is:

> Protocol-first documentation hub for multi-project teams.

In product terms, RxDocs is the protocol, registry, indexing, rendering, and AI consumption layer for documentation assets across projects.

RxDocs is built around five ideas:

- Protocol: every project can describe its documentation assets through `rxdocs.manifest.json`, a bundle, a local bridge, or a supported import path.
- Registry: the hub knows which projects exist, where their documentation comes from, who owns it, which version is live, and whether the latest ingest is healthy.
- Indexing: documentation becomes structured records for navigation, search, links, quality checks, AI context, and future graph views.
- Rendering: the hub presents all projects through a consistent, polished documentation experience.
- AI consumption: humans and agents consume the same documentation source through search, `llms.txt`, MCP tools, and agent workflows.

RxDocs is not only a renderer. It is also not a CMS, wiki, or generic file browser. It is a documentation infrastructure product that turns scattered project-level docs into one managed documentation system.

### Core product objects

- Workspace: the organization or team-level container.
- Project: one service, library, SDK, product, or tool that owns documentation assets.
- Manifest: the protocol file that declares identity, sources, mounts, navigation, versions, search, AI inclusion, ownership, and permissions.
- Source: a documentation input such as README, Markdown, OpenAPI, Typedoc, Storybook, changelog, or static assets.
- Bundle: a portable generated artifact for upload or CI publish.
- Local bridge: a local HTTP API that exposes normalized documentation assets for preview and registration.
- Registry entry: the hub-side record of a project, its source, status, owner, and current rendered URL.
- Rendered docs: the human-facing documentation site surface.
- Search index: the structured searchable representation of project and workspace docs.
- AI corpus: the AI-readable representation used by `llms.txt`, MCP, and Ask AI flows.

## 3. Contacts

| Name | Role | Comment |
| --- | --- | --- |
| Product owner | Product direction | Defines target users, scope, and success metrics |
| Engineering owner | Platform architecture | Owns protocol, ingestion, registry, rendering, and deployment |
| Design owner | User experience | Owns information architecture, flows, and visual system |
| Early project maintainers | Pilot customers | Provide real repos, docs assets, and feedback |
| Security reviewer | Risk and access control | Reviews local bridge, GitHub import, auth, and private docs handling |
| Agent integration owner | MCP and skills | Owns AI-agent workflows, MCP tools, and published documentation handoff |

## 4. Background

Modern engineering teams produce documentation in many forms: README files, Markdown guides, OpenAPI specs, SDK references, changelogs, architecture notes, generated API docs, design docs, and operational runbooks. These assets are usually scattered across repositories and owned by different teams.

The common solution is to ask every project to build or maintain a docs site. That creates repeated setup, inconsistent design, fragmented search, weak ownership signals, and poor AI consumption. It also makes documentation feel like a side project instead of a managed product asset.

RxDocs exists to solve this at the platform layer. A project should only need to declare or expose its documentation assets. RxDocs should handle validation, ingestion, routing, rendering, search, AI-readable output, and long-term management.

### Design references

RxDocs is a new product, but its design is informed by two mature references:

- [Fumadocs](https://github.com/fuma-nama/fumadocs): informs the high-quality documentation rendering layer, MDX-first authoring, OpenAPI presentation, search, and AI-readable documentation routes.
- [GitNexus](https://github.com/abhigyanpatwari/GitNexus): informs the local bridge pattern, where a remote web experience can connect to a local project service that exposes structured project data through API endpoints.

RxDocs internalizes these ideas into its own product model: a documentation protocol, project registry, ingestion layer, unified renderer, and AI consumption layer for multi-project documentation assets.

AI coding agents are becoming another important entry point. A user should be able to ask an agent to "publish docs for this project" and have the agent scan the repo, generate a manifest, validate it, publish or register the project, and return a hosted RxDocs URL. This requires first-class MCP tools and a skill-based workflow, not only a human-facing UI.

Why now:

- Teams increasingly need docs that are readable by both humans and AI agents.
- Multi-repo systems make isolated docs sites harder to discover and maintain.
- OpenAPI, README, Markdown, Typedoc, Storybook, changelogs, and schema files already exist as documentation assets, but they are scattered.
- A protocol-first documentation layer can turn scattered assets into one managed documentation product.

## 5. Objective

Build RxDocs into a documentation hub that can ingest docs from many projects, validate them through a shared protocol, and render them with a unified experience.

The product should help teams answer:

- What docs exist across our projects?
- Which docs are stale, broken, missing, or unowned?
- How can a project publish docs without building a docs site?
- How can humans and AI agents consume the same source of truth?
- How can API docs, guides, README files, generated docs, and architecture notes live under one navigation system?
- How can a user ask an AI agent to publish docs and receive a working remote docs URL?

### Key Results

For the first usable version:

- KR1: A user can connect at least 3 source types: local bridge, uploaded bundle, and GitHub repository.
- KR2: A project with Markdown and OpenAPI assets can be rendered in RxDocs without creating a custom docs app.
- KR3: RxDocs validates `rxdocs.manifest.json` and returns actionable errors for missing files, invalid mounts, unsupported versions, and broken source declarations.
- KR4: A hub page can show at least 3 projects with separate navigation, project metadata, and search scope.
- KR5: Generated AI-readable outputs exist at project and workspace level.
- KR6: A new project can complete first preview in under 10 minutes using CLI or GitHub import.
- KR7: An MCP workflow can scan a project, validate or create a manifest, publish docs, and return a hosted URL.
- KR8: A documented RxDocs skill guides AI agents through local bridge, GitHub import, bundle publish, and error recovery flows.

## 6. Market Segments

### Primary segment: multi-project engineering teams

These teams own many services, packages, SDKs, APIs, and internal tools. They want one place to view and search documentation without forcing every repo to own a docs app.

Jobs:

- Publish docs from many repos.
- Keep API and guide docs discoverable.
- Give engineers and AI agents reliable context.
- Track ownership and freshness.

### Secondary segment: platform teams

Platform teams want a documentation system that other teams can adopt with low friction. They care about protocol stability, validation, access control, and automation.

Jobs:

- Define documentation standards.
- Provide a shared docs platform.
- Reduce repeated setup across repos.
- Enforce quality checks.

### Secondary segment: open source maintainers

Maintainers may want a polished docs site without adopting a heavy docs framework. They can start by importing a GitHub repo or publishing a manifest.

Jobs:

- Turn README, docs folder, and OpenAPI files into a browsable site.
- Avoid maintaining docs infrastructure.
- Let users and AI tools consume docs more easily.

### Secondary segment: AI-agent users

These users work through Codex, Claude Code, Cursor, or other agentic tools. They want the agent to publish useful docs from the current project without manually learning the RxDocs protocol.

Jobs:

- Ask an agent to publish project docs.
- Let the agent inspect README, docs folders, OpenAPI files, and generated assets.
- Receive a hosted documentation URL.
- Search or ask questions over the rendered docs later.

## 7. Value Propositions

### For project maintainers

- They do not need to build a full docs site.
- They can start from existing assets: README, Markdown, OpenAPI, Typedoc, Storybook, changelog, and schema files.
- They get validation and preview before publishing.
- They can keep ownership inside the project while delegating rendering and management to RxDocs.

### For documentation consumers

- They get one consistent reading experience across projects.
- They can search across all projects or within one project.
- They can use AI over the same docs that humans read.
- They can see version, owner, source, freshness, and trust signals.

### For platform owners

- They get a protocol instead of one-off docs migrations.
- They can support many input modes without changing the renderer.
- They can enforce quality, compatibility, and access rules.
- They can create a long-term documentation asset graph for the organization.

### For AI-agent workflows

- Agents get stable tools instead of brittle shell-only workflows.
- Agents can return a concrete docs URL as the final handoff.
- Teams can standardize how agents publish and validate documentation.
- The same protocol serves CLI, UI, CI, MCP, and skills.

### Differentiation

RxDocs is not only a docs renderer. It is also not only a wiki. It is a protocol and hub for documentation assets.

Compared with a normal docs framework, RxDocs should be easier to adopt across many projects. Compared with a wiki, it should stay closer to source-controlled project assets. Compared with a pure AI code explorer, it should produce polished human-facing documentation as the primary surface.

## 8. Solution

### 8.1 Core product idea

RxDocs defines a documentation protocol. Projects can expose docs through one of several supported entry points. RxDocs ingests those assets, validates them, converts them into a common document model, and renders them through the existing polished documentation UI.

The protocol centers on:

- `rxdocs.manifest.json`: project identity, sources, navigation, versions, search, AI inclusion, ownership, and permissions.
- `/.well-known/rxdocs.json`: optional service discovery endpoint.
- `.rxdocs/bundle`: optional generated artifact for upload or CI publishing.
- Local bridge API: a local HTTP service that lets the hub preview project docs without uploading source code.
- RxDocs MCP server: agent-callable tools for scan, validate, import, publish, status, and URL retrieval.
- RxDocs skill: a guided workflow that teaches agents when and how to use the protocol and MCP tools.

### 8.2 Key user flows

#### Flow A: Import from GitHub

1. User enters a public GitHub repo URL or installs a GitHub App for private repos.
2. RxDocs clones or downloads the repo.
3. RxDocs detects README, docs folders, OpenAPI files, and known generated docs.
4. RxDocs creates a draft manifest if one does not exist.
5. User reviews the detected docs.
6. RxDocs validates, indexes, and renders the project.

#### Flow B: Connect local project

1. User runs `npx @rxdocs/cli init` in a project.
2. The CLI detects documentation assets and creates or updates `rxdocs.manifest.json`.
3. User runs `npx @rxdocs/cli serve`.
4. RxDocs Hub detects `http://127.0.0.1:4777` or user enters the URL.
5. The hub reads manifest, pages, assets, and indexes through the local bridge.
6. User previews the docs and optionally registers the project.

#### Flow C: Upload docs bundle

1. User uploads a folder, zip, or `.rxdocs/bundle`.
2. RxDocs extracts the bundle in a safe workspace.
3. RxDocs validates manifest and sources.
4. User previews docs.
5. User publishes or downloads validation feedback.

#### Flow D: CI publish

1. Project CI runs `rxdocs build`.
2. CI produces a signed or checksummed `.rxdocs/bundle`.
3. CI runs `rxdocs publish --token`.
4. RxDocs Hub receives the bundle, validates it, and updates the project.

#### Flow E: Agent-assisted publish through MCP and Skill

1. User asks an AI agent to publish docs for the current project.
2. The agent follows the RxDocs skill and calls the RxDocs MCP tools.
3. The MCP tool scans project assets and proposes or updates `rxdocs.manifest.json`.
4. The MCP tool validates the manifest and reports actionable errors if needed.
5. The MCP tool builds a docs bundle or registers a GitHub/local bridge source.
6. RxDocs Hub ingests and renders the project.
7. The agent returns the hosted docs URL and any validation notes.

### 8.3 Key features

#### Manifest protocol

Define a stable schema for project identity, docs sources, mounts, navigation, versions, search, AI inclusion, and ownership.

#### Source adapters

Support initial adapters:

- Markdown folder
- README
- OpenAPI
- Static assets

Future adapters:

- Typedoc
- Storybook
- Changelog
- JSON schema
- AsyncAPI
- Custom generated docs

#### Registry

Store registered projects, source types, versions, owners, ingest status, last successful build, validation errors, and publication history.

#### Renderer

Use the RxDocs rendering experience as the human-facing reading layer. The renderer should consume a normalized document model instead of assuming one local docs folder.

#### Search and AI

Generate search records and AI-readable text from the same document model. Support project-level and workspace-level search.

#### MCP tools

Expose a controlled set of agent-callable tools:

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

#### RxDocs skill

Provide an agent workflow that explains:

- When to use RxDocs.
- How to detect documentation assets.
- How to choose local bridge, GitHub import, uploaded bundle, or CI publish.
- How to recover from validation errors.
- How to return the final documentation URL to the user.

#### Validation

Return clear errors for:

- Invalid manifest schema
- Unsupported protocol version
- Missing files
- Duplicate mounts
- Broken navigation
- Broken links
- Missing owners
- Unsafe paths
- Private assets included in public docs

### 8.4 Non-goals for the first version

- Full CMS editing experience.
- Rich permission model for large enterprises.
- Automatic perfect docs generation from code.
- Support for every framework and generated docs format.
- Real-time collaboration.
- Replacing source-controlled docs.
- Giving agents unrestricted access to private files or publishing without user approval.

### 8.5 Assumptions

- Most projects already have at least README, docs folder, OpenAPI file, or generated API docs.
- Project teams prefer low-friction adoption over a perfect protocol on day one.
- A local bridge improves privacy and avoids requiring uploads during preview.
- GitHub import will be the easiest entry point for public repos.
- Existing RxDocs rendering quality is a core advantage and should be preserved.
- Agent-native publishing will be valuable only if it returns a real URL and clear validation feedback.

## 9. Release

### Version 0: Planning and protocol draft

Deliver:

- PRD
- Product spec
- Technical spec
- Design spec
- Evaluation spec
- Initial manifest examples
- Reference architecture notes

### Version 1: Local protocol prototype

Deliver:

- `@rxdocs/protocol` with schema and validator
- `@rxdocs/cli init`
- `@rxdocs/cli validate`
- `@rxdocs/cli serve`
- Local bridge API
- Markdown and OpenAPI source support
- Hub preview for one local project
- Draft MCP tool contract
- Draft RxDocs skill workflow

### Version 2: Multi-project hub

Deliver:

- Project registry
- Multiple project navigation
- Project-level search
- Workspace-level search
- Validation report UI
- GitHub public repo import
- Agent-assisted publish flow for one local project

### Version 3: Publishing and automation

Deliver:

- CI bundle publish
- GitHub App for private repos
- Webhook refresh
- Versioned docs
- Basic ownership and freshness signals
- Project and workspace `llms.txt`
- MCP publish tools
- Hosted docs URL handoff from agent workflows

### Version 4: Quality and scale

Deliver:

- Broken link checks
- Stale docs detection
- Permission model
- More source adapters
- AI-assisted docs draft generation
- Documentation asset graph
- Organization-level agent policies and approval flows

## Open Questions

- Should hosted RxDocs store source files, normalized pages, or only generated bundles?
- What is the minimum useful manifest that still feels easy for normal project maintainers?
- Should `rxdocs.manifest.json` be required, or can detection-only mode publish a draft project?
- How should private docs be handled in the first public prototype?
- Should the hub support multiple organizations/workspaces in the first version?
- How much AI generation belongs in the first product, versus only AI consumption?
- Should MCP publish through GitHub import, bundle upload, local bridge, or all three?
- How should the RxDocs skill handle private repositories and secrets?

## Confirmed Decisions

- MVP starts with a local server experience: local Hub plus Local Bridge. Remote hosted deployment comes later.
- GitHub import v1 supports public repositories first.
- Local Bridge v1 exposes normalized documentation assets, not arbitrary raw file reads.
- Renderer v1 directly integrates with the existing RxDocs rendering capability; temporary source generation is only a fallback or debug path.
- MCP publish, bundle upload, and remote registration require explicit user approval.
- Local development and evaluation must not install, run, or depend on Docker or Docker Compose.

## Draft Manifest Example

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

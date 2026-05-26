# Design Spec: RxDocs Protocol-First Documentation Hub

Status: Draft for review
Related PRD: [PRD-rxdocs-protocol-hub.md](../product/PRD-rxdocs-protocol-hub.md)
Related Product Spec: [ProductSpec-rxdocs-protocol-hub.md](../product/ProductSpec-rxdocs-protocol-hub.md)
Related Tech Spec: [TechSpec-rxdocs-protocol-hub.md](../engineering/TechSpec-rxdocs-protocol-hub.md)

## 1. Design Goals

RxDocs must communicate three ideas:

- It is a multi-project documentation asset management platform.
- Project onboarding is clear, validated, and recoverable.
- Published docs are consistent, professional, searchable, and usable by humans and AI agents.

Design principles:

- Build the actual tool first, not a marketing shell.
- Favor operational clarity and engineering-tool density.
- Make entry points obvious: GitHub, Local Bridge, bundle, CI, MCP/Skill.
- Make states explicit: draft, validating, failed, previewable, published, stale.
- Make errors actionable.
- Keep the management UI efficient and the docs rendering UI polished.

## 2. Information Architecture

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
  project --> runs["Ingest Runs"]
  project --> ai["AI and MCP"]
  project --> versions["Versions"]

  import --> github["Import from GitHub"]
  import --> local["Connect Local Project"]
  import --> upload["Upload Bundle"]
  import --> ci["CI Publish Setup"]
  import --> agent["Agent-assisted Publish"]
```

## 3. Core Screens

### Workspace Dashboard

Purpose: show platform teams the health of documentation assets.

Content:

- workspace name, global search, Add Project
- status summary: Published, Failed, Stale, Draft
- recent failed imports
- recently published projects
- quality issues: broken links, invalid manifest, missing owner
- Agent/MCP setup prompt

### Project List

Fields:

- project name
- owner
- visibility
- source type
- last ingest
- status
- docs URL
- actions

Filters:

- status
- owner
- source type
- visibility
- stale / failed

### Import Project Wizard

Entry cards:

- Import from GitHub
- Connect Local Project
- Upload Bundle
- CI Publish
- Agent-assisted Publish

Each card explains ideal use case, whether source code is uploaded, required permissions, and expected time.

### Connect Local Project

Shows commands:

```npm
npx @rxdocs/cli init
npx @rxdocs/cli serve
```

States:

- Not detected
- Detecting
- Detected
- Protocol incompatible
- Connected
- Disconnected

The UI must clearly state that Local Bridge exposes normalized documentation assets, not arbitrary local files.

### GitHub Import

Flow:

1. Enter public repo URL.
2. Fetch repo.
3. Detect docs assets.
4. Review generated manifest.
5. Validate.
6. Preview.
7. Publish.

Private repositories can be shown as future capability.

### Validation Report

Each diagnostic shows:

- severity
- file/path
- message
- suggested fix
- copy action

Groups:

- manifest
- sources
- navigation
- links
- security
- AI corpus

### Rendered Docs

Structure:

- left: project navigation
- top: project name, version, search, Ask AI, source action
- content: unified typography, code, OpenAPI, tables, callouts
- right: TOC, page actions, copy Markdown, AI-readable route

### AI and MCP

Content:

- project `llms.txt` URL
- AI corpus status
- MCP tools status
- agent publish instructions
- skill usage instructions
- recent agent publish events

## 4. Interaction Flows

### Entry Point Selection

```mermaid
flowchart TD
  start["User adds project"] --> choice{"Where are the docs?"}
  choice -->|GitHub repo| github["Import from GitHub"]
  choice -->|Local machine| local["Connect Local Project"]
  choice -->|Artifact| upload["Upload Bundle"]
  choice -->|Automation| ci["CI Publish"]
  choice -->|AI agent| agent["Agent-assisted Publish"]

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

### Agent Publish Approval

```mermaid
flowchart TD
  prompt["User asks Agent to publish docs"] --> scan["Agent scans project"]
  scan --> manifest["Generate manifest"]
  manifest --> validate["Validate"]
  validate --> approval{"Publish requires approval"}
  approval --> ask["Ask user to approve upload or registration"]
  ask -->|approved| build["Build bundle"]
  ask -->|denied| stop["Stop with local report"]
  build --> publish["Publish to RxDocs Hub"]
  publish --> url["Return docs URL"]
```

## 5. Visual Language

Management UI:

- quiet, operational, information-dense
- cards for discrete objects only
- clear status badges
- icon buttons with tooltips
- validation reports as grouped lists
- explicit confirmation for risky actions

Rendered docs:

- content-first
- polished technical docs typography
- readable code blocks, API docs, callouts, tabs, TOC
- page actions stay useful but unobtrusive

## 6. States

Empty states:

- No projects
- No docs assets found
- No validation errors
- No AI corpus

Error states:

- GitHub fetch failed
- Manifest invalid
- Local bridge disconnected
- Publish denied
- Secret detected

Loading states:

- Fetching repository
- Detecting sources
- Validating manifest
- Ingesting pages
- Building search index
- Building AI corpus
- Publishing docs URL

## 7. Accessibility

- All icon buttons need aria-label and tooltip.
- Color cannot be the only status signal.
- Tables must support keyboard navigation.
- Validation errors must be copyable.
- Search results need clear headings.
- Local Bridge connection failure must remain visible on page, not only as a toast.

## 8. Confirmed Design Constraints

- MVP uses local Hub and Local Bridge first; hosted service comes later.
- GitHub import v1 shows public repository import.
- Local Bridge copy must say it exposes normalized documentation assets, not arbitrary files.
- Publishing, uploading bundles, remote registration, and MCP publish require explicit confirmation.
- Local setup instructions must not include Docker or Docker Compose.

## 9. Open Questions

- Should the first screen be dashboard or import wizard? If no projects exist, use import wizard.
- Where should multi-project switching live: sidebar, topbar, or command menu?
- Should Validation Report allow editing manifest directly?
- Should Agent-assisted Publish be fully guided in Hub or mainly in docs/Skill?
- Does MVP need workspace/team settings?
- Do public and internal projects need distinct visual labels?

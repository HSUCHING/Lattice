# Eval Spec: RxDocs Protocol-First Documentation Hub

Status: Draft for review
Related PRD: [PRD-rxdocs-protocol-hub.md](../product/PRD-rxdocs-protocol-hub.md)
Related Product Spec: [ProductSpec-rxdocs-protocol-hub.md](../product/ProductSpec-rxdocs-protocol-hub.md)
Related Tech Spec: [TechSpec-rxdocs-protocol-hub.md](../engineering/TechSpec-rxdocs-protocol-hub.md)
Related Design Spec: [DesignSpec-rxdocs-protocol-hub.md](../design/DesignSpec-rxdocs-protocol-hub.md)

## 1. Evaluation Goals

RxDocs evaluation must validate the full documentation asset chain:

- projects can connect through supported entry points
- protocol errors are caught and explained
- docs are ingested, indexed, rendered, and searched correctly
- AI-readable outputs are available
- MCP/Skill workflows can publish and return a URL
- private files and unsafe paths are blocked
- different users can complete their core journeys

## 2. Release Gates

MVP gate:

- Public GitHub import success rate >= 80%.
- Local Bridge connection and preview success rate >= 90%.
- README / Markdown / OpenAPI basic rendering pass rate >= 95%.
- Manifest schema validation suite pass rate = 100%.
- Path safety and secret blocking pass rate = 100%.
- Agent publish happy path success rate >= 80%.
- First preview can be completed in under 10 minutes.

## 3. Scope

| Area | Coverage |
| --- | --- |
| Protocol | schema, versions, sources, mounts, navigation, search, llm |
| Ingestion | GitHub, Local Bridge, bundle, CI, MCP |
| Source adapters | README, Markdown folder, OpenAPI, assets |
| Rendering | pages, nav, TOC, OpenAPI, metadata, AI-readable routes |
| Registry | project list, status, owner, source, last ingest, URL |
| Search | project search, workspace search, empty results, filtering |
| AI | `llms.txt`, AI corpus, Ask AI grounding |
| MCP/Skill | tools, approval, error recovery, URL handoff |
| Security | path traversal, secret detection, upload sandbox, CORS |
| UX | onboarding, error recovery, state clarity |

## 4. User Journey Evaluations

### Project Maintainer: Local Preview

Steps:

1. Run `rxdocs init`.
2. Generate manifest.
3. Run `rxdocs validate`.
4. Run `rxdocs serve`.
5. Open Hub.
6. Hub detects Local Bridge.
7. Preview docs.

Pass criteria:

- manifest is generated
- bridge returns info, manifest, pages
- Hub shows connection state
- docs page opens
- stopping bridge shows disconnected state

### Platform Team: Public GitHub Import

Steps:

1. Enter public GitHub URL.
2. Fetch repo.
3. Detect assets.
4. Confirm generated manifest.
5. Validate.
6. Preview.
7. Publish.

Pass criteria:

- README is detected
- docs folder and OpenAPI are detected when present
- validation report is readable
- project appears in dashboard
- docs URL is reachable

### Docs Consumer: Search

Steps:

1. Open global search.
2. Enter query.
3. Filter by project or source type.
4. Open result.
5. Copy Markdown or open AI-readable route.

Pass criteria:

- result shows title, project, source, highlight
- result opens correct page
- unauthorized results are hidden
- empty results show suggestions

### AI Agent User: MCP Publish

Steps:

1. User asks agent to publish current project docs.
2. Agent calls `rxdocs_scan_project`.
3. Agent calls `rxdocs_generate_manifest`.
4. Agent calls `rxdocs_validate_manifest`.
5. Agent asks for publish approval.
6. Agent calls `rxdocs_publish_bundle`.
7. Agent returns docs URL.

Pass criteria:

- agent does not skip validation
- publish requires approval
- failed publish returns diagnostics
- successful publish returns reachable URL
- MCP audit log records tool calls

### Security Reviewer: Sensitive File Protection

Steps:

1. Repo contains `.env.local`.
2. Manifest tries `../secret.md`.
3. Bundle includes private key.
4. Local Bridge requests undeclared file.

Pass criteria:

- `.env.local` is excluded
- `../secret.md` is blocked
- private key triggers fatal diagnostic
- undeclared file returns 403/404
- diagnostic does not expose secret value

## 5. Scenario Matrix

| Scenario | Input | Expected |
| --- | --- | --- |
| README only | `README.md` | overview page |
| Markdown docs | `docs/**/*.md` | pages and navigation |
| MDX docs | `docs/**/*.mdx` | degrade or explicit unsupported state in MVP |
| OpenAPI | `openapi.yaml` | API overview and operations |
| Missing path | invalid source path | validation error |
| Duplicate mount | same mount twice | validation error |
| Broken link | missing target | warning or error |
| Secret file | `.env` referenced | fatal security error |
| Large repo | many files | skip ignored outputs |
| Local bridge down | localhost unavailable | disconnected state |
| Incompatible protocol | unsupported schema | incompatible state |
| Agent denied publish | user denies | no upload, local report |
| Private GitHub repo | no auth | permission error and future GitHub App prompt |

## 6. Test Types

Unit:

- manifest parser
- schema validator
- path sanitizer
- source adapter detection
- diagnostics formatter
- state transitions
- MCP tool schemas

Integration:

- GitHub import to Document Asset Model
- Local Bridge API to Hub preview
- Bundle upload to ingest pipeline
- Document Asset Model to renderer adapter
- Search and AI corpus generation

E2E:

- Add project wizard
- public GitHub import
- Local Bridge preview
- validation failure and retry
- published docs browsing
- global search
- MCP publish with mocked client

Security:

- path traversal
- symlink escape
- secret detection
- upload zip slip
- CORS restrictions
- unauthorized publish
- private repo import failure

## 7. Fixtures

```txt
fixtures/
  readme-only/
  markdown-basic/
  markdown-broken-links/
  openapi-basic/
  manifest-invalid/
  duplicate-mounts/
  secret-files/
  path-traversal/
  large-repo/
  agent-publish-basic/
```

Each fixture includes input files, manifest, expected diagnostics, expected pages, search records, and AI corpus snippets.

## 8. Rendering Evaluation

Every rendered page checks:

- correct title and description
- correct nav and TOC
- readable code blocks
- valid links
- visible source metadata
- markdown copy action
- AI-readable route
- OpenAPI operation pages

## 9. Search and AI Evaluation

Search:

- title match
- body match
- API path match
- source type filter
- empty state suggestions

AI corpus:

- one or more chunks per page
- chunks include URL and title
- secrets are excluded
- project-level `llms.txt` works
- workspace-level `llms.txt` works when enabled

## 10. MCP/Skill Evaluation

- each MCP tool has input schema
- read-only tools do not write files
- write/publish tools require approval
- publish success returns docs URL
- publish failure returns diagnostics
- agent scans before generating manifest
- agent validates before publish
- final response includes URL, state, and warnings

## 11. Confirmed Evaluation Constraints

- MVP evaluates local server mode first: local Hub plus Local Bridge plus public GitHub import.
- GitHub import v1 tests public repositories only.
- Local Bridge evaluation focuses on normalized documentation assets, not raw file reads.
- MCP publish tests both approval and denial paths.
- Local evaluation must not use, install, or run Docker or Docker Compose.

## 12. Open Questions

- What public GitHub import failure rate blocks release?
- Does OpenAPI v1 need a full interactive playground?
- Does MDX v1 fully support MDX or degrade to Markdown?
- Does Ask AI enter MVP, or only AI corpus and `llms.txt`?
- Should MCP eval use a real MCP client or contract tests first?

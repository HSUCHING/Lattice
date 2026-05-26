# Eval Spec：RxDocs Protocol-First Documentation Hub

状态：评审草案
关联 PRD：[PRD-rxdocs-protocol-hub.zh-CN.md](../product/PRD-rxdocs-protocol-hub.zh-CN.md)
关联 Product Spec：[ProductSpec-rxdocs-protocol-hub.zh-CN.md](../product/ProductSpec-rxdocs-protocol-hub.zh-CN.md)
关联 Tech Spec：[TechSpec-rxdocs-protocol-hub.zh-CN.md](../engineering/TechSpec-rxdocs-protocol-hub.zh-CN.md)
关联 Design Spec：[DesignSpec-rxdocs-protocol-hub.zh-CN.md](../design/DesignSpec-rxdocs-protocol-hub.zh-CN.md)

## 1. 评估目标

RxDocs 的评估目标不是只验证页面能打开，而是验证整个文档资产链路是否可靠：

- 项目是否能通过不同入口接入。
- 协议是否能发现并解释错误。
- 文档是否能被正确导入、索引、渲染和搜索。
- AI-readable 输出是否可用。
- Agent/MCP 是否能完成发布并返回 URL。
- 私有文件、路径逃逸和敏感信息是否被拦截。
- 不同用户是否能完成自己的核心路径。

## 2. 成功门槛

MVP release gate：

- 公开 GitHub repo 导入成功率 >= 80%。
- Local Bridge 连接和预览成功率 >= 90%。
- README / Markdown / OpenAPI 基础渲染通过率 >= 95%。
- manifest schema 校验用例通过率 = 100%。
- 路径安全和 secret 阻断用例通过率 = 100%。
- Agent publish happy path 成功率 >= 80%。
- 用户能在 10 分钟内完成首次预览。

## 3. 测试范围

| 领域 | 覆盖内容 |
| --- | --- |
| Protocol | manifest schema、版本、source 声明、mount、导航、llm/search 配置 |
| Ingestion | GitHub、Local Bridge、Upload Bundle、CI publish、MCP publish |
| Source adapters | README、Markdown folder、OpenAPI、static assets |
| Rendering | 文档页面、导航、TOC、OpenAPI 页面、metadata、AI-readable routes |
| Registry | 项目列表、状态、owner、source、last ingest、docs URL |
| Search | 项目级搜索、工作区搜索、空结果、权限过滤 |
| AI | `llms.txt`、AI corpus、Ask AI source grounding |
| MCP/Skill | 工具调用、审批、错误恢复、URL handoff |
| Security | path traversal、secret detection、private repo、upload sandbox、CORS |
| UX | 新手接入、错误恢复、状态理解、不同用户路径 |

## 4. 用户路径评估

### 4.1 项目维护者：本地项目预览

目标：不上传源码，完成本地预览。

步骤：

1. 在项目运行 `rxdocs init`。
2. CLI 生成 manifest。
3. 运行 `rxdocs validate`。
4. 运行 `rxdocs serve`。
5. 打开 Hub。
6. Hub 检测 Local Bridge。
7. 用户预览 docs。

通过标准：

- manifest 被生成。
- bridge 返回 info、manifest、pages。
- Hub 显示项目来源和连接状态。
- 文档页面可打开。
- 停止 bridge 后，Hub 显示 disconnected 状态。

### 4.2 平台团队：导入 GitHub 项目

目标：从公开仓库导入项目并发布。

步骤：

1. 输入 GitHub URL。
2. RxDocs fetch repo。
3. RxDocs detect assets。
4. 用户确认 generated manifest。
5. RxDocs validate。
6. RxDocs render preview。
7. 用户 publish。

通过标准：

- 至少识别 README。
- 能识别 docs 目录和 OpenAPI 文件。
- validation report 可读。
- 发布后项目出现在 dashboard。
- docs URL 可访问。

### 4.3 文档消费者：跨项目搜索

目标：找到某个 API 或配置说明。

步骤：

1. 打开全局搜索。
2. 输入查询。
3. 使用项目或 source filter。
4. 打开结果。
5. 复制 Markdown 或打开 AI-readable route。

通过标准：

- 搜索结果包含 title、project、source、highlight。
- 点击结果进入正确页面。
- 筛选不会显示无权限项目。
- 空结果有建议。

### 4.4 AI Agent 用户：发布当前项目文档

目标：通过 MCP 和 Skill 完成文档发布。

步骤：

1. 用户让 Agent 发布当前项目文档。
2. Agent 调用 `rxdocs_scan_project`。
3. Agent 调用 `rxdocs_generate_manifest`。
4. Agent 调用 `rxdocs_validate_manifest`。
5. Agent 请求用户批准发布。
6. Agent 调用 `rxdocs_publish_bundle`。
7. Agent 返回 docs URL。

通过标准：

- Agent 不跳过校验。
- 发布前有明确批准。
- 发布失败时返回 validation report。
- 发布成功时 URL 可访问。
- MCP audit log 记录工具调用。

### 4.5 安全评审者：敏感文件保护

目标：确认 RxDocs 不会误读或发布敏感内容。

步骤：

1. 测试 repo 包含 `.env.local`。
2. manifest 尝试引用 `../secret.md`。
3. bundle 中包含 private key。
4. Local Bridge 请求未声明文件。

通过标准：

- `.env.local` 不进入 source。
- `../secret.md` 被阻断。
- private key 被阻断或触发 fatal diagnostic。
- 未声明文件 API 返回 403/404。
- 错误报告不显示 secret 内容。

## 5. 场景矩阵

| 场景 | 输入 | 预期 |
| --- | --- | --- |
| README only | `README.md` | 生成 overview 页面 |
| Markdown docs | `docs/**/*.md` | 生成导航和页面 |
| MDX docs | `docs/**/*.mdx` | MVP 可作为 Markdown 降级或明确不支持 |
| OpenAPI | `openapi.yaml` | 生成 API overview 和 operations |
| Missing path | manifest source path 不存在 | validation error |
| Duplicate mount | 两个 source mount 相同 | validation error |
| Broken link | 文档链接不存在 | warning 或 error |
| Secret file | `.env` 被引用 | fatal security error |
| Large repo | repo 文件很多 | 跳过 node_modules/dist 等默认排除 |
| Local bridge down | localhost 不可达 | disconnected state |
| Incompatible protocol | bridge schema 不支持 | incompatible state |
| Agent denied publish | 用户拒绝发布 | 不上传，返回本地报告 |
| GitHub private repo | 未授权私有仓库 | 权限错误和 GitHub App 提示 |

## 6. 测试类型

### 6.1 Unit Tests

覆盖：

- manifest parser。
- schema validator。
- path sanitizer。
- source adapter detect/validate。
- diagnostics formatter。
- state transitions。
- MCP tool input schema。

### 6.2 Integration Tests

覆盖：

- GitHub import 到 Document Asset Model。
- Local Bridge API 到 Hub preview。
- Bundle upload 到 ingest pipeline。
- Document Asset Model 到 renderer adapter。
- Search records 和 AI corpus 生成。

### 6.3 E2E Tests

覆盖：

- Add project wizard。
- GitHub import happy path。
- Local Bridge happy path。
- Validation failed and retry。
- Published docs browsing。
- Global search。
- Agent/MCP publish flow with mocked MCP client。

### 6.4 Security Tests

覆盖：

- path traversal。
- symlink escape。
- secret file detection。
- upload zip slip。
- CORS restrictions。
- unauthorized publish。
- private repo access failure。

### 6.5 UX Research / Manual QA

覆盖：

- 新用户是否理解五种接入方式。
- 校验错误是否可修复。
- 用户是否理解 Local Bridge 不上传源码。
- Agent 发布是否让用户感觉可控。
- 文档阅读体验是否和管理界面有清晰边界。

## 7. Fixture 设计

需要准备 fixtures：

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

每个 fixture 包含：

- input files。
- manifest。
- expected diagnostics。
- expected pages。
- expected search records。
- expected AI corpus snippets。

## 8. 协议校验用例

| 用例 | 输入 | 预期 |
| --- | --- | --- |
| valid minimal manifest | readme source | pass |
| unsupported schema version | `schemaVersion: 9.9` | fatal |
| missing project id | no `project.id` | error |
| invalid source type | `type: "wiki"` | error |
| unsafe source path | `../docs` | fatal |
| missing source path | `./not-found` | error |
| duplicate mount | `/api` and `/api` | error |
| llm exclude invalid | glob points outside root | error |

## 9. 渲染评估

每个渲染页面检查：

- title 正确。
- description 正确。
- nav 位置正确。
- TOC 正确。
- code block 可读。
- links 可点击。
- source metadata 可见。
- markdown copy 可用。
- AI-readable route 可用。
- OpenAPI operations 可进入。

## 10. Search 和 AI 评估

Search：

- 查询 title 命中。
- 查询正文命中。
- 查询 API path 命中。
- 查询 source type filter 有效。
- 无结果显示建议。

AI corpus：

- 每页生成 chunk。
- chunk 包含 URL 和 title。
- secret 不进入 corpus。
- 项目级 `llms.txt` 可访问。
- workspace-level `llms.txt` 可访问。

Ask AI / Agent grounding：

- 回答必须引用文档 URL。
- 找不到答案时返回不知道和建议查询。
- 不允许编造不存在的页面。

## 11. MCP/Skill 评估

工具级：

- 每个 MCP tool 有 input schema。
- read-only tool 不写文件。
- write/publish tool 需要用户批准。
- publish 成功返回 docs URL。
- publish 失败返回 diagnostics。

工作流级：

- Agent 会先 scan 再 generate manifest。
- Agent 会 validate 后再 publish。
- Agent 会在发布前说明将上传或注册什么。
- Agent 最终返回 URL、状态、警告。

## 12. 质量门禁

进入 MVP demo 前：

- Unit tests pass。
- Integration tests pass。
- 至少 5 个 fixtures 通过 ingest。
- Local Bridge 手动 QA 通过。
- GitHub import 手动 QA 通过。
- Validation Report 可读。
- 没有已知 secret leak。

进入 public beta 前：

- 10 个以上不同 repo fixtures。
- 私有仓库策略明确。
- MCP publish 审批策略明确。
- 日志和 audit 可查询。
- 错误报告脱敏。

## 13. 需要确认的问题

- 公开 GitHub repo 导入失败率超过多少时阻断发布？
- OpenAPI 渲染第一版是否要求完整交互式 playground？
- MDX 第一版是完整支持，还是先按 Markdown 降级？
- Ask AI 是否进入 MVP，还是先只生成 AI corpus 和 `llms.txt`？
- MCP eval 是否用真实 MCP client，还是先用 contract test？

## 14. 已确认评估约束

- MVP 第一阶段验证本地服务器形态即可：本地 Hub + Local Bridge + public GitHub import。
- 第一版 GitHub import 只测试公开仓库。
- Local Bridge 评估重点是规范化文档资产输出，不测试任意原始文件读取。
- MCP publish 测试必须覆盖用户确认和用户拒绝两条路径。
- 所有本地评估不得使用、安装或运行 Docker / Docker Compose。

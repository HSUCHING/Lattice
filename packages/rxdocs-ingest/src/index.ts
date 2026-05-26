import fs from 'node:fs/promises';
import path from 'node:path';
import type {
  AICorpusChunkAsset,
  DocumentAsset,
  DocumentPageAsset,
  NavNode,
  NormalizedSource,
  SearchRecordAsset,
} from '@rxdocs/document-model';
import {
  type Diagnostic,
  type RxDocsManifest,
  type RxDocsSource,
  isUnsafePath,
  parseManifest,
} from '@rxdocs/protocol';

export interface IngestOptions {
  rootDir: string;
  manifest: RxDocsManifest;
}

export interface DetectOptions {
  rootDir: string;
  projectId?: string;
  projectName?: string;
}

export async function loadManifest(rootDir: string, fileName = 'rxdocs.manifest.json') {
  const file = path.join(rootDir, fileName);
  const raw = await fs.readFile(file, 'utf8');
  return parseManifest(JSON.parse(raw));
}

export async function detectManifest(options: DetectOptions): Promise<RxDocsManifest> {
  const sources: RxDocsSource[] = [];
  const projectName = options.projectName ?? path.basename(options.rootDir);
  const projectId = options.projectId ?? slugify(projectName);

  if (await exists(path.join(options.rootDir, 'README.md'))) {
    sources.push({
      type: 'readme',
      path: './README.md',
      mount: '/',
    });
  }

  if (await exists(path.join(options.rootDir, 'docs'))) {
    sources.push({
      type: 'markdown',
      path: './docs',
      mount: '/docs',
    });
  }

  for (const candidate of ['openapi.yaml', 'openapi.yml', 'openapi.json']) {
    if (await exists(path.join(options.rootDir, candidate))) {
      sources.push({
        type: 'openapi',
        path: `./${candidate}`,
        mount: '/api',
      });
      break;
    }
  }

  return {
    schemaVersion: '0.1',
    project: {
      id: projectId,
      name: projectName,
    },
    sources:
      sources.length > 0
        ? sources
        : [
            {
              type: 'readme',
              path: './README.md',
              mount: '/',
            },
          ],
    navigation: {
      mode: 'auto',
    },
    search: {
      enabled: true,
    },
    llm: {
      include: true,
    },
  };
}

export async function ingestProject(options: IngestOptions): Promise<DocumentAsset> {
  const diagnostics: Diagnostic[] = [];
  const pages: DocumentPageAsset[] = [];
  const sources: NormalizedSource[] = [];

  for (const [index, source] of options.manifest.sources.entries()) {
    const sourceId = `source-${index}`;

    if (isUnsafePath(source.path)) {
      diagnostics.push({
        severity: 'fatal',
        code: 'source.unsafe_path',
        message: `Unsafe source path "${source.path}" is not allowed.`,
        path: `sources.${index}.path`,
      });
      sources.push(toNormalizedSource(sourceId, source, 'invalid'));
      continue;
    }

    const absolutePath = resolveInsideRoot(options.rootDir, source.path);
    if (!absolutePath) {
      diagnostics.push({
        severity: 'fatal',
        code: 'source.path_escape',
        message: `Source path "${source.path}" escapes project root.`,
        path: `sources.${index}.path`,
      });
      sources.push(toNormalizedSource(sourceId, source, 'invalid'));
      continue;
    }

    if (!(await exists(absolutePath))) {
      diagnostics.push({
        severity: 'error',
        code: 'source.not_found',
        message: `Source path "${source.path}" does not exist.`,
        path: `sources.${index}.path`,
        suggestion: 'Create the file or update rxdocs.manifest.json.',
      });
      sources.push(toNormalizedSource(sourceId, source, 'missing'));
      continue;
    }

    sources.push(toNormalizedSource(sourceId, source, 'ready'));

    if (source.type === 'readme') {
      pages.push(await readMarkdownPage(absolutePath, sourceId, source, source.mount, [], source.path));
    }

    if (source.type === 'markdown') {
      const files = await listMarkdownFiles(absolutePath);
      for (const file of files) {
        const relative = path.relative(absolutePath, file);
        const pagePath = markdownPathToUrl(relative);
        const url = joinUrl(source.mount, pagePath);
        pages.push(
          await readMarkdownPage(file, sourceId, source, url, urlToSlugs(pagePath), path.join(source.path, relative)),
        );
      }
    }

    if (source.type === 'openapi') {
      const content = await fs.readFile(absolutePath, 'utf8');
      pages.push({
        id: pageId(sourceId, source.mount),
        sourceId,
        sourceType: source.type,
        path: source.path,
        url: source.mount,
        slugs: urlToSlugs(source.mount),
        title: guessOpenApiTitle(content) ?? 'API Reference',
        description: 'OpenAPI source rendered by RxDocs.',
        format: 'openapi',
        content,
        links: [],
      });
    }
  }

  const navTree = buildNavTree(pages);
  const searchRecords = buildSearchRecords(options.manifest.project.id, pages);
  const aiChunks = buildAiChunks(options.manifest.project.id, pages);

  return {
    project: options.manifest.project,
    manifest: options.manifest,
    sources,
    pages,
    navTree,
    assets: [],
    searchRecords,
    aiChunks,
    diagnostics,
  };
}

function toNormalizedSource(
  id: string,
  source: RxDocsSource,
  status: NormalizedSource['status'],
): NormalizedSource {
  return {
    id,
    type: source.type,
    path: source.path,
    mount: source.mount,
    status,
  };
}

async function readMarkdownPage(
  file: string,
  sourceId: string,
  source: RxDocsSource,
  url: string,
  slugs: string[],
  sourcePath: string,
): Promise<DocumentPageAsset> {
  const content = await fs.readFile(file, 'utf8');
  const { body, frontmatter } = parseFrontmatter(content);
  const title = typeof frontmatter.title === 'string' ? frontmatter.title : guessMarkdownTitle(body);
  const description =
    typeof frontmatter.description === 'string' ? frontmatter.description : undefined;

  return {
    id: pageId(sourceId, url),
    sourceId,
    sourceType: source.type,
    path: sourcePath,
    url,
    slugs,
    title,
    description,
    format: sourcePath.endsWith('.mdx') ? 'mdx' : 'markdown',
    content: body,
    frontmatter,
    links: extractMarkdownLinks(body),
  };
}

async function listMarkdownFiles(root: string): Promise<string[]> {
  const out: string[] = [];
  const entries = await fs.readdir(root, { withFileTypes: true });

  for (const entry of entries) {
    if (shouldIgnoreName(entry.name)) continue;

    const full = path.join(root, entry.name);
    if (entry.isDirectory()) {
      out.push(...(await listMarkdownFiles(full)));
    } else if (entry.isFile() && (entry.name.endsWith('.md') || entry.name.endsWith('.mdx'))) {
      out.push(full);
    }
  }

  return out.sort();
}

function buildNavTree(pages: DocumentPageAsset[]): NavNode[] {
  const roots: NavNode[] = [];
  const folders = new Map<string, NavNode>();

  for (const page of pages) {
    if (page.slugs.length === 0) {
      roots.unshift(toNavNode(page));
      continue;
    }

    let siblings = roots;
    let pathKey = '';

    for (const [index, slug] of page.slugs.entries()) {
      const isLeaf = index === page.slugs.length - 1;
      pathKey = pathKey ? `${pathKey}/${slug}` : slug;

      if (isLeaf) {
        siblings.push(toNavNode(page));
        continue;
      }

      let folder = folders.get(pathKey);
      if (!folder) {
        folder = {
          id: `folder:${pathKey}`,
          title: titleizeSlug(slug),
          url: `/${pathKey}`,
          slugs: pathKey.split('/'),
          children: [],
        };
        folders.set(pathKey, folder);
        siblings.push(folder);
      }

      folder.children ??= [];
      siblings = folder.children;
    }
  }

  sortNavNodes(roots);
  return roots;
}

function toNavNode(page: DocumentPageAsset): NavNode {
  return {
    id: page.id,
    title: page.title,
    url: page.url,
    slugs: page.slugs,
  };
}

function buildSearchRecords(projectId: string, pages: DocumentPageAsset[]): SearchRecordAsset[] {
  return pages.map((page) => ({
    id: `${page.id}:search`,
    projectId,
    pageId: page.id,
    title: page.title,
    body: stripMarkdown(page.content),
    url: page.url,
    tags: [page.sourceType],
  }));
}

function buildAiChunks(projectId: string, pages: DocumentPageAsset[]): AICorpusChunkAsset[] {
  return pages.map((page) => ({
    id: `${page.id}:ai`,
    projectId,
    pageId: page.id,
    title: page.title,
    url: page.url,
    text: `# ${page.title}\nURL: ${page.url}\n\n${page.content}`,
  }));
}

function resolveInsideRoot(rootDir: string, input: string): string | null {
  const resolved = path.resolve(rootDir, input);
  const root = path.resolve(rootDir);
  return resolved === root || resolved.startsWith(`${root}${path.sep}`) ? resolved : null;
}

async function exists(file: string): Promise<boolean> {
  try {
    await fs.access(file);
    return true;
  } catch {
    return false;
  }
}

function shouldIgnoreName(name: string): boolean {
  return (
    name === '.git' ||
    name === 'node_modules' ||
    name === 'dist' ||
    name === 'build' ||
    name === '.next' ||
    name.startsWith('.env') ||
    name.endsWith('.pem') ||
    name.endsWith('.key')
  );
}

function parseFrontmatter(content: string): { body: string; frontmatter: Record<string, unknown> } {
  if (!content.startsWith('---\n')) return { body: content, frontmatter: {} };
  const end = content.indexOf('\n---\n', 4);
  if (end === -1) return { body: content, frontmatter: {} };

  const raw = content.slice(4, end);
  const frontmatter: Record<string, unknown> = {};
  for (const line of raw.split('\n')) {
    const index = line.indexOf(':');
    if (index === -1) continue;
    frontmatter[line.slice(0, index).trim()] = line.slice(index + 1).trim();
  }

  return {
    body: content.slice(end + 5),
    frontmatter,
  };
}

function guessMarkdownTitle(content: string): string {
  const heading = content.split('\n').find((line) => line.startsWith('# '));
  return heading ? heading.replace(/^#\s+/, '').trim() : 'Untitled';
}

function guessOpenApiTitle(content: string): string | undefined {
  const match = content.match(/^\s*title:\s*(.+)$/m) ?? content.match(/"title"\s*:\s*"([^"]+)"/);
  return match?.[1]?.replace(/^["']|["']$/g, '').trim();
}

function markdownPathToUrl(file: string): string {
  const withoutExt = file.replace(/\.(md|mdx)$/i, '');
  const parts = withoutExt.split(path.sep).filter(Boolean);
  if (parts.at(-1) === 'index') parts.pop();
  return parts.join('/');
}

function joinUrl(base: string, child: string): string {
  const normalizedBase = base === '/' ? '' : base.replace(/\/$/, '');
  const normalizedChild = child.replace(/^\//, '');
  return `${normalizedBase}/${normalizedChild}` || '/';
}

function pageId(sourceId: string, url: string): string {
  return `${sourceId}:${url || '/'}`;
}

function urlToSlugs(url: string): string[] {
  return url
    .split('/')
    .map((segment) => segment.trim())
    .filter(Boolean)
    .map(encodeURI);
}

function titleizeSlug(input: string): string {
  return decodeURI(input)
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function sortNavNodes(nodes: NavNode[]) {
  const folderOrder = new Map([
    ['product', 0],
    ['design', 1],
    ['engineering', 2],
    ['evaluation', 3],
  ]);

  nodes.sort((left, right) => {
    if (left.slugs?.length === 0) return -1;
    if (right.slugs?.length === 0) return 1;

    const leftOrder = folderOrder.get(left.slugs?.[0] ?? '') ?? 100;
    const rightOrder = folderOrder.get(right.slugs?.[0] ?? '') ?? 100;
    if (leftOrder !== rightOrder) return leftOrder - rightOrder;

    return left.title.localeCompare(right.title);
  });

  for (const node of nodes) {
    if (node.children) sortNavNodes(node.children);
  }
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function extractMarkdownLinks(content: string) {
  const links: { href: string; text?: string }[] = [];
  const regex = /\[([^\]]+)\]\(([^)]+)\)/g;
  for (const match of content.matchAll(regex)) {
    links.push({ text: match[1], href: match[2] });
  }
  return links;
}

function stripMarkdown(input: string): string {
  return input
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/[#>*_\-[\]()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

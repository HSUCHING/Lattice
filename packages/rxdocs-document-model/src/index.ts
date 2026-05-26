import type { Diagnostic, RxDocsManifest, RxDocsSource } from '@rxdocs/protocol';

export interface ProjectIdentity {
  id: string;
  name: string;
  owner?: string;
  repository?: string;
  description?: string;
}

export interface DocumentAsset {
  project: ProjectIdentity;
  manifest: RxDocsManifest;
  sources: NormalizedSource[];
  pages: DocumentPageAsset[];
  navTree: NavNode[];
  assets: StaticAssetRef[];
  searchRecords: SearchRecordAsset[];
  aiChunks: AICorpusChunkAsset[];
  diagnostics: Diagnostic[];
}

export interface NormalizedSource {
  id: string;
  type: RxDocsSource['type'];
  path: string;
  mount: string;
  status: 'ready' | 'missing' | 'invalid';
}

export interface DocumentPageAsset {
  id: string;
  sourceId: string;
  sourceType: RxDocsSource['type'];
  path: string;
  url: string;
  slugs: string[];
  title: string;
  description?: string;
  format: 'markdown' | 'mdx' | 'openapi';
  content: string;
  frontmatter?: Record<string, unknown>;
  links: LinkRef[];
}

export interface NavNode {
  id: string;
  title: string;
  url: string;
  slugs?: string[];
  children?: NavNode[];
}

export interface LinkRef {
  href: string;
  text?: string;
}

export interface StaticAssetRef {
  id: string;
  path: string;
  contentType?: string;
}

export interface SearchRecordAsset {
  id: string;
  projectId: string;
  pageId: string;
  title: string;
  body: string;
  url: string;
  tags: string[];
}

export interface AICorpusChunkAsset {
  id: string;
  projectId: string;
  pageId: string;
  title: string;
  url: string;
  text: string;
}

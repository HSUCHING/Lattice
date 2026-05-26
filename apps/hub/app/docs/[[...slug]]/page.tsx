import type * as PageTree from 'fumadocs-core/page-tree';
import { createCompiler } from '@fumadocs/mdx-remote';
import { remarkInclude } from 'fumadocs-mdx/config';
import { rehypeCodeDefaultOptions } from 'fumadocs-core/mdx-plugins/rehype-code';
import { remarkMdxMermaid } from 'fumadocs-core/mdx-plugins/remark-mdx-mermaid';
import { transformerTwoslash } from 'fumadocs-twoslash';
import { createFileSystemTypesCache } from 'fumadocs-twoslash/cache-fs';
import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { BookOpen, ClipboardList, FileText, Layers3 } from 'lucide-react';
import rehypeKatex from 'rehype-katex';
import remarkMath from 'remark-math';
import type { Element, ElementContent } from 'hast';
import type { ShikiTransformer } from 'shiki';
import {
  DocsBody,
  DocsDescription,
  DocsPage,
  DocsTitle,
} from 'fumadocs-ui/layouts/docs/page';
import type { DocumentAsset, DocumentPageAsset } from '@rxdocs/document-model';
import { getMDXComponents } from '@/components/mdx';
import { Mermaid } from '@/components/mdx/mermaid';

const BridgeUrl = process.env.RXDOCS_BRIDGE_URL ?? 'http://127.0.0.1:4777';
const compiler = createCompiler({
  rehypeCodeOptions: {
    ...rehypeCodeDefaultOptions,
    addLanguageClass: true,
    defaultLanguage: 'plaintext',
    fallbackLanguage: 'plaintext',
    inline: 'tailing-curly-colon',
    lazy: true,
    themes: {
      light: 'catppuccin-latte',
      dark: 'catppuccin-mocha',
    },
    transformers: [
      ...(rehypeCodeDefaultOptions.transformers ?? []),
      transformerTwoslash({
        typesCache: createFileSystemTypesCache(),
        twoslashOptions: {
          compilerOptions: {
            types: ['@types/node'],
          },
        },
      }),
      transformerEscape(),
    ],
    langs: ['js', 'jsx', 'ts', 'tsx'],
  },
  remarkCodeTabOptions: {
    parseMdx: true,
  },
  remarkNpmOptions: {
    persist: {
      id: 'package-manager',
    },
  },
  remarkImageOptions: false,
  remarkPlugins: (plugins) => [remarkInclude, ...plugins, remarkMath, remarkMdxMermaid],
  rehypePlugins: (plugins) => [rehypeKatex, ...plugins],
});

export const dynamic = 'force-dynamic';

export default async function Page({ params }: PageProps<'/docs/[[...slug]]'>) {
  const asset = await getDocumentAsset();
  const slug = (await params).slug ?? [];
  const currentUrl = slug.length === 0 ? '/' : `/docs/${slug.join('/')}`;
  const page = findPage(asset, currentUrl);
  const { body: MdxContent, toc } = await compiler.compile({
    source: page.content,
    filePath: page.path,
  });
  const title = getPageTitle(asset, page);

  return (
    <DocsLayout
      tree={createPageTree(asset)}
      nav={{
        title: 'RxDocs',
        url: '/',
      }}
      sidebar={{
        defaultOpenLevel: 2,
        prefetch: false,
      }}
    >
      <DocsPage
        toc={toc}
        tableOfContent={{
          style: 'clerk',
        }}
        tableOfContentPopover={{ style: 'clerk' }}
      >
        <div className="rxdocs-doc-meta">
          <span>{page.sourceType}</span>
          <span>{page.url}</span>
          <span>{page.format}</span>
        </div>
        <DocsTitle>{title}</DocsTitle>
        <DocsDescription>{page.description}</DocsDescription>
        <DocsBody className="rxdocs-doc-body text-fd-foreground/90">
          <MdxContent
            components={getMDXComponents({
              Mermaid,
            })}
          />
        </DocsBody>
      </DocsPage>
    </DocsLayout>
  );
}

async function getDocumentAsset(): Promise<DocumentAsset> {
  const response = await fetch(`${BridgeUrl}/api/rxdocs/document-asset`, {
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(`Unable to load RxDocs Local Bridge at ${BridgeUrl}.`);
  }

  return response.json() as Promise<DocumentAsset>;
}

function findPage(asset: DocumentAsset, url: string): DocumentPageAsset {
  return (
    asset.pages.find((page) => page.url === url) ??
    asset.pages.find((page) => toHubDocsHref(page.url) === url) ??
    asset.pages[0] ??
    emptyPage()
  );
}

function toHubDocsHref(url: string): string {
  if (url === '/') return '/docs';
  return url.startsWith('/docs') ? url : `/docs${url}`;
}

function createPageTree(asset: DocumentAsset): PageTree.Root {
  const sourcePages = asset.pages.length > 0 ? asset.pages : [emptyPage()];
  const pageByUrl = new Map(sourcePages.map((page) => [page.url, page]));
  const treeItems = asset.navTree.length > 0 ? asset.navTree : sourcePages.map(pageToNavNode);
  const pages = sourcePages.map((page) => pageToPageTreeItem(asset, page));
  const documentationItems = treeItems
    .filter((node) => node.url !== '/')
    .map((node) => navNodeToPageTreeItem(asset, node, pageByUrl));

  return {
    type: 'root',
    name: asset.project.name,
    description: asset.project.description,
    children: [
      {
        type: 'folder',
        root: true,
        defaultOpen: true,
        name: asset.project.name,
        description: asset.project.description ?? 'Connected documentation project',
        icon: <Layers3 />,
        index: pages[0],
        children: [
          {
            type: 'separator',
            name: 'Overview',
            icon: <BookOpen />,
          },
          pages[0],
          {
            type: 'separator',
            name: 'Documentation',
            icon: <ClipboardList />,
          },
          ...documentationItems,
        ],
      },
    ],
  };
}

function navNodeToPageTreeItem(
  asset: DocumentAsset,
  node: DocumentAsset['navTree'][number],
  pageByUrl: Map<string, DocumentPageAsset>,
): PageTree.Folder | PageTree.Item {
  const page = pageByUrl.get(node.url);
  const children = node.children?.map((child) => navNodeToPageTreeItem(asset, child, pageByUrl));

  if (children && children.length > 0) {
    return {
      type: 'folder',
      name: page ? getPageTitle(asset, page) : node.title,
      description: page?.description,
      icon: page?.sourceType === 'readme' ? <BookOpen /> : <Layers3 />,
      index: page ? pageToPageTreeItem(asset, page) : undefined,
      defaultOpen: true,
      children,
    };
  }

  if (page) return pageToPageTreeItem(asset, page);

  return {
    type: 'page',
    name: node.title,
    url: toHubDocsHref(node.url),
    icon: <FileText />,
  };
}

function pageToPageTreeItem(asset: DocumentAsset, page: DocumentPageAsset): PageTree.Item {
  return {
    type: 'page',
    name: getPageTitle(asset, page),
    description: page.description,
    url: toHubDocsHref(page.url),
    icon: page.sourceType === 'readme' ? <BookOpen /> : <FileText />,
  };
}

function pageToNavNode(page: DocumentPageAsset): DocumentAsset['navTree'][number] {
  return {
    id: page.id,
    title: page.title,
    url: page.url,
    slugs: page.slugs,
  };
}

function getPageTitle(asset: DocumentAsset, page: DocumentPageAsset): string {
  if (page.title === 'Untitled' && page.url === '/') return asset.project.name;
  return page.title;
}

function emptyPage(): DocumentPageAsset {
  return {
    id: 'empty',
    sourceId: 'empty',
    sourceType: 'readme',
    path: '',
    url: '/',
    slugs: [],
    title: 'No docs found',
    format: 'markdown',
    content: 'No normalized documentation pages were returned by the Local Bridge.',
    links: [],
  };
}

function transformerEscape(): ShikiTransformer {
  return {
    name: '@shikijs/transformers:remove-notation-escape',
    code(hast: Element) {
      function replace(node: Element | ElementContent) {
        if (node.type === 'text') {
          node.value = node.value.replace('[\\!code', '[!code');
        } else if ('children' in node) {
          for (const child of node.children) {
            replace(child);
          }
        }
      }

      replace(hast);
      return hast;
    },
  };
}

import type { SearchRecordAsset } from '@rxdocs/document-model';
import { createSearchAPI, type Index } from 'fumadocs-core/search/server';

const BridgeUrl = process.env.RXDOCS_BRIDGE_URL ?? 'http://127.0.0.1:4777';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const api = createSearchAPI('simple', {
    language: 'english',
    indexes: await getSearchIndexes(),
  });

  return api.GET(request);
}

async function getSearchIndexes(): Promise<Index[]> {
  const response = await fetch(`${BridgeUrl}/api/rxdocs/search-index`, {
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(`Unable to load RxDocs search index at ${BridgeUrl}.`);
  }

  const records = (await response.json()) as SearchRecordAsset[];

  return records.map((record) => ({
    title: record.title,
    breadcrumbs: ['RxDocs', record.title],
    content: record.body,
    keywords: record.tags.join(' '),
    url: toHubDocsHref(record.url),
  }));
}

function toHubDocsHref(url: string): string {
  if (url === '/') return '/docs';
  return url.startsWith('/docs') ? url : `/docs${url}`;
}

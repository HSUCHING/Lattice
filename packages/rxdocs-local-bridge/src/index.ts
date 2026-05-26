import http, { type IncomingMessage, type ServerResponse } from 'node:http';
import { ingestProject, loadManifest } from '@rxdocs/ingest';
import { RXDOCS_PROTOCOL_VERSION, validateManifest } from '@rxdocs/protocol';

export interface LocalBridgeOptions {
  rootDir: string;
  host?: string;
  port?: number;
  allowedOrigins?: string[];
}

export interface LocalBridgeHandle {
  url: string;
  close(): Promise<void>;
}

export async function startLocalBridge(options: LocalBridgeOptions): Promise<LocalBridgeHandle> {
  const host = options.host ?? '127.0.0.1';
  const port = options.port ?? 4777;
  const allowedOrigins = options.allowedOrigins ?? [
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://localhost:3777',
    'http://127.0.0.1:3777',
  ];

  const server = http.createServer(async (req, res) => {
    setCors(req, res, allowedOrigins);

    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    try {
      await handleRequest(options.rootDir, req, res);
    } catch (error) {
      json(res, 500, {
        error: error instanceof Error ? error.message : 'Unknown bridge error',
      });
    }
  });

  await new Promise<void>((resolve) => server.listen(port, host, resolve));

  return {
    url: `http://${host}:${port}`,
    close() {
      return new Promise((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      );
    },
  };
}

async function handleRequest(rootDir: string, req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url ?? '/', 'http://127.0.0.1');

  if (req.method !== 'GET' && req.method !== 'POST') {
    json(res, 405, { error: 'Method not allowed' });
    return;
  }

  if (url.pathname === '/api/rxdocs/info') {
    const manifestResult = await loadManifest(rootDir);
    json(res, 200, {
      bridge: 'rxdocs-local-bridge',
      bridgeVersion: '0.0.0',
      protocolVersion: RXDOCS_PROTOCOL_VERSION,
      project: manifestResult.manifest?.project,
      ok: manifestResult.ok,
      diagnostics: manifestResult.diagnostics,
    });
    return;
  }

  if (url.pathname === '/api/rxdocs/manifest') {
    const manifestResult = await loadManifest(rootDir);
    if (!manifestResult.manifest) {
      json(res, 400, manifestResult);
      return;
    }
    json(res, 200, manifestResult.manifest);
    return;
  }

  if (url.pathname === '/api/rxdocs/validate') {
    const manifestResult = await loadManifest(rootDir);
    json(res, manifestResult.ok ? 200 : 400, manifestResult);
    return;
  }

  const asset = await loadAsset(rootDir);
  if (!asset) {
    json(res, 400, {
      ok: false,
      diagnostics: [
        {
          severity: 'error',
          code: 'manifest.invalid',
          message: 'Unable to load rxdocs.manifest.json.',
        },
      ],
    });
    return;
  }

  if (url.pathname === '/api/rxdocs/sources') {
    json(res, 200, asset.sources);
    return;
  }

  if (url.pathname === '/api/rxdocs/pages') {
    json(res, 200, asset.pages);
    return;
  }

  if (url.pathname === '/api/rxdocs/search-index') {
    json(res, 200, asset.searchRecords);
    return;
  }

  if (url.pathname === '/api/rxdocs/ai-corpus') {
    json(res, 200, asset.aiChunks);
    return;
  }

  if (url.pathname === '/api/rxdocs/document-asset') {
    json(res, 200, asset);
    return;
  }

  json(res, 404, { error: 'Not found' });
}

async function loadAsset(rootDir: string) {
  const manifestResult = await loadManifest(rootDir);
  if (!manifestResult.manifest || !validateManifest(manifestResult.manifest).ok) return null;
  return ingestProject({
    rootDir,
    manifest: manifestResult.manifest,
  });
}

function setCors(req: IncomingMessage, res: ServerResponse, allowedOrigins: string[]) {
  const origin = req.headers.origin;
  if (origin && allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function json(res: ServerResponse, status: number, body: unknown) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(body, null, 2));
}

import fs from 'node:fs/promises';
import path from 'node:path';
import { detectManifest, ingestProject, loadManifest } from '@rxdocs/ingest';
import { startLocalBridge } from '@rxdocs/local-bridge';

const command = process.argv[2] ?? 'help';
const cwd = process.cwd();

async function main() {
  if (command === 'init') {
    await init();
    return;
  }

  if (command === 'validate') {
    await validate();
    return;
  }

  if (command === 'serve') {
    await serve();
    return;
  }

  if (command === 'inspect') {
    await inspect();
    return;
  }

  printHelp();
}

async function init() {
  const manifestPath = path.join(cwd, 'rxdocs.manifest.json');
  if (await exists(manifestPath)) {
    console.log('rxdocs.manifest.json already exists.');
    return;
  }

  const manifest = await detectManifest({ rootDir: cwd });
  await fs.writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  console.log('Created rxdocs.manifest.json.');
}

async function validate() {
  const result = await loadManifest(cwd);
  if (result.ok) {
    console.log('Manifest is valid.');
  } else {
    console.error('Manifest has issues:');
  }

  for (const diagnostic of result.diagnostics) {
    console.log(
      `[${diagnostic.severity}] ${diagnostic.code}${diagnostic.path ? ` at ${diagnostic.path}` : ''}: ${diagnostic.message}`,
    );
    if (diagnostic.suggestion) console.log(`  fix: ${diagnostic.suggestion}`);
  }

  process.exitCode = result.ok ? 0 : 1;
}

async function serve() {
  const port = Number(readOption('--port') ?? '4777');
  const host = readOption('--host') ?? '127.0.0.1';
  const handle = await startLocalBridge({ rootDir: cwd, host, port });
  console.log(`RxDocs Local Bridge running at ${handle.url}`);
  console.log('Exposing normalized documentation assets only.');
  console.log('Press Ctrl+C to stop.');
}

async function inspect() {
  const result = await loadManifest(cwd);
  if (!result.manifest) {
    console.error(JSON.stringify(result, null, 2));
    process.exitCode = 1;
    return;
  }

  const asset = await ingestProject({
    rootDir: cwd,
    manifest: result.manifest,
  });
  console.log(JSON.stringify(asset, null, 2));
}

function readOption(name: string): string | undefined {
  const index = process.argv.indexOf(name);
  return index === -1 ? undefined : process.argv[index + 1];
}

async function exists(file: string): Promise<boolean> {
  try {
    await fs.access(file);
    return true;
  } catch {
    return false;
  }
}

function printHelp() {
  console.log(`RxDocs CLI

Usage:
  rxdocs init
  rxdocs validate
  rxdocs serve [--host 127.0.0.1] [--port 4777]
  rxdocs inspect

This CLI does not install, run, or depend on Docker.
`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});

'use client';

import { useEffect, useMemo, useState } from 'react';
import type { DocumentAsset } from '@rxdocs/document-model';

const DEFAULT_BRIDGE_URL = 'http://127.0.0.1:4777';

type LoadState =
  | { status: 'idle' | 'loading'; message?: string }
  | { status: 'connected'; asset: DocumentAsset }
  | { status: 'error'; message: string };

export function HubClient() {
  const [bridgeUrl, setBridgeUrl] = useState(DEFAULT_BRIDGE_URL);
  const [githubUrl, setGithubUrl] = useState('');
  const [state, setState] = useState<LoadState>({ status: 'idle' });

  async function connect() {
    setState({ status: 'loading', message: 'Connecting to Local Bridge...' });
    try {
      const response = await fetch(`${bridgeUrl}/api/rxdocs/document-asset`, {
        cache: 'no-store',
      });

      if (!response.ok) {
        throw new Error(`Bridge responded with HTTP ${response.status}`);
      }

      const asset = (await response.json()) as DocumentAsset;
      setState({ status: 'connected', asset });
    } catch (error) {
      setState({
        status: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Unable to connect to the RxDocs Local Bridge.',
      });
    }
  }

  useEffect(() => {
    void connect();
  }, []);

  const projects = useMemo(() => (state.status === 'connected' ? [state.asset] : []), [state]);

  return (
    <main className="hub-shell">
      <header className="hub-topbar">
        <a className="hub-brand" href="/">
          RxDocs
        </a>
        <nav className="hub-actions" aria-label="Hub actions">
          <a href="#projects">Projects</a>
          <a href="#connect">Connect</a>
        </nav>
      </header>

      <section className="hub-hero">
        <p className="eyebrow">Protocol-first documentation hub</p>
        <h1>Connected documentation projects, rendered with one reading experience.</h1>
        <p>
          RxDocs registers protocol-compliant documentation assets, keeps them searchable and
          manageable, then opens each project in the Fumadocs renderer.
        </p>
      </section>

      {state.status === 'loading' && <section className="panel">{state.message}</section>}

      {state.status === 'error' && (
        <section className="panel error">
          <h2>Local Bridge not connected</h2>
          <p>{state.message}</p>
          <pre>npx @rxdocs/cli init{'\n'}npx @rxdocs/cli serve</pre>
        </section>
      )}

      <section id="projects" className="hub-section">
        <div className="section-heading">
          <p className="eyebrow">Documentation gallery</p>
          <h2>Projects</h2>
        </div>

        {projects.length > 0 ? (
          <div className="project-gallery">
            {projects.map((asset) => (
              <ProjectCard key={asset.project.id} asset={asset} />
            ))}
          </div>
        ) : (
          <div className="empty-gallery">
            <h3>No connected projects</h3>
            <p>Connect a Local Bridge to register the first protocol-compliant docs asset.</p>
          </div>
        )}
      </section>

      <section id="connect" className="hub-section connect-grid">
        <ConnectPanel
          bridgeUrl={bridgeUrl}
          onBridgeUrlChange={setBridgeUrl}
          onConnect={connect}
          loading={state.status === 'loading'}
        />
        <GithubPanel githubUrl={githubUrl} onGithubUrlChange={setGithubUrl} />
      </section>
    </main>
  );
}

function ProjectCard({ asset }: { asset: DocumentAsset }) {
  const fatalCount = asset.diagnostics.filter((item) => item.severity === 'fatal').length;
  const errorCount = asset.diagnostics.filter((item) => item.severity === 'error').length;
  const blockingIssues = fatalCount + errorCount;

  return (
    <article className="project-card">
      <div className="project-card-header">
        <div>
          <p className="eyebrow">Project</p>
          <h3>{asset.project.name}</h3>
        </div>
        <span className={blockingIssues > 0 ? 'status-badge issue' : 'status-badge'}>
          {blockingIssues > 0 ? `${blockingIssues} issue` : 'Ready'}
        </span>
      </div>

      <p className="project-description">{asset.project.description ?? asset.project.id}</p>

      <div className="project-stats">
        <div>
          <span>{asset.sources.length}</span>
          <p>Sources</p>
        </div>
        <div>
          <span>{asset.pages.length}</span>
          <p>Pages</p>
        </div>
        <div>
          <span>{asset.searchRecords.length}</span>
          <p>Search</p>
        </div>
      </div>

      <a className="primary-link" href="/docs">
        Open docs
      </a>
    </article>
  );
}

function ConnectPanel({
  bridgeUrl,
  onBridgeUrlChange,
  onConnect,
  loading,
}: {
  bridgeUrl: string;
  onBridgeUrlChange: (value: string) => void;
  onConnect: () => void;
  loading: boolean;
}) {
  return (
    <section className="connect-panel">
      <p className="eyebrow">Local Bridge</p>
      <h2>Connect a running local docs service</h2>
      <form
        className="connect-form"
        onSubmit={(event) => {
          event.preventDefault();
          void onConnect();
        }}
      >
        <input
          value={bridgeUrl}
          aria-label="Local Bridge URL"
          onChange={(event) => onBridgeUrlChange(event.target.value)}
        />
        <button type="submit" disabled={loading}>
          {loading ? 'Connecting' : 'Connect'}
        </button>
      </form>
    </section>
  );
}

function GithubPanel({
  githubUrl,
  onGithubUrlChange,
}: {
  githubUrl: string;
  onGithubUrlChange: (value: string) => void;
}) {
  return (
    <section className="connect-panel muted-panel">
      <p className="eyebrow">Public GitHub repository</p>
      <h2>Import docs from a repository</h2>
      <form className="connect-form">
        <input
          value={githubUrl}
          aria-label="GitHub repository URL"
          placeholder="https://github.com/org/repo"
          onChange={(event) => onGithubUrlChange(event.target.value)}
        />
        <button type="button" disabled>
          Next
        </button>
      </form>
    </section>
  );
}

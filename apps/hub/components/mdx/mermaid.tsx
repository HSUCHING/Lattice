import { renderMermaidSVG } from 'beautiful-mermaid';
import { CodeBlock, Pre } from 'fumadocs-ui/components/codeblock';

export async function Mermaid({ chart }: { chart: string }) {
  try {
    const svg = renderMermaidSVG(chart.replaceAll('\\n', '\n'), {
      bg: 'var(--color-fd-background)',
      border: 'var(--color-fd-border)',
      componentSpacing: 24,
      font: 'inherit',
      fg: 'var(--color-fd-foreground)',
      interactive: true,
      layerSpacing: 32,
      line: 'var(--color-fd-muted-foreground)',
      muted: 'var(--color-fd-muted-foreground)',
      nodeSpacing: 18,
      padding: 24,
      surface: 'var(--color-fd-card)',
      transparent: true,
    });

    return (
      <div className="not-prose my-4 max-w-full overflow-x-auto rounded-xl border bg-fd-card p-4 shadow-sm">
        <div className="min-w-max" dangerouslySetInnerHTML={{ __html: svg }} />
      </div>
    );
  } catch {
    return (
      <CodeBlock title="Mermaid">
        <Pre>{chart}</Pre>
      </CodeBlock>
    );
  }
}

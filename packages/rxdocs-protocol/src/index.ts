import { z } from 'zod';

export const RXDOCS_PROTOCOL_VERSION = '0.1';

export type DiagnosticSeverity = 'info' | 'warning' | 'error' | 'fatal';

export interface Diagnostic {
  severity: DiagnosticSeverity;
  code: string;
  message: string;
  path?: string;
  suggestion?: string;
}

const projectSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  owner: z.string().optional(),
  repository: z.url().optional(),
  description: z.string().optional(),
});

const sourceBaseSchema = z.object({
  path: z.string().min(1),
  mount: z.string().min(1).startsWith('/'),
});

const readmeSourceSchema = sourceBaseSchema.extend({
  type: z.literal('readme'),
});

const markdownSourceSchema = sourceBaseSchema.extend({
  type: z.literal('markdown'),
  include: z.array(z.string()).optional(),
  exclude: z.array(z.string()).optional(),
});

const openapiSourceSchema = sourceBaseSchema.extend({
  type: z.literal('openapi'),
});

export const sourceSchema = z.discriminatedUnion('type', [
  readmeSourceSchema,
  markdownSourceSchema,
  openapiSourceSchema,
]);

export const rxdocsManifestSchema = z.object({
  schemaVersion: z.literal(RXDOCS_PROTOCOL_VERSION),
  project: projectSchema,
  sources: z.array(sourceSchema).min(1),
  navigation: z
    .object({
      mode: z.enum(['auto', 'manual']).default('auto'),
      items: z.array(z.unknown()).optional(),
    })
    .optional(),
  search: z
    .object({
      enabled: z.boolean().default(true),
    })
    .optional(),
  llm: z
    .object({
      include: z.boolean().default(true),
      exclude: z.array(z.string()).optional(),
    })
    .optional(),
});

export type RxDocsManifest = z.infer<typeof rxdocsManifestSchema>;
export type RxDocsSource = z.infer<typeof sourceSchema>;

export interface ValidationResult {
  ok: boolean;
  manifest?: RxDocsManifest;
  diagnostics: Diagnostic[];
}

export function parseManifest(input: unknown): ValidationResult {
  const parsed = rxdocsManifestSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      diagnostics: parsed.error.issues.map((issue) => ({
        severity: 'error',
        code: 'manifest.schema',
        message: issue.message,
        path: issue.path.join('.'),
        suggestion: 'Update rxdocs.manifest.json to match schemaVersion 0.1.',
      })),
    };
  }

  const diagnostics = validateMounts(parsed.data);

  return {
    ok: diagnostics.every((item) => item.severity !== 'error' && item.severity !== 'fatal'),
    manifest: parsed.data,
    diagnostics,
  };
}

export function validateManifest(input: unknown): ValidationResult {
  return parseManifest(input);
}

export function createMinimalManifest(projectId: string, name: string): RxDocsManifest {
  return {
    schemaVersion: RXDOCS_PROTOCOL_VERSION,
    project: {
      id: projectId,
      name,
    },
    sources: [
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

function validateMounts(manifest: RxDocsManifest): Diagnostic[] {
  const seen = new Map<string, number>();
  const diagnostics: Diagnostic[] = [];

  manifest.sources.forEach((source, index) => {
    const previous = seen.get(source.mount);
    if (previous !== undefined) {
      diagnostics.push({
        severity: 'error',
        code: 'source.duplicate_mount',
        message: `Duplicate mount "${source.mount}" used by sources[${previous}] and sources[${index}].`,
        path: `sources.${index}.mount`,
        suggestion: 'Use a unique mount path for each source.',
      });
    }
    seen.set(source.mount, index);

    if (isUnsafePath(source.path)) {
      diagnostics.push({
        severity: 'fatal',
        code: 'source.unsafe_path',
        message: `Unsafe source path "${source.path}" is not allowed.`,
        path: `sources.${index}.path`,
        suggestion: 'Use a relative path inside the project root.',
      });
    }
  });

  return diagnostics;
}

export function isUnsafePath(path: string): boolean {
  return path.startsWith('/') || path.includes('..') || path.includes('\0');
}

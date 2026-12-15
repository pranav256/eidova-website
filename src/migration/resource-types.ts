export type ResourceEntry = {
  id: string;
  kind: string;
  name: string;
  category: string;
  purpose: string;
  description: string;
  license: string;
  attribution?: string;
  fileCount: number;
  entrypoint: string;
  origin?: string;
  previewFingerprint?: string;
  preview?: { type: string; path?: string; url?: string } | null;
};

export type ResourceFile = { path: string; bytes: number; binary: boolean; mimeType?: string; sha256?: string };

export function safeResourcePath(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= 1000 && !/[\\\x00-\x1f]/.test(value) && !value.split('/').some(part => !part || part === '.' || part === '..');
}

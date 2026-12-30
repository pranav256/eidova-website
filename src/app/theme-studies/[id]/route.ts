import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { getTheme } from '../../../lib/theme-catalog';
import { isThemeId } from '../../../lib/theme-selection';
import focus from '../../../site-theme/study-focus.json';
import { studyDocument, studyPolicy } from '../../../site-theme/study';

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isThemeId(id) || !Object.hasOwn(focus, id)) return new Response('Study not found.', { status: 404 });
  try {
    const theme = getTheme(id);
    const revision = theme?.implementation.revision;
    const requested = new URL(request.url).searchParams.get('revision');
    const member = theme?.sourceFiles?.find(file => file.href === theme.previewHref);
    if (!theme || !revision || !member || requested && requested !== revision) return new Response('Study not found.', { status: 404 });
    const source = await readFile(/* turbopackIgnore: true */ process.cwd() + '/public' + member.href);
    if (source.byteLength !== member.bytes || createHash('sha256').update(source).digest('hex') !== member.sha256) throw new Error('Source integrity check failed.');
    return new Response(studyDocument(id, revision, member.href, source.toString('utf8'), (focus as Record<string, string[]>)[id]), { headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy': studyPolicy,
      'Cache-Control': 'public, max-age=0, must-revalidate',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), autoplay=()',
    } });
  } catch {
    // Keep private source paths out of the public failure response.
    return new Response('This study could not load. The original source is still available from its theme page.', { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}

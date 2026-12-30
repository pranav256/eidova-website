import { isThemeAssetPath } from './assets';

export const studyPolicy = "sandbox allow-scripts allow-forms allow-downloads; default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' data: blob:; connect-src 'none'; form-action 'none'; object-src 'none'; frame-src 'none'; base-uri 'self'; frame-ancestors 'self'";

export function studyDocument(id: string, revision: string, entrypoint: string, source: string, roots: string[]): string {
  if (!isThemeAssetPath(entrypoint, id, revision) || !/^[a-zA-Z0-9_./-]+[.]html$/.test(entrypoint) || !roots.length || roots.length > 4) throw new Error('Invalid study source.');
  const head = source.toLowerCase().indexOf('<head');
  const position = head < 0 ? -1 : source.indexOf('>', head) + 1;
  if (position < 1) throw new Error('Study source has no head.');
  const base = entrypoint.slice(0, entrypoint.lastIndexOf('/') + 1);
  const config = JSON.stringify({ id, revision, roots }).replaceAll('<', String.fromCharCode(92) + 'u003c');
  return source.slice(0, position) + '<base href="' + base + '"><script type="application/json" id="eidova-study-config">' + config + '</script><script src="/theme-study.js"></script>' + source.slice(position);
}

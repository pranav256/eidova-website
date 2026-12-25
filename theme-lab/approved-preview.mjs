import { createHash } from 'node:crypto';
import { readFile, realpath } from 'node:fs/promises';
import { isAbsolute, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const contentDirectory = fileURLToPath(new URL('../../eidova-mcp/content/eidova/', import.meta.url));
export const approvedSystems = JSON.parse(await readFile(new URL('../src/catalog-themes.json', import.meta.url), 'utf8'));
export const approvedThemeIds = new Set(Object.keys(approvedSystems));
const index = JSON.parse(await readFile(join(contentDirectory, 'index.json'), 'utf8'));
const packages = new Map(index.entries.map(entry => [`${entry.kind}/${entry.id}`, entry]));
const missing = () => Object.assign(new Error('Native preview asset was not found.'), { status: 404 });
const safePath = value => typeof value === 'string' && !/[\\:\x00-\x1f]/.test(value)
  && value.split('/').every(part => part && part !== '.' && part !== '..');

function source(themeId) {
  const system = approvedSystems[themeId];
  if (!system) throw missing();
  if (!system.sourceUri) return { system, registry: true, template: false };
  const key = system.sourceUri.replace('design://eidova/', '');
  const entry = packages.get(key);
  if (!entry) throw missing();
  const skin = key === 'design-templates/html-ppt';
  return { system, entry, skin, template: skin || key.startsWith('plugins/examples-html-ppt-') };
}

export function approvedMetadata(themeId) {
  const { system, template, registry } = source(themeId);
  return {
    scheme: system.scheme,
    nativeKind: template ? 'template' : registry ? 'registry' : 'components',
    previewModes: Object.fromEntries(['dark', 'light'].map(mode => [mode, { adapted: mode !== system.scheme }])),
  };
}

// Only semantic colors change in the alternate appearance; native geometry and state rules remain intact.
function appearanceStyle(system, mode, registry = false) {
  if (mode === system.scheme) return '';
  const tokens = system.modes[mode].tokens;
  const aliases = {
    '--bg': '--background', '--bg-soft': '--muted', '--surface': '--card', '--surface-2': '--secondary',
    '--surface-warm': '--muted', '--surface-raised': '--card', '--surface-overlay': '--card',
    '--fg': '--foreground', '--text': '--foreground', '--text-1': '--foreground', '--text-primary': '--foreground',
    '--text-2': '--muted-foreground', '--text-secondary': '--muted-foreground', '--text-3': '--muted-foreground',
    '--faint': '--muted-foreground', '--border': '--border', '--border-soft': '--border',
    '--border-strong': '--border', '--accent': '--primary', '--accent-on': '--primary-foreground',
    '--on-accent': '--primary-foreground', '--focus': '--ring',
  };
  const declarations = registry
    ? Object.entries(tokens).filter(([name]) => !/^--(?:font|radius)/.test(name)).map(([name, value]) => `${name}:${value}!important`).join(';')
    : Object.entries(aliases).map(([name, token]) => `${name}:${tokens[token]}!important`).join(';');
  // The retained dark pill needs its native light label in the alternate appearance.
  const pillLabel = registry && system.componentSource === 'inset-dark' && mode === 'light'
    ? ':root[data-review-mode="light"][data-review-theme="inset-dark"] [class~="[background:var(--pill-gradient)]"][class~="text-foreground"]{color:oklch(1 0 0)}'
    : '';
  const kamiText = system.sourceUri === 'design://eidova/design-systems/kami' && mode === 'dark'
    ? `:root[data-review-theme="kami"][data-review-mode="dark"]{--muted:${tokens['--muted-foreground']}!important;--fg-2:${tokens['--secondary-foreground']}!important;--meta:${tokens['--muted-foreground']}!important;--review-accent-foreground:${tokens['--foreground']};--focus-ring:0 0 0 .125rem ${tokens['--ring']}}:root[data-review-theme="kami"][data-review-mode="dark"] .btn:focus-visible{box-shadow:var(--focus-ring)}:root[data-review-theme="kami"][data-review-mode="dark"] :is(.section-num,.metric-value,.btn-ghost,.code .k,a:not(.btn)){color:var(--review-accent-foreground)}:root[data-review-theme="kami"][data-review-mode="dark"] ul.dash li::before{color:var(--review-accent-foreground)}`
    : '';
  const spotifyLight = system.sourceUri === 'design://eidova/design-systems/spotify' && mode === 'light'
    ? `:root[data-review-theme="spotify"][data-review-mode="light"]{--muted:${tokens['--muted-foreground']}!important}:root[data-review-theme="spotify"][data-review-mode="light"] .card:hover{background-color:var(--surface-2)}`
    : '';
  return `<style data-review-adaptation>:root[data-review-mode]{${declarations};color-scheme:${mode}}html[data-review-mode] body{background-color:var(${registry ? '--background' : '--bg'});color:var(${registry ? '--foreground' : '--text-1,var(--fg,var(--text))'})}${pillLabel}${kamiText}${spotifyLight}</style>`;
}

export async function approvedAsset(themeId, requestedPath, mode) {
  const { system, entry, skin, registry } = source(themeId);
  const main = requestedPath === 'components.html';
  const marker = `<script>document.documentElement.dataset.reviewMode=${JSON.stringify(mode)};document.documentElement.dataset.nativeMode=${JSON.stringify(system.scheme)};document.documentElement.dataset.reviewTheme=${JSON.stringify(themeId)};document.documentElement.style.colorScheme=${JSON.stringify(mode)};</script>`;
  if (registry) {
    if (!main) throw missing();
    // The legacy dialog shadow uses the source's documented modal tier.
    const compatibility = themeId === 'lumen-dark'
      ? '<style data-review-compatibility="lumen-dark">:root[data-review-theme="lumen-dark"]{--shadow-s:var(--shadow-sm);--shadow-m:var(--shadow-md);--shadow-button:var(--shadow-sm);--shadow-button-hover:var(--shadow-md);--shadow-l:var(--shadow-xl)}</style>'
      : '';
    return {
      type: 'text/html', nativeShell: true,
      bytes: `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${system.title} — Native registry components</title><base href="/">${marker}${compatibility}${appearanceStyle(system, mode, true)}</head><body><div id="root"></div><script type="module" src="/theme-lab/native-entry.tsx"></script></body></html>`,
    };
  }
  const originalPath = skin ? 'docs/readme/_theme-cell.html'
    : system.sourcePreviewUrl ? new URL(system.sourcePreviewUrl, 'http://review.local').searchParams.get('path') : entry.preview?.path;
  const path = main ? originalPath || 'components.html' : requestedPath;
  if (!safePath(path)) throw missing();
  const metadata = entry.files.find(file => file.path === path);
  if (!metadata) throw missing();
  const storagePath = metadata.storagePath || `${entry.sourcePath || entry.kind + '/' + entry.id}/${path}`;
  if (!safePath(storagePath)) throw missing();
  const [actual, permittedRoot] = await Promise.all([realpath(join(contentDirectory, storagePath)), realpath(contentDirectory)]);
  const inside = relative(permittedRoot, actual);
  if (!inside || inside.startsWith('..') || isAbsolute(inside)) throw missing();
  const bytes = await readFile(actual);
  if (bytes.length !== metadata.bytes || createHash('sha256').update(bytes).digest('hex') !== metadata.sha256) {
    throw new Error('Native preview integrity check failed.');
  }
  const type = metadata.mimeType || 'application/octet-stream';
  if (type !== 'text/html' || !main) return { bytes, type };
  let html = bytes.toString('utf8').replace(/<base\b[^>]*>/gi, '');
  if (skin) {
    const theme = themeId.replace('template-html-ppt-', '');
    html = html.replaceAll('minimal-white', theme).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
  }
  const directory = path.split('/').slice(0, -1).join('/');
  const base = `<base href="/api/approved-preview/${themeId}/${directory ? directory + '/' : ''}">`;
  const headingFit = themeId === 'kami'
    ? '<style data-review-fit="kami">@media(max-width:639px){:root[data-review-theme="kami"] .hero > h1{font-size:clamp(3rem,12.5vw,5rem);max-inline-size:100%;overflow-wrap:anywhere}}</style>'
    : '';
  const additions = base + marker + headingFit;
  html = html.replace(/<head\b[^>]*>/i, head => head + additions).replace(/<\/head>/i, appearanceStyle(system, mode) + '</head>');
  return { bytes: html, type };
}

import { readFile, writeFile } from 'node:fs/promises';
import { extname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import brand from '../src/brand.json' with { type: 'json' };

export async function syncBrand(root, identity = brand) {
  if (typeof identity.name !== 'string' || !identity.name.trim() || /[\r\n]/.test(identity.name)) throw new Error('Brand name must be a single nonempty line.');
  const type = { '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp' }[extname(identity.logo)];
  if (!type || !identity.logo.startsWith('/') || identity.logo.includes('..')) throw new Error('Brand logo must be a local SVG, PNG or WebP path.');
  const logo = await readFile(resolve(root, 'public', '.' + identity.logo));
  const outputs = [['src/brand/logo.json', JSON.stringify({ dataUrl: 'data:' + type + ';base64,' + logo.toString('base64') }) + '\n']];
  for (const [template, destination] of [['agents.txt', 'AGENTS.md'], ['llms.txt', 'llms.txt']]) {
    const text = await readFile(resolve(root, 'src/brand', template), 'utf8');
    outputs.push(['public/' + destination, text.replaceAll('{{name}}', identity.name)]);
  }
  for (const [relative, output] of outputs) {
    const target = resolve(root, relative);
    if (await readFile(target, 'utf8').catch(() => null) !== output) await writeFile(target, output, 'utf8');
  }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  await syncBrand(fileURLToPath(new URL('../', import.meta.url)));
}

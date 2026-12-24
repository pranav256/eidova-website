import { readFile } from 'node:fs/promises';
import { assertCatalogIdentity, checkNativeCatalogImports } from './native-catalog-guard.mjs';

const read = async file => JSON.parse(await readFile(file, 'utf8'));
const palettes = await read('src/catalog-themes.json');
const { entries } = await read('src/resource-catalog.json');
const families = await read('src/design-families.json');
const generated = await read('src/generated/theme-catalog.json');
const counts = assertCatalogIdentity({ palettes, entries, families, generated });
const graph = checkNativeCatalogImports();
console.log(`${counts.themes} canonical identities; ${counts.palettes} palettes with exact live family coverage; all ${counts.sourcePackages} original source packages; ${graph.roots.length} native entrypoints and ${graph.files.length} first-party dependency files checked.`);

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = async file => JSON.parse(await readFile(file, 'utf8'));
const palettes = await read('src/catalog-themes.json');
const consolidations = await read('src/theme-consolidations.json');
const { entries } = await read('src/resource-catalog.json');
assert.ok(!Object.hasOwn(palettes, 'eidova-default'), 'The base appearance URL value is reserved');
assert.equal(Object.keys(palettes).length, 110, 'Only the 110 approved themes are selectable');
assert.ok(!Object.hasOwn(palettes, 'airtable'), 'The Maybe selection remains excluded');
for (const [retired, canonical] of Object.entries(consolidations)) {
  assert.ok(!Object.hasOwn(palettes, retired), retired + ': retired themes are not selectable');
  assert.ok(Object.hasOwn(palettes, canonical), retired + ': replacement is a selectable theme');
  assert.ok(!Object.hasOwn(consolidations, canonical), retired + ': replacements resolve without chains');
}
const systems = entries.filter(entry => entry.kind === 'design-systems');
assert.equal(new Set(systems.map(entry => entry.id)).size, systems.length);
for (const system of systems) {
  const palette = palettes[system.id] ?? palettes[consolidations[system.id]];
  if (!palette) continue;
  for (const mode of ['light', 'dark']) {
    assert.ok(palette.modes[mode], system.id + ': missing ' + mode);
    for (const key of ['--background', '--foreground', '--primary', '--primary-foreground', '--radius', '--font-sans']) {
      assert.equal(typeof palette.modes[mode].tokens[key], 'string', system.id + ': missing ' + key);
    }
  }
}
for (const file of ['App.tsx', 'Showcase.tsx', 'ResourceLibrary.tsx', 'theme.ts']) {
  const source = await readFile('src/' + file, 'utf8');
  assert.ok(!source.includes("from './catalog-themes.json'") && !source.includes("from './resource-catalog.json'"), file + ': use the shared catalog');
}
console.log(Object.keys(palettes).length + ' approved themes; all ' + systems.length + ' original source packages remain available; ' + Object.keys(consolidations).length + ' consolidated IDs resolve to approved themes.');

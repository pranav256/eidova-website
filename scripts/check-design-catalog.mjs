import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = async file => JSON.parse(await readFile(file, 'utf8'));
const palettes = await read('src/catalog-themes.json');
const { entries } = await read('src/resource-catalog.json');
const families = await read('src/design-families.json');
const grouped = families.flatMap(family => [family.representative, ...family.variants]);
assert.equal(new Set(grouped).size, grouped.length, 'Each selectable theme belongs to one live family');
assert.deepEqual([...grouped].sort(), Object.keys(palettes).sort(), 'Live family metadata covers exactly the approved themes');
assert.ok(!Object.hasOwn(palettes, 'eidova-default'), 'The base appearance URL value is reserved');
assert.equal(Object.keys(palettes).length, 62, 'Only the 62 approved themes are selectable');
assert.ok(!Object.hasOwn(palettes, 'airtable'), 'The Maybe selection remains excluded');
const systems = entries.filter(entry => entry.kind === 'design-systems');
assert.equal(new Set(systems.map(entry => entry.id)).size, systems.length);
assert.equal(systems.length, 152, 'All original design-system source packages remain available');
for (const [id, palette] of Object.entries(palettes)) {
  for (const mode of ['light', 'dark']) {
    assert.ok(palette.modes[mode], id + ': missing ' + mode);
    for (const key of ['--background', '--foreground', '--primary', '--primary-foreground', '--radius', '--font-sans']) {
      assert.equal(typeof palette.modes[mode].tokens[key], 'string', id + ': missing ' + key);
    }
  }
}
for (const file of ['App.tsx', 'Playground.tsx', 'theme.ts']) {
  const source = await readFile('src/' + file, 'utf8');
  assert.ok(!source.includes("from './catalog-themes.json'") && !source.includes("from './resource-catalog.json'"), file + ': use the shared catalog');
}
assert.ok(!(await readFile('src/design-catalog.ts', 'utf8')).includes('resource-catalog.json'), 'Shared palettes must not load the source library');
console.log(Object.keys(palettes).length + ' approved themes with exact live family coverage; all ' + systems.length + ' original source packages remain available.');

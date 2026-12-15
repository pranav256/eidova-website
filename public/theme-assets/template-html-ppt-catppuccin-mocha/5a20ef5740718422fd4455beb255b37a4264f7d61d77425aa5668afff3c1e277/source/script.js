const cats = [
  {coat: 'ginger', items: ['Striped blanket', 'Blue mouse', 'Window hammock'], routine: 'Pip likes to watch the room from a high shelf. A slow blink usually earns one back.'},
  {coat: 'white and blue', items: ['Felt tunnel', 'Yellow ball', 'Soft basket'], routine: 'Miso spends the afternoon in a felt tunnel. Roll a ball past the opening to invite a game.'},
  {coat: 'grey', items: ['Wool mat', 'Crinkle bag', 'Green comb'], routine: 'Velvet dozes on a wool mat by the desk. A gentle voice is a good introduction before an evening brush.'}
];
const cat = document.querySelector('#cat');
const items = document.querySelector('#items');
const note = document.querySelector('#note');
const save = document.querySelector('#save');
const preview = document.querySelector('#preview');
const drafts = cats.map(() => ({packed: new Set(), note: ''}));

function update() {
  const profile = cats[cat.selectedIndex];
  const draft = drafts[cat.selectedIndex];
  draft.note = note.value;
  const list = profile.items.map(item => `${draft.packed.has(item) ? '[x]' : '[ ]'} ${item}`);
  preview.textContent = [`${cat.value} · Soft Landing`, profile.routine, '', `Packed (${draft.packed.size}/${list.length})`, ...list, '', 'Note for the next home', draft.note.trim() || 'No extra notes.'].join('\n');
  save.download = `${cat.value.toLowerCase()}-handover.txt`;
  save.href = `data:text/plain;charset=utf-8,${encodeURIComponent(preview.textContent.toWellFormed())}`;
}
function openCat() {
  const profile = cats[cat.selectedIndex];
  const draft = drafts[cat.selectedIndex];
  document.querySelector('#name').textContent = cat.value;
  document.querySelector('#routine').textContent = profile.routine;
  document.querySelector('#portrait-title').textContent = `${cat.value}, a ${profile.coat} cat on a lavender blanket`;
  document.querySelector('#portrait').dataset.cat = cat.value;
  items.replaceChildren();
  for (const item of profile.items) {
    const label = document.createElement('label');
    const check = document.createElement('input');
    check.type = 'checkbox';
    check.checked = draft.packed.has(item);
    check.addEventListener('change', () => {
      if (check.checked) draft.packed.add(item);
      else draft.packed.delete(item);
      update();
    });
    label.append(check, item);
    items.append(label);
  }
  note.value = draft.note;
  update();
}
cat.addEventListener('change', openCat);
note.addEventListener('input', update);
openCat();
const scheme = matchMedia('(prefers-color-scheme: dark)');
function appearance() {
  document.documentElement.dataset.mode = new URLSearchParams(location.search).get('mode') || (scheme.matches ? 'dark' : 'light');
}
scheme.addEventListener('change', appearance);
appearance();

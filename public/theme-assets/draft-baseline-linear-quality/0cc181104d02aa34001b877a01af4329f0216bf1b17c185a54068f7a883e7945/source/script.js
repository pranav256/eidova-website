const before = document.querySelector('#before');
const after = document.querySelector('#after');
const all = document.querySelector('#all');
const changes = document.querySelector('#changes');
const undo = document.querySelector('#undo');
const sample = [before.value, after.value];
let previous;
function compare() {
  const a = before.value ? before.value.split('\n') : [];
  const b = after.value ? after.value.split('\n') : [];
  const table = Array.from({length:a.length + 1}, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      table[i][j] = a[i] === b[j] ? 1 + table[i+1][j+1] : Math.max(table[i+1][j], table[i][j+1]);
    }
  }
  const rows = document.createDocumentFragment();
  function row(kind, line, text) {
    const item = document.createElement('li');
    item.dataset.kind = kind;
    const label = document.createElement('span');
    label.textContent = kind + ' ' + (line + 1);
    const body = document.createElement('b');
    body.textContent = text || '(blank line)';
    item.append(label,body);
    rows.append(item);
  }
  let i = 0, j = 0;
  while (i < a.length || j < b.length) {
    if (a[i] === b[j]) {
      if (all.checked) row('Same',j,b[j]);
      i++; j++;
    } else if (j === b.length || (i < a.length && table[i+1][j] >= table[i][j+1])) {
      row('Removed',i,a[i]); i++;
    } else {
      row('Added',j,b[j]); j++;
    }
  }
  changes.replaceChildren(rows);
  const same = table[0][0];
  document.querySelector('#count').textContent = !i && !j ? 'Enter a draft to begin' : same === i && same === j ? 'No differences' : (i-same) + ' removed, ' + (j-same) + ' added';
}
function load(values) {
  previous = [before.value,after.value];
  [before.value,after.value] = values;
  undo.disabled = false;
  compare();
}
for (const field of [before,after]) field.oninput = () => { undo.disabled = true; compare(); };
all.onchange = compare;
document.querySelector('#swap').onclick = () => load([after.value,before.value]);
document.querySelector('#example').onclick = () => load(sample);
document.querySelector('#clear').onclick = () => load(['','']);
undo.onclick = () => { load(previous); undo.disabled = true; };
compare();

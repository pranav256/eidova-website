const dark = matchMedia('(prefers-color-scheme: dark)');
function applyMode() {
  document.body.dataset.mode = dark.matches ? 'dark' : 'light';
}
applyMode();
dark.addEventListener('change', applyMode);

const form = document.querySelector('form');
const line = document.querySelector('#line');
const tray = document.querySelector('#sorts');
const save = document.querySelector('#save');
const blocks = new Map();

for (const letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
  const block = document.createElement('label');
  block.innerHTML = `<span aria-hidden="true">${letter}</span><strong></strong>
    <input type="number" min="0" max="999" required value="2" aria-label="${letter} on hand" aria-describedby="need-${letter} note-${letter}">
    <small id="note-${letter}"></small>`;
  block.querySelector('strong').id = `need-${letter}`;
  tray.append(block);
  blocks.set(letter, block);
}

function count() {
  const letters = line.value.replace(/[^a-zA-Z]/g, '').toUpperCase();
  const excluded = [...new Set(line.value.replace(/[a-zA-Z\s]/g, ''))];
  const manual = excluded.length ? `Check separately: ${excluded.join(' ')}` : '';
  const missing = [];
  const rows = [];
  let invalid = false;
  for (const [letter, block] of blocks) {
    const needed = letters.split(letter).length - 1;
    const input = block.querySelector('input');
    block.hidden = !needed;
    input.disabled = !needed;
    if (!needed) continue;
    const valid = input.validity.valid;
    const deficit = valid ? Math.max(0, needed - input.valueAsNumber) : 0;
    const note = !valid ? 'Use 0–999' : deficit ? `Short ${deficit}` : 'In stock';
    block.classList.toggle('short', deficit > 0 || !valid);
    block.querySelector('strong').textContent = `Need ${needed}`;
    block.querySelector('small').textContent = note;
    input.setAttribute('aria-invalid', String(!valid));
    if (!valid) invalid = true;
    if (deficit) missing.push(`${deficit} × ${letter}`);
    rows.push(`${letter}    ${needed} needed    ${input.value} on hand    ${note}`);
  }
  const total = `${letters.length} ${letters.length === 1 ? 'sort' : 'sorts'} needed`;
  const result = !letters ? 'Enter a letter from A to Z.' : invalid ? 'Use whole numbers from 0 to 999.' :
    missing.length ? `Borrow ${missing.join(', ')}` : 'All requested A–Z letters are in stock.';
  document.querySelector('#total').textContent = total;
  document.querySelector('#shortage').textContent = result.replaceAll(' × ', '\u00a0×\u00a0');
  document.querySelector('#excluded').textContent = manual;
  save.hidden = !letters || invalid;
  const slip = ['Sort Room / Capital letters', line.value, '', total, ...rows, '', result, manual];
  save.href = `data:text/plain;charset=utf-8,${encodeURIComponent(slip.join('\n'))}`;
}

form.addEventListener('input', count);
form.addEventListener('submit', event => event.preventDefault());
form.addEventListener('reset', () => requestAnimationFrame(count));
form.hidden = false;
count();

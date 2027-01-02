const fields = [...document.querySelectorAll('.counts input')];
const parts = fields.map(field => field.labels[0].textContent.trim());
const modes = [...document.querySelectorAll('.mode button')];
const singers = document.querySelector('#singers');
const rows = document.querySelector('#rows');
const statusLine = document.querySelector('#total');
const problem = document.querySelector('#problem');
const download = document.querySelector('#download');
let mixed = false;

function voiceOrder(counts) {
  const voices = counts.flatMap((count, part) => Array.from({ length: count }, (_, position) => ({ part, position })));
  if (mixed) voices.sort((a, b) => a.position - b.position);
  return voices.map(voice => parts[voice.part][0]);
}

function seat(letter, x, y) {
  const dot = document.createElementNS(singers.namespaceURI, 'use');
  dot.setAttribute('href', '#voice');
  dot.setAttribute('class', letter);
  dot.setAttribute('x', x);
  dot.setAttribute('y', y);
  const label = document.createElementNS(singers.namespaceURI, 'text');
  label.setAttribute('x', x);
  label.setAttribute('y', y + 5);
  label.textContent = letter;
  singers.append(dot, label);
}

function arrange() {
  const counts = fields.map(field => field.valueAsNumber);
  const invalid = fields.findIndex(field => !field.validity.valid);
  const empty = counts.every(count => count === 0);
  singers.replaceChildren();
  rows.replaceChildren();
  modes.forEach((button, i) => button.setAttribute('aria-pressed', String(i === Number(mixed))));
  if (invalid >= 0 || empty) {
    problem.textContent = invalid >= 0 ? `Enter a whole number from 0 to 18 for ${parts[invalid].toLowerCase()}.` : 'Add at least one singer to make a plan.';
    statusLine.textContent = 'Waiting for voice counts';
    document.querySelector('#description').textContent = statusLine.textContent;
    download.hidden = true;
    download.removeAttribute('href');
    return;
  }
  problem.textContent = '';
  const order = voiceOrder(counts);
  const rowCount = Math.ceil(order.length / 12);
  const mode = mixed ? 'Mixed voices' : 'Grouped by part';
  statusLine.textContent = `${order.length} ${order.length === 1 ? 'singer' : 'singers'} in ${rowCount} ${rowCount === 1 ? 'row' : 'rows'}`;
  document.querySelector('#description').textContent = `${mode}. ${statusLine.textContent}. Read the row sheet for individual seats.`;
  const sheet = [mode, statusLine.textContent, 'Front to back, from the conductor’s left to right.', '', ...parts.map((name, i) => `${name} ${counts[i]}`), ''];
  for (let i = 0; i < rowCount; i++) {
    const length = Math.floor(order.length / (rowCount - i));
    const row = order.splice(0, length);
    const baseline = 161 + ((rowCount - 1) / 2 - i) * 41;
    row.forEach((letter, j) => {
      const dx = (j - (length - 1) / 2) * 64;
      seat(letter, 480 + dx, baseline - 29 + 59 * (dx / 352) ** 2);
    });
    const item = document.createElement('li');
    item.textContent = row.join('  ');
    rows.append(item);
    sheet.push(`Row ${i + 1}    ${row.join('  ')}`);
  }
  download.href = `data:text/plain;charset=utf-8,${encodeURIComponent(sheet.join('\n'))}`;
  download.hidden = false;
}
fields.forEach(field => field.addEventListener('input', arrange));
modes.forEach((button, i) => button.addEventListener('click', () => {
  mixed = i === 1;
  arrange();
}));
document.querySelector('#restore').addEventListener('click', () => {
  fields.forEach(field => field.value = field.defaultValue);
  mixed = false;
  arrange();
});
document.querySelector('#lights').addEventListener('click', event => {
  const dark = document.documentElement.dataset.mode !== 'dark';
  event.currentTarget.setAttribute('aria-pressed', String(dark));
  document.documentElement.dataset.mode = dark ? 'dark' : 'light';
});
arrange();

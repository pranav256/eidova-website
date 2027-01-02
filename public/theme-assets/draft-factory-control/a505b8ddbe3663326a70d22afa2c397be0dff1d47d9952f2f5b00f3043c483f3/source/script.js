const grid = document.querySelector('.grid');
const repeat = document.querySelector('#repeat');
const save = document.querySelector('.save');
const undo = document.querySelector('#undo');
const scheme = matchMedia('(prefers-color-scheme: dark)');
const initial = '001100' + '010010' + '101101' + '101101' + '010010' + '001100';
const edits = [];
let card = initial;

function draw() {
  const thread = document.querySelector('input:checked').value;
  const colour = getComputedStyle(document.documentElement).getPropertyValue(`--yarn-${thread}`).trim();
  document.documentElement.style.setProperty('--thread', colour);
  let weave = '<rect width="60" height="60" fill="#f4e8d3"/>';
  let count = 0;
  for (let index = 0; index < card.length; index++) {
    const on = card[index] === '1';
    grid.children[index].setAttribute('aria-pressed', on);
    const x = (index % 6) * 10;
    const y = Math.floor(index / 6) * 10;
    if (on) {
      count++;
      weave += `<rect x="${x}" y="${y}" width="10" height="10" fill="${colour}"/>`;
    }
    const strands = on ? `M${x + 2} ${y}v10m5 0v-10` : `M${x} ${y + 2}h10m0 5h-10`;
    weave += `<path d="${strands}" stroke="#33281d" opacity=".16"/>`;
  }
  repeat.innerHTML = weave;
  document.querySelector('#count').textContent = `${count} of 36 punched`;
  undo.disabled = !edits.length;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="480" viewBox="0 0 720 480"><title>Selvedge Works, ${thread} repeat</title><defs><pattern id="cloth" width="60" height="60" patternUnits="userSpaceOnUse">${weave}</pattern></defs><rect width="720" height="480" fill="url(#cloth)"/></svg>`;
  if (save.href) URL.revokeObjectURL(save.href);
  save.href = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  save.download = `selvedge-${thread}.svg`;
}

function edit(next) {
  if (next === card) return;
  edits.push(card);
  card = next;
  draw();
}

for (let index = 0; index < card.length; index++) {
  const button = document.createElement('button');
  button.tabIndex = index === 0 ? 0 : -1;
  button.setAttribute('aria-label', `Row ${Math.floor(index / 6) + 1}, column ${index % 6 + 1}`);
  button.addEventListener('click', () => edit(card.slice(0, index) + (card[index] === '1' ? '0' : '1') + card.slice(index + 1)));
  button.addEventListener('focus', () => {
    grid.querySelector('[tabindex="0"]').tabIndex = -1;
    button.tabIndex = 0;
  });
  button.addEventListener('keydown', event => {
    if (event.key === ' ' || event.key === 'Spacebar') {
      event.preventDefault();
      edit(card.slice(0, index) + (card[index] === '1' ? '0' : '1') + card.slice(index + 1));
      return;
    }
    const delta = { ArrowUp: -6, ArrowRight: 1, ArrowDown: 6, ArrowLeft: -1 }[event.key];
    if (!delta) return;
    event.preventDefault();
    if ((delta === 1 && index % 6 === 5) || (delta === -1 && index % 6 === 0)) return;
    grid.children[index + delta]?.focus();
  });
  grid.append(button);
}
document.querySelector('fieldset').addEventListener('change', draw);
document.querySelector('#reset').addEventListener('click', () => edit(initial));
undo.addEventListener('click', () => {
  card = edits.pop();
  draw();
  if (undo.disabled) grid.querySelector('[tabindex="0"]').focus({ preventScroll: true });
});
function appearance() {
  document.documentElement.dataset.mode = new URLSearchParams(location.search).get('mode') || (scheme.matches ? 'dark' : 'light');
}
appearance();
scheme.addEventListener('change', appearance);
draw();

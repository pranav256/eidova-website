const scheme = matchMedia('(prefers-color-scheme: dark)');
function appearance() { const mode = new URLSearchParams(location.search).get('mode'); document.documentElement.dataset.mode = ['light','dark'].includes(mode) ? mode : scheme.matches ? 'dark' : 'light'; document.querySelector('#mode').setAttribute('aria-pressed', String(document.documentElement.dataset.mode === 'dark')); }
scheme.addEventListener('change', appearance); appearance();
const target = document.querySelector('select');
const beads = document.querySelector('#beads');
let value = 99;
const places = [100, 10, 1];
const names = ['hundreds', 'tens', 'ones'];
const keys = [];
places.forEach((amount, i) => {
  const column = document.createElement('div');
  for (const step of [amount, -amount]) {
    const button = document.createElement('button');
    button.textContent = step > 0 ? `+${step}` : `−${amount}`;
    button.setAttribute('aria-label', `${step > 0 ? 'Add' : 'Subtract'} ${amount}`);
    button.addEventListener('click', () => { value += step; draw(); });
    column.append(button);
    keys.push({button, step});
  }
  document.querySelector('#keys').append(column);
});
function draw() {
  const digits = places.map(amount => Math.floor(value / amount) % 10);
  beads.replaceChildren();
  digits.forEach((count, i) => {
    for (let j = 0; j < count; j++) {
      const bead = document.createElementNS(beads.namespaceURI, 'use');
      bead.setAttribute('href', '#bead');
      bead.setAttribute('x', 70 + i * 140);
      bead.setAttribute('y', 260 - j * 27);
      beads.append(bead);
    }
  });
  keys.forEach(({button, step}) => { button.disabled = value + step < 0 || value + step > 999; });
  const reading = digits.map((digit, i) => `${digit} ${digit === 1 ? names[i].slice(0, -1) : names[i]}`).join(', ');
  document.querySelector('output').replaceChildren(...digits.map(digit => {
    const cell = document.createElement('span');
    cell.textContent = digit;
    return cell;
  }));
  document.querySelector('#description').textContent = reading;
  document.querySelector('#answer').textContent = value === Number(target.value) ? `You made ${value}! Choose another target.` : reading;
}
function restart() { value = [99, 195, 412][target.selectedIndex]; draw(); }
target.addEventListener('change', restart);
document.querySelector('#start').addEventListener('click', restart);
document.querySelector('#mode').addEventListener('click', event => {
  const dark = document.documentElement.dataset.mode === 'light';
  document.documentElement.dataset.mode = dark ? 'dark' : 'light';
  const url = new URL(location.href);
  url.searchParams.set('mode', document.documentElement.dataset.mode);
  history.replaceState(history.state, '', url); scheme.removeEventListener('change', appearance);
  event.currentTarget.setAttribute('aria-pressed', String(dark));
});
restart();

const limit = document.querySelector('#limit');
const tokens = document.querySelectorAll('.token');
const undo = document.querySelector('#undo');
const next = document.querySelector('#next');
const book = document.querySelector('#history');
const points = [];

const scheme = matchMedia('(prefers-color-scheme: dark)');
function appearance() {
  const mode = new URLSearchParams(location.search).get('mode');
  document.documentElement.dataset.mode = ['light', 'dark'].includes(mode) ? mode : (scheme.matches ? 'dark' : 'light');
}
appearance();
scheme.addEventListener('change', appearance);

function render() {
  const hare = points.filter(side => side === 0).length;
  const heron = points.length - hare;
  const finished = Math.max(hare, heron) === Number(limit.value);
  const leader = hare > heron ? 'Hare' : 'Heron';
  document.querySelector('#goal').textContent = limit.value;
  document.querySelector('#game').textContent = `Game ${book.childElementCount + 1}`;
  document.querySelector('#hare').textContent = hare;
  document.querySelector('#heron').textContent = heron;
  const result = document.querySelector('#result');
  result.textContent = finished ? `${leader} wins!` : hare === heron ? 'All square' : `${leader} leads`;
  result.setAttribute('aria-label', `Hare ${hare}, Heron ${heron}. ${result.textContent}`);
  limit.disabled = points.length > 0;
  undo.disabled = points.length === 0;
  next.hidden = !finished;
  tokens.forEach(token => { token.disabled = finished; });
  if (finished) next.focus({ preventScroll: true });
}

tokens.forEach((token, side) => token.addEventListener('click', () => {
  points.push(side);
  render();
}));
limit.addEventListener('change', render);
undo.addEventListener('click', () => {
  points.pop();
  render();
  if (!points.length) tokens[0].focus({ preventScroll: true });
});
next.addEventListener('click', () => {
  const game = document.createElement('li');
  game.textContent = `Hare ${document.querySelector('#hare').textContent} – ${document.querySelector('#heron').textContent} Heron`;
  book.append(game);
  points.length = 0;
  render();
  limit.focus({ preventScroll: true });
});
render();

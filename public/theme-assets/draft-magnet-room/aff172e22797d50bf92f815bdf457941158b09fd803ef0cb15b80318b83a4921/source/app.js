const deals = [
  [[2, 4], [3, 1], [4, 6], [5, 2], [6, 3], [1, 5]],
  [[2, 5], [0, 2], [3, 0], [2, 2], [1, 3], [4, 1], [5, 4]]
];
const pips = [[], [5], [1, 9], [1, 5, 9], [1, 3, 7, 9], [1, 3, 5, 7, 9], [1, 3, 4, 6, 7, 9]];
const selector = document.querySelector('select');
const ends = document.querySelectorAll('.ends button');
const hand = document.querySelector('#hand');
const train = document.querySelector('ol');
const statusLine = document.querySelector('[role=status]');
const undo = document.querySelector('#undo');
const moves = [];
let side = 1;
let chain;
function domino(pair, tag) {
  const tile = document.createElement(tag);
  tile.className = 'tile';
  tile.setAttribute('aria-label', `Domino ${pair[0]} and ${pair[1]}`);
  for (const value of pair) {
    const half = document.createElement('span');
    for (const cell of pips[value]) {
      const pip = document.createElement('i');
      pip.style.gridArea = `${Math.ceil(cell / 3)} / ${(cell - 1) % 3 + 1}`;
      half.append(pip);
    }
    tile.append(half);
  }
  return tile;
}
function edge() { return side ? chain.at(-1)[1] : chain[0][0]; }
function update() {
  train.replaceChildren(...chain.map(pair => domino(pair, 'li')));
  const done = !hand.querySelector('button:enabled');
  ends.forEach((button, i) => {
    button.textContent = i ? `Right ${chain.at(-1)[1]}` : `Left ${chain[0][0]}`;
    button.setAttribute('aria-pressed', String(i === side));
    button.disabled = done;
  });
  statusLine.textContent = done ? 'Every tile fits. Train complete!' : `Match ${edge()} on the ${side ? 'right' : 'left'}.`;
  undo.disabled = !moves.length;
}
function play(pair, button) {
  if (!pair.includes(edge())) {
    statusLine.textContent = `That tile has no ${edge()}. Choose another tile or switch ends.`;
    return;
  }
  const match = pair[1 - side] === edge() ? pair : [pair[1], pair[0]];
  if (side) chain.push(match);
  else chain.unshift(match);
  moves.push({side, button});
  button.disabled = true;
  update();
  (hand.querySelector('button:enabled') || undo).focus();
}
function deal() {
  const [start, ...tiles] = deals[selector.selectedIndex];
  chain = [start];
  moves.length = 0;
  side = 1;
  hand.replaceChildren(...tiles.map(pair => {
    const button = domino(pair, 'button');
    button.addEventListener('click', () => play(pair, button));
    return button;
  }));
  update();
}
ends.forEach((button, i) => button.addEventListener('click', () => { side = i; update(); }));
undo.addEventListener('click', () => {
  const last = moves.pop();
  side = last.side;
  if (side) chain.pop();
  else chain.shift();
  last.button.disabled = false;
  update();
  last.button.focus();
});
selector.addEventListener('change', deal);
document.querySelector('#deal').addEventListener('click', deal);
document.querySelector('#mode').addEventListener('click', event => {
  const dark = document.documentElement.dataset.mode === 'light';
  document.documentElement.dataset.mode = dark ? 'dark' : 'light';
  event.currentTarget.setAttribute('aria-pressed', String(dark));
});
deal();

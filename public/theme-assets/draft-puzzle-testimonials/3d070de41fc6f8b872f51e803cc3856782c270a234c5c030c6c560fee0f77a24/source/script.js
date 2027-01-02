const rounds = [
  [['note', 'book', 'A little book for writing in.', 'Think of a place to keep reminders.'], ['rain', 'coat', 'A jacket that keeps you dry.', 'You may want one before going outdoors.'], ['ear', 'ring', 'Jewellery worn on an ear.', 'A small piece often worn as a pair.']],
  [['foot', 'ball', 'A ball made for kicking.', 'This sport uses a goal and a goalkeeper.'], ['tooth', 'brush', 'A small brush for cleaning teeth.', 'You might use one after breakfast.'], ['snow', 'man', 'A figure rolled and stacked from snow.', 'A winter figure often has a carrot nose.']],
  [['cup', 'cake', 'A small cake baked in its own case.', 'A sweet treat served with tea.'], ['door', 'bell', 'A signal that a visitor has arrived.', 'You can hear one when a guest calls.'], ['sleep', 'walk', 'To get up and walk while still asleep.', 'A person may do this during the night.']]
];
const board = document.querySelector('.pieces');
const message = document.querySelector('#message');
const hint = document.querySelector('#hint');
const next = document.querySelector('#next');
const book = document.querySelector('dl');
const total = document.querySelector('#total');
const empty = document.querySelector('#empty');
let round = 0;
let selected;

function openRound() {
  selected = null;
  next.hidden = true;
  hint.hidden = false;
  document.querySelector('#round').textContent = `Round ${round + 1} of 3`;
  message.textContent = 'Find three pairs to fill your dictionary.';
  board.replaceChildren();
  const order = [[1, 2, 0], [2, 0, 1], [2, 1, 0]][round];
  for (const index of [0, 1, 2, ...order]) {
    const side = board.childElementCount < 3 ? 0 : 1;
    const button = document.createElement('button');
    button.textContent = rounds[round][index][side];
    button.dataset.pair = index;
    if (side === 0) button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => choose(button, side));
    board.append(button);
  }
}

function choose(piece, side) {
  if (!side) {
    selected?.setAttribute('aria-pressed', 'false');
    selected = piece;
    selected.setAttribute('aria-pressed', 'true');
    message.textContent = `What goes after “${piece.textContent}”?`;
    return;
  }
  if (!selected) {
    message.textContent = 'Start with one of the top three words.';
    return;
  }
  const [start, end, meaning] = rounds[round][selected.dataset.pair];
  if (piece.dataset.pair !== selected.dataset.pair) {
    message.textContent = 'That ending belongs with another start. Try a different ending.';
    return;
  }
  selected.disabled = piece.disabled = true;
  selected.setAttribute('aria-pressed', 'false');
  selected = null;
  const word = document.createElement('dt');
  const definition = document.createElement('dd');
  word.textContent = start + end;
  definition.textContent = meaning;
  book.append(word, definition);
  empty.hidden = true;
  total.textContent = book.childElementCount / 2;
  message.textContent = `${start + end} — ${meaning}`;
  const remaining = board.querySelector('[aria-pressed]:enabled');
  if (remaining) remaining.focus({ preventScroll: true });
  else {
    hint.hidden = true;
    next.hidden = false;
    next.textContent = round === 2 ? 'Read all nine words' : 'Next round';
    next.focus();
  }
}

hint.addEventListener('click', () => {
  const piece = selected || board.querySelector('[aria-pressed]:enabled');
  const [start, , , clue] = rounds[round][piece.dataset.pair];
  message.textContent = `Start with “${start}”. ${clue}`;
});
next.addEventListener('click', () => {
  if (round === 2) {
    document.querySelector('#book').scrollIntoView();
    return;
  }
  round++;
  openRound();
  board.firstElementChild.focus();
});
document.querySelector('#restart').addEventListener('click', () => {
  round = 0;
  book.replaceChildren();
  total.textContent = 0;
  empty.hidden = false;
  openRound();
  document.querySelector('#top').scrollIntoView();
  board.firstElementChild.focus({ preventScroll: true });
});
const scheme = matchMedia('(prefers-color-scheme: dark)');
function appearance() {
  document.documentElement.dataset.mode = new URLSearchParams(location.search).get('mode') || (scheme.matches ? 'dark' : 'light');
}
scheme.addEventListener('change', appearance);
appearance();
openRound();

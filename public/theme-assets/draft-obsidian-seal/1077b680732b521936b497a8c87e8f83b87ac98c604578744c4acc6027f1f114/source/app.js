const board = document.querySelector('#board');
const horse = document.querySelector('#horse');
const seal = document.querySelector('#seal');
const course = document.querySelector('select');
const undo = document.querySelector('#undo');
const moves = document.querySelector('ol');
const nameOf = i => 'ABCDE'[i % 5] + (5 - Math.floor(i / 5));
const route = [];
const squares = Array.from({length:25}, (_, i) => {
  const square = document.createElement('button');
  square.addEventListener('click', () => {
    route.push(i);
    draw();
    (board.querySelector('button:enabled') || undo).focus({preventScroll:true});
  });
  board.append(square);
  return square;
});
function draw() {
  const last = route.at(-1);
  const target = course.selectedIndex ? 2 : 4;
  const par = course.selectedIndex ? 2 : 4;
  const count = route.length - 1;
  const won = last === target;
  moves.replaceChildren();
  for (const i of route) {
    const item = document.createElement('li');
    item.textContent = nameOf(i);
    moves.append(item);
  }
  squares.forEach((square, i) => {
    const dx = Math.abs(i % 5 - last % 5);
    const dy = Math.abs(Math.floor(i / 5) - Math.floor(last / 5));
    square.disabled = won || route.includes(i) || dx * dy !== 2;
    square.setAttribute('aria-label', nameOf(i) + (i === last ? ', knight' : i === target ? ', seal' : ''));
    square.textContent = route.includes(i) ? String(route.indexOf(i) + 1) : '';
  });
  squares[last].replaceChildren(horse);
  squares[target].append(seal);
  undo.disabled = !count;
  const goal = nameOf(target);
  const status = won ? count === par ? `Shortest route to ${goal} found!` : `Seal reached at ${goal}.` : board.querySelector(':enabled') ? `Aim for ${goal}.` : `No jumps left before ${goal}. Undo a jump.`;
  document.querySelector('#result').textContent = `${status} Jumps: ${count}. Best possible: ${par}.`;
}
function reset() {
  route.length = 0;
  route.push(20);
  draw();
}
undo.addEventListener('click', () => { route.pop(); draw(); if (undo.disabled) course.focus(); });
course.addEventListener('change', reset);
document.querySelector('#reset').addEventListener('click', reset);
document.querySelector('#night').addEventListener('click', event => {
  const dark = document.documentElement.dataset.mode !== 'dark';
  document.documentElement.dataset.mode = dark ? 'dark' : 'light';
  event.currentTarget.setAttribute('aria-pressed', String(dark));
});
reset();

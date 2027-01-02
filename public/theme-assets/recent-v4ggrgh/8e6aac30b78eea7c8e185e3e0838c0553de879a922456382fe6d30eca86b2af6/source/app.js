const pools = [[0, 4], [0, 3, 5, 8], [1, 2, 3, 4, 6, 8]];
const select = document.querySelector('select');
const grid = document.querySelector('#grid');
const undo = document.querySelector('#undo');
const hint = document.querySelector('#hint');
const statusLine = document.querySelector('[role=status]');
const moves = [];
const row = i => Math.floor(i / 3);
const column = i => i % 3;
const position = i => `Row ${row(i) + 1}, column ${column(i) + 1}`;
const icons = [];
for (let i = 0; i < 9; i++) {
  const button = document.createElement('button');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '-52 -52 104 104');
  svg.setAttribute('aria-hidden', 'true');
  const icon = document.createElementNS(svg.namespaceURI, 'use');
  icon.setAttribute('transform', `rotate(${i * 23})`);
  icons.push(icon);
  svg.append(icon);
  button.append(svg);
  button.addEventListener('click', () => { moves.push(i); draw(); });
  grid.append(button);
}
// Each press reverses itself, so only positions pressed an odd number of times matter.
function remaining() {
  const steps = new Set(pools[select.selectedIndex]);
  for (const move of moves) {
    if (steps.has(move)) steps.delete(move);
    else steps.add(move);
  }
  return [...steps];
}
function draw() {
  const steps = remaining();
  let count = 0;
  [...grid.children].forEach((button, i) => {
    const changes = steps.filter(j => Math.abs(row(j) - row(i)) + Math.abs(column(j) - column(i)) <= 1);
    const open = changes.length % 2 === 0;
    if (open) count++;
    button.removeAttribute('data-hint');
    button.setAttribute('aria-label', `${position(i)}, ${open ? 'open' : 'closed'}`);
    icons[i].setAttribute('href', open ? '#bloom' : '#bud');
  });
  const solved = count === 9;
  for (const button of grid.children) button.disabled = solved;
  document.querySelector('#count').textContent = `${count} of 9 open`;
  statusLine.textContent = solved ? `Pool complete in ${moves.length} moves. Try another pool.` : `Moves so far ${moves.length}`;
  hint.disabled = solved;
  undo.disabled = !moves.length;
  if (solved) select.focus();
}
hint.addEventListener('click', () => {
  const [i] = remaining();
  grid.children[i].setAttribute('data-hint', '');
  statusLine.textContent = `Try ${position(i).toLowerCase()}.`;
  grid.children[i].focus();
});
undo.addEventListener('click', () => {
  const i = moves.pop();
  draw();
  grid.children[i].focus();
});
function restart() { moves.length = 0; draw(); }
select.addEventListener('change', restart);
document.querySelector('#reset').addEventListener('click', restart);
restart();

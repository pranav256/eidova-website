const puzzles = [
  {points:{A:[17,85],B:[17,39],C:[50,11],D:[83,39],E:[83,85]}, edges:['AB','BC','CD','DE','EA','BD','AD','BE']},
  {points:{A:[14,18],B:[14,82],C:[50,50],D:[86,18],E:[86,82]}, edges:['AB','BC','CA','CD','DE','EC']},
  {points:{A:[15,20],B:[85,20],C:[85,80],D:[15,80],E:[50,50]}, edges:['AB','BC','CD','AE','EB','ED','EC']}
];
const drawing = document.querySelector('#drawing');
const board = document.querySelector('#board svg');
const points = [...document.querySelectorAll('#points input')];
const state = document.querySelector('#state');
const undo = document.querySelector('#undo');
const reset = document.querySelector('#reset');
const draw = document.querySelector('#draw');
const path = [];
const used = [];
function edgeTo(letter) {
  const last = path.at(-1);
  return puzzles[drawing.selectedIndex].edges.find(edge => edge === last + letter || edge === letter + last);
}
function update() {
  const puzzle = puzzles[drawing.selectedIndex];
  const last = path.at(-1);
  const options = Object.keys(puzzle.points).filter(letter => edgeTo(letter) && !used.includes(edgeTo(letter)));
  for (const line of board.children) line.classList.toggle('used',used.includes(line.dataset.edge));
  document.querySelector('#path').value = path.length ? path.join(' → ') : '0 of ' + puzzle.edges.length + ' lines';
  undo.disabled = reset.disabled = !path.length;
  draw.disabled = used.length === puzzle.edges.length;
  for (const point of points) {
    point.checked = point.value === (last || 'A');
    point.disabled = draw.disabled;
  }
  if (!last) state.textContent = 'Choose a starting point.';
  else if (draw.disabled) { state.textContent = 'Complete. You traced all ' + used.length + ' lines.'; reset.focus(); }
  else if (!options.length) state.textContent = 'Dead end. Undo a step to try another route.';
  else state.textContent = 'From ' + last + ' you can go to ' + options.join(', ') + '.';
}
draw.onclick = () => {
  const letter = points.find(point => point.checked).value;
  if (path.length) {
    const edge = edgeTo(letter);
    if (!edge) { state.textContent = 'No direct line from ' + path.at(-1) + ' to ' + letter + '.'; return; }
    if (used.includes(edge)) { state.textContent = 'You already traced that line.'; return; }
    used.push(edge);
  }
  path.push(letter);
  update();
};
function start() {
  const puzzle = puzzles[drawing.selectedIndex];
  path.length = used.length = 0;
  board.replaceChildren();
  for (const edge of puzzle.edges) {
    const line = document.createElementNS(board.namespaceURI,'line');
    line.dataset.edge = edge;
    [...edge].forEach((letter,i) => {
      const [x,y] = puzzle.points[letter];
      line.setAttribute('x' + (i+1),x);
      line.setAttribute('y' + (i+1),y);
    });
    board.append(line);
  }
  for (const point of points) {
    const [x,y] = puzzle.points[point.value];
    point.parentElement.style.left = x + '%';
    point.parentElement.style.top = y + '%';
  }
  update();
}
undo.onclick = () => { path.pop(); used.pop(); update(); if (!path.length) points[0].focus(); };
reset.onclick = () => { start(); points[0].focus(); };
drawing.onchange = start;
start();

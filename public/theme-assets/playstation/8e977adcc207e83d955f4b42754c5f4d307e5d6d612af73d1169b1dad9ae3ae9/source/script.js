const get = id => document.getElementById(id);
const courses = [
  {start:0, goal:34, walls:[3, 12, 15, 26, 27, 32]},
  {start:5, goal:0, walls:[1, 9, 13, 17, 21, 24, 28, 32]},
  {start:0, goal:28, walls:[2, 8, 10, 16, 20, 22, 25, 33]}
];
const coords = cell => 'translate(' + (cell % 6 * 60 + 30) + ' ' + (Math.floor(cell / 6) * 60 + 30) + ')';
const square = cell => String.fromCharCode(65 + cell % 6) + (Math.floor(cell / 6) + 1);
let course, cell, moves;
function draw(blocked) {
  const won = cell === course.goal;
  get('skater').setAttribute('transform', coords(cell));
  get('go').disabled = won;
  const count = moves + (moves === 1 ? ' glide' : ' glides');
  get('status').value = (won ? 'On gold! ' : blocked ? 'Blocked. ' : '') + count + ' · ' + square(cell);
}
function reset() {
  course = courses[get('course').selectedIndex];
  cell = course.start;
  moves = 0;
  get('goal').setAttribute('transform', coords(course.goal));
  get('rocks').replaceChildren();
  for (const wall of course.walls) {
    const block = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    block.setAttribute('href', '#block');
    block.setAttribute('transform', coords(wall));
    get('rocks').append(block);
  }
  get('map').textContent = 'Columns A through F. Rows 1 through 6 from the top. Start ' + square(cell) + '. Goal ' + square(course.goal) + '. Walls ' + course.walls.map(square).join(', ');
  draw(false);
}
function glide(step) {
  if (cell === course.goal) return;
  const start = cell;
  while (true) {
    const next = cell + step;
    if (next < 0 || next >= 36 || course.walls.includes(next)) break;
    if (Math.abs(step) === 1 && Math.floor(next / 6) !== Math.floor(cell / 6)) break;
    cell = next;
  }
  if (cell !== start) moves++;
  draw(cell === start);
}
get('rink').onkeydown = event => {
  const step = {ArrowUp:-6, ArrowDown:6, ArrowRight:1, ArrowLeft:-1}[event.key];
  if (!step) return;
  event.preventDefault();
  get('direction').value = step;
  glide(step);
};
get('go').onclick = () => glide(Number(get('direction').value));
get('reset').onclick = get('course').onchange = reset;
reset();

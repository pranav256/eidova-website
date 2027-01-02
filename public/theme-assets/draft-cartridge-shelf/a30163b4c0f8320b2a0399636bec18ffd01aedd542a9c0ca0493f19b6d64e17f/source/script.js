const levels = [
  ['D..#....B', '##.#.###.', '...a...#.', '.#####.#.', '...#...#.', '##b#####.', '.........'],
  ['D..a..#..', '.#.##.#.#', '.#.#..#.#', '##.##...#', '...#.##..', '.#.b..##.', '.#.#....B'],
  ['...#....B', '.#.a.###.', '.#.#.#...', '.#.###.#.', '.#.b...#.', '.###.###.', 'D...##...']
];
const directions = {ArrowUp: -9, ArrowRight: 1, ArrowDown: 9, ArrowLeft: -1};
const cartridges = document.querySelectorAll('.shelf button');
const maze = document.querySelector('#maze');
const screen = document.querySelector('#status');
const games = levels.map(rows => ({map: rows.join(''), position: rows.join('').indexOf('D'), moves: 0, charged: false, won: false}));
let active = 0;
for (let i = 0; i < 63; i++) maze.append(document.createElement('span'));

function destination(game, key) {
  const target = game.position + directions[key];
  const tile = game.map[target];
  if (!tile || Math.abs(game.position % 9 - target % 9) > 1 || tile === '#' || tile === (game.charged ? 'a' : 'b')) return -1;
  return target;
}

function draw() {
  const game = games[active];
  for (const [index, cell] of [...maze.children].entries()) {
    const tile = game.map[index];
    if (tile === 'a' || tile === 'b') cell.className = tile === (game.charged ? 'a' : 'b') ? 'shut' : 'open';
    else if (tile === 'B' && !game.charged) cell.className = 'battery';
    else cell.className = tile === '#' ? 'wall' : tile === 'D' ? 'dock' : '';
    if (index === game.position) cell.classList.add('robot');
  }
  document.querySelector('#moves').textContent = `${game.moves} ${game.moves === 1 ? 'move' : 'moves'}`;
  const completed = games.filter(item => item.won).length;
  document.querySelector('#progress').textContent = `${completed} of 3 complete`;
  cartridges[active].classList.toggle('done', game.won);
  const open = Object.keys(directions).filter(key => destination(game, key) >= 0).map(key => key.slice(5));
  const goal = game.charged ? game.map.indexOf('D') : game.map.indexOf('B');
  const position = index => `row ${Math.floor(index / 9) + 1}, column ${index % 9 + 1}`;
  maze.setAttribute('aria-label', `Robot at ${position(game.position)}. ${game.charged ? 'Ring' : 'Battery'} at ${position(goal)}. Open directions ${open.join(', ')}.`);
  screen.textContent = game.won ? (completed === 3 ? 'All three mazes complete!' : 'Back at the ring! Pick another cartridge.') : game.charged ? 'Gates switched. Return to the ring.' : 'Find the battery. Return to the ring.';
}
function move(key) {
  const game = games[active];
  if (game.won) return;
  const target = destination(game, key);
  if (target === -1) {
    screen.textContent = 'Blocked. Try a different direction.';
    return;
  }
  game.position = target;
  game.moves++;
  if (game.map[target] === 'B') game.charged = true;
  if (game.map[target] === 'D' && game.charged) game.won = true;
  draw();
}
cartridges.forEach((button, index) => button.addEventListener('click', () => {
  cartridges[active].setAttribute('aria-pressed', 'false');
  active = index;
  button.setAttribute('aria-pressed', 'true');
  document.querySelector('#level').textContent = button.lastChild.textContent;
  draw();
  maze.focus({preventScroll:true});
}));
document.querySelector('.console').addEventListener('keydown', event => {
  if (event.altKey || event.metaKey || event.ctrlKey || !directions[event.key]) return;
  event.preventDefault();
  move(event.key);
});
document.querySelectorAll('[data-key]').forEach(button => button.addEventListener('click', () => move(button.dataset.key)));
document.querySelector('#reset').addEventListener('click', () => {
  const game = games[active];
  game.position = game.map.indexOf('D');
  game.moves = 0;
  game.charged = game.won = false;
  draw();
});
const scheme = matchMedia('(prefers-color-scheme: dark)');
function appearance() {
  const mode = new URLSearchParams(location.search).get('mode');
  document.documentElement.dataset.mode = ['light', 'dark'].includes(mode) ? mode : (scheme.matches ? 'dark' : 'light');
}
scheme.addEventListener('change', appearance);
appearance();
draw();

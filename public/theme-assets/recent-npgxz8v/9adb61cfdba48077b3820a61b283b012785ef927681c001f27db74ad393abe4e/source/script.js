const archive = {
  fold: {name: 'Fold', wall: 'Slab', moves: [
    [110, 421, 'scoop', -14, 'Start together', 'Both hands share the low scoop on the left.'],
    [203, 329, 'wedge', 12, 'Right edge', 'The right hand reaches across to a flat lip above the seam.'],
    [132, 230, 'pinch', -12, 'Back left', 'The left hand catches the narrow waist just below the corner.'],
    [248, 141, 'wedge', -26, 'Open out', 'A broad triangular face brings the right hand back towards the centre.'],
    [322, 58, 'scoop', 5, 'Match the top', 'Both hands settle on the wide finish above the last bolt row.']
  ]},
  hook: {name: 'Hook', wall: 'Overhang', moves: [
    [348, 420, 'wedge', 18, 'Low shelf', 'The opening shelf points down towards the right corner.'],
    [254, 367, 'pinch', 58, 'Turn in', 'A small pinch turns the left wrist towards the wall.'],
    [158, 289, 'wedge', -38, 'Long cross', 'The right hand crosses over to the wedge on the left.'],
    [84, 183, 'scoop', 72, 'Round the bend', 'A sideways scoop sets up the change of direction.'],
    [198, 121, 'pinch', 20, 'Unwind', 'The right hand comes back across the seam to the pinch.'],
    [311, 56, 'scoop', -7, 'High finish', 'The last scoop sits just above the upper panel.']
  ]},
  drift: {name: 'Drift', wall: 'Vertical', moves: [
    [82, 418, 'pinch', 12, 'Left corner', 'The low pinch starts a traverse across the bottom panel.'],
    [205, 371, 'wedge', 25, 'Shift right', 'The next ledge sits almost level with the starting hand.'],
    [354, 309, 'pinch', 80, 'Across the seam', 'The narrow pinch points back towards the centre.'],
    [297, 211, 'scoop', 52, 'Reverse', 'The left hand takes the first deep scoop on the way back.'],
    [178, 160, 'pinch', -40, 'Small target', 'A sloping pinch marks the longest leftward span.'],
    [92, 61, 'wedge', 8, 'Last edge', 'A flat upper edge has just enough space for both hands.']
  ]}
};
const next = document.querySelector('#next');
const back = document.querySelector('#back');
const holds = document.querySelector('#holds');
let route;
let step;
function showMove(index) {
  step = index;
  const [, , , , move, detail] = route.moves[index];
  document.querySelector('#move').textContent = move;
  document.querySelector('#detail').textContent = detail;
  document.querySelector('#count').textContent = `Hold ${index + 1} of ${route.moves.length}`;
  for (const [i, group] of [...holds.children].entries()) group.classList.toggle('current', i === index);
  next.textContent = index === route.moves.length - 1 ? 'Replay' : 'Next hold';
  back.disabled = index === 0;
}
function openRoute() {
  const links = [...document.querySelectorAll('nav a')];
  const active = links.find(link => link.hash === location.hash);
  if (!active && route) return;
  const link = active || links[0];
  route = archive[link.hash.slice(1)];
  for (const item of links) item.removeAttribute('aria-current');
  link.setAttribute('aria-current', 'page');
  document.querySelector('#name').textContent = route.name;
  document.querySelector('#wall').textContent = route.wall;
  document.querySelector('#map-title').textContent = `${route.name} hold map`;
  document.querySelector('#path').setAttribute('points', route.moves.map(([x,y]) => `${x},${y}`).join(' '));
  const svg = tag => document.createElementNS('http://www.w3.org/2000/svg', tag);
  holds.replaceChildren();
  route.moves.forEach(([x,y,shape,angle], i) => {
    const group = svg('g');
    group.setAttribute('transform', `translate(${x} ${y})`);
    const hold = svg('use');
    hold.setAttribute('href', `#${shape}`);
    hold.setAttribute('transform', `rotate(${angle})`);
    const ring = svg('circle');
    ring.setAttribute('r', '51');
    const number = svg('text');
    number.textContent = i + 1;
    group.append(hold, ring, number);
    holds.append(group);
  });
  showMove(0);
}
next.addEventListener('click', () => showMove((step + 1) % route.moves.length));
back.addEventListener('click', () => showMove(step - 1));
window.addEventListener('hashchange', openRoute);
openRoute();
const system = matchMedia('(prefers-color-scheme: dark)');
function appearance() {
  document.documentElement.dataset.mode = new URLSearchParams(location.search).get('mode') || (system.matches ? 'dark' : 'light');
}
system.addEventListener('change', appearance);
appearance();

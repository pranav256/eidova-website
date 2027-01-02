const arches = [
  ['A100 100 0 0 1 300 190', 100, 'A half circle joins the two sides. Its centre sits halfway between the spring points.'],
  ['A145 145 0 0 1 300 190', 40, 'This shallow arc comes from a circle with its centre below the spring points. Notice the corners where the curve meets the sides.'],
  ['A162.5 162.5 0 0 1 200 40A162.5 162.5 0 0 1 300 190', 150, 'Two circular arcs lean towards one another. Their meeting point makes a sharp crown.'],
  ['A100 65 0 0 1 300 190', 65, 'A wide half ellipse turns tightly at each side and flattens across the top. The curve meets each side smoothly.'],
  ['C100 105 180 151 200 55C220 151 300 105 300 190', 135, 'Follow one side from the dot to the tip. The curve bends one way and then the other, like a stretched S.'],
  ['A50 50 0 0 1 150 140A50 50 0 0 1 250 140A50 50 0 0 1 300 190', 100, 'Three rounded lobes form the top. Two inward points separate the central lobe from its neighbours.']
];
const keys = [...document.querySelectorAll('.index button')];
const names = keys.map(key => key.textContent);
const pin = document.querySelector('#pin');
const mode = document.querySelector('#mode');
const curve = i => 'M100 190' + arches[i][0];
const number = i => String(i + 1).padStart(2, '0');
let current = 0;
let pinned = null;

function show(index) {
  current = index;
  const name = names[index];
  const profile = curve(index);
  const pinnedHere = pinned === index;
  const comparing = pinned !== null && !pinnedHere;
  const line = comparing ? curve(pinned) : '';
  const crown = arches[index][1];
  const outline = profile + 'V314M100 190V314';
  document.querySelector('#rim').setAttribute('d', outline);
  document.querySelector('#outline').setAttribute('d', outline);
  document.querySelector('#void').setAttribute('d', profile + 'V314H100Z');
  document.querySelector('#pin-line').setAttribute('d', line);
  document.querySelector('#name').textContent = name;
  document.querySelector('#number').textContent = number(index) + ' / 06';
  document.querySelector('#observation').textContent = arches[index][2];
  document.querySelector('#drawing').textContent = name + ' arch seen from the front' + (comparing ? ' with a dashed ' + names[pinned] + ' profile.' : '.');
  let note = '';
  if (pinnedHere) note = name + ' pinned. Choose another arch to see both curves.';
  if (comparing) {
    const other = arches[pinned][1];
    const relation = crown === other ? 'level with' : crown > other ? 'higher than' : 'lower than';
    note = 'The ' + name + ' crown is ' + relation + ' the dashed ' + names[pinned] + ' crown.';
  }
  document.querySelector('#comparison').textContent = note;
  pin.textContent = pinned === null ? 'Pin outline' : 'Remove outline';
  keys.forEach((key, i) => key.setAttribute('aria-pressed', i === index));
}

keys.forEach((key, i) => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '45 11 310 310');
  svg.setAttribute('aria-hidden', 'true');
  const opening = document.createElementNS(svg.namespaceURI, 'path');
  opening.setAttribute('d', curve(i) + 'V307H100Z');
  svg.append(opening);
  key.dataset.number = number(i);
  key.prepend(svg);
  key.addEventListener('click', () => show(i));
});
pin.addEventListener('click', () => {
  pinned = pinned === null ? current : null;
  show(current);
});
document.querySelector('#next').addEventListener('click', () => show((current + 1) % arches.length));
function paper(dark) {
  document.documentElement.dataset.paper = dark ? 'dark' : 'light';
  mode.textContent = dark ? 'Light paper' : 'Dark paper';
}
mode.addEventListener('click', () => paper(document.documentElement.dataset.paper !== 'dark'));
paper(matchMedia('(prefers-color-scheme: dark)').matches);
show(0);

const drawing = document.querySelector('#drawing');
const lens = document.querySelector('#lens');
const magnified = document.querySelector('#magnified');
const zoom = document.querySelector('#zoom');
const parts = [...document.querySelectorAll('.parts button')];
const notes = [
  document.querySelector('#explanation').textContent,
  'The teeth on each wheel engage a smaller pinion. Look for the red pivot at the centre of the first wheel.',
  'The balance rocks back and forth. Its thin spring draws it back towards the centre after each swing.'
];
let x = 206;
let y = 225;
let activePart = 0;
function inspect(nextX, nextY) {
  x = Math.max(94, Math.min(546, Math.round(nextX)));
  y = Math.max(94, Math.min(436, Math.round(nextY)));
  lens.setAttribute('transform', `translate(${x} ${y})`);
  magnified.setAttribute('transform', `scale(${zoom.value}) translate(${-x} ${-y})`);
  const distances = parts.map(button => Math.hypot(x - button.dataset.x, y - button.dataset.y));
  const closest = Math.min(...distances);
  const index = closest < 94 ? distances.indexOf(closest) : -1;
  if (index === activePart) return;
  activePart = index;
  parts.forEach((button, i) => button.setAttribute('aria-pressed', String(index === i)));
  document.querySelector('#explanation').textContent = notes[index] || 'The glass is between parts. Choose a name above to centre it on that part.';
}
parts.forEach(button => button.addEventListener('click', () => inspect(button.dataset.x, button.dataset.y)));
zoom.addEventListener('change', () => inspect(x, y));
function point(event) {
  const rect = drawing.getBoundingClientRect();
  inspect((event.clientX - rect.left) * 640 / rect.width, (event.clientY - rect.top) * 530 / rect.height);
}
drawing.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  drawing.setPointerCapture(event.pointerId);
  point(event);
});
drawing.addEventListener('pointermove', event => {
  if (drawing.hasPointerCapture(event.pointerId)) point(event);
});
const arrows = {ArrowLeft: [-1,0], ArrowRight: [1,0], ArrowUp: [0,-1], ArrowDown: [0,1]};
drawing.addEventListener('keydown', event => {
  if (!arrows[event.key] || event.altKey || event.ctrlKey || event.metaKey) return;
  event.preventDefault();
  const [dx, dy] = arrows[event.key];
  const step = event.shiftKey ? 2 : 12;
  inspect(x + dx * step, y + dy * step);
});
const scheme = matchMedia('(prefers-color-scheme: dark)');
function appearance() {
  const mode = new URLSearchParams(location.search).get('mode');
  document.documentElement.dataset.mode = ['light','dark'].includes(mode) ? mode : scheme.matches ? 'dark' : 'light';
}
scheme.addEventListener('change', appearance);
appearance();
inspect(x, y);

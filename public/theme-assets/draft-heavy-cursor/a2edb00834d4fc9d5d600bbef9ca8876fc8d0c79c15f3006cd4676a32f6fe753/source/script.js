const horizontal = document.querySelector('#horizontal');
const vertical = document.querySelector('#vertical');
const red = document.querySelector('#red');
const sheet = document.querySelector('#sheet');
const inspect = document.querySelector('#inspect');
const loupe = document.querySelector('#loupe');
const magnified = document.querySelector('#magnified');
const result = document.querySelector('#result');

function offset(value, negative, positive) {
  return value === 0 ? 'Centred' : `${Math.abs(value)} ${value < 0 ? negative : positive}`;
}

function update() {
  const x = horizontal.valueAsNumber;
  const y = vertical.valueAsNumber;
  red.setAttribute('x', x);
  red.setAttribute('y', y);
  const across = offset(x, 'left', 'right');
  const down = offset(y, 'up', 'down');
  horizontal.setAttribute('aria-valuetext', across);
  vertical.setAttribute('aria-valuetext', down);
  document.querySelector('#x-value').textContent = across;
  document.querySelector('#y-value').textContent = down;
  const feedback = x || y ? 'The crosses are apart.' : 'In register. The crosses match.';
  if (result.textContent !== feedback) result.textContent = feedback;
}

function positionLens(x, y) {
  loupe.setAttribute('transform', `translate(${x} ${y})`);
  magnified.setAttribute('transform', `scale(2.4) translate(${-x} ${-y})`);
}

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let x = 532;
let y = 151;
let targetX = x;
let targetY = y;
let frame;

function follow() {
  const weight = reduced.matches ? 1 : .18;
  x += (targetX - x) * weight;
  y += (targetY - y) * weight;
  positionLens(x, y);
  frame = Math.hypot(targetX - x, targetY - y) > .2 ? requestAnimationFrame(follow) : undefined;
}

function aim(atX, atY) {
  targetX = Math.max(0, Math.min(sheet.viewBox.baseVal.width, atX));
  targetY = Math.max(0, Math.min(sheet.viewBox.baseVal.height, atY));
  if (!frame) follow();
}

function moveLens(event) {
  if (!inspect.checked) return;
  const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(sheet.getScreenCTM().inverse());
  aim(point.x, point.y);
}

sheet.addEventListener('pointermove', moveLens);
sheet.addEventListener('pointerdown', moveLens);
inspect.addEventListener('keydown', event => {
  if (!inspect.checked) return;
  const move = { ArrowLeft: [-32, 0], ArrowRight: [32, 0], ArrowUp: [0, -32], ArrowDown: [0, 32] }[event.key];
  if (!move) return;
  event.preventDefault();
  aim(targetX + move[0], targetY + move[1]);
});
inspect.addEventListener('change', () => {
  cancelAnimationFrame(frame);
  frame = undefined;
  x = targetX = 532;
  y = targetY = 151;
  positionLens(x, y);
  loupe.setAttribute('visibility', inspect.checked ? 'visible' : 'hidden');
  document.querySelector('#help').hidden = !inspect.checked;
});
horizontal.addEventListener('input', update);
vertical.addEventListener('input', update);
document.querySelector('#align').addEventListener('click', () => {
  horizontal.value = vertical.value = '0';
  update();
});
document.querySelector('#reset').addEventListener('click', () => {
  horizontal.value = horizontal.defaultValue;
  vertical.value = vertical.defaultValue;
  update();
});
const dark = matchMedia('(prefers-color-scheme: dark)');
function setAppearance() {
  document.documentElement.dataset.mode = dark.matches ? 'dark' : 'light';
}
dark.addEventListener('change', setAppearance);
setAppearance();
update();
document.querySelector('#adjust').hidden = false;

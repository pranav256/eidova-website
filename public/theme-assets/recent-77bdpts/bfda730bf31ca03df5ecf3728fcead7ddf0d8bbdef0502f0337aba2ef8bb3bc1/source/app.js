const controls = [...document.querySelectorAll('input')];
const ink = document.querySelector('svg g');
const trace = document.querySelector('#trace');
function draw() {
  const [count, width, start] = controls.map(input => Number(input.value));
  controls.forEach(input => input.previousElementSibling.querySelector('b').textContent = input.value + (input.id === 'angle' ? '°' : ''));
  ink.replaceChildren();
  for (let i = count - 1; i >= 0; i--) {
    const ellipse = document.createElementNS(ink.namespaceURI, 'ellipse');
    ellipse.setAttribute('rx', width / 2);
    ellipse.setAttribute('ry', 193);
    ellipse.setAttribute('transform', 'rotate(' + (start + 180 * i / count) + ')');
    ink.append(ellipse);
  }
  document.querySelector('figcaption').textContent = count + ' ellipses, ' + Number((180 / count).toFixed(2)) + '° apart.';
}
function mark(active) {
  ink.classList.toggle('marked', active);
  trace.setAttribute('aria-pressed', active);
}
trace.addEventListener('click', () => mark(!ink.classList.contains('marked')));
document.querySelector('#reset').addEventListener('click', () => {
  controls.forEach(input => input.value = input.defaultValue);
  mark(false);
  draw();
});
controls.forEach(input => input.addEventListener('input', draw));
draw();

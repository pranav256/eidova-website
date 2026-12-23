const [colour, shape, pattern] = document.querySelectorAll('select');
const ears = document.querySelector('#ears path');
const marks = document.querySelector('#marks path');
const shapes = [ears.getAttribute('d'), 'M114 171A77 77 0 1 1 217 103M506 171A77 77 0 1 0 403 103', 'M130 180L30 128L75 108L30 51L236 106M490 180L590 128L545 108L590 51L384 106'];
const patterns = [marks.getAttribute('d'), 'M97 180a11 11 0 1 0 1 0M110 208a6 6 0 1 0 1 0M127 283a11 11 0 1 0 1 0M523 180a11 11 0 1 0 1 0M510 208a6 6 0 1 0 1 0M493 283a11 11 0 1 0 1 0', ''];
function draw() {
  document.querySelector('#face').setAttribute('fill', `var(--${colour.value.toLowerCase()})`);
  ears.setAttribute('d', shapes[shape.selectedIndex]);
  marks.setAttribute('d', patterns[pattern.selectedIndex]);
  const label = `${colour.value} paper · ${shape.value} · ${pattern.value}`;
  document.querySelector('#description').textContent = label;
  document.querySelector('#caption').textContent = label;
}
document.querySelector('form').addEventListener('change', draw);
document.querySelector('form').addEventListener('reset', () => requestAnimationFrame(draw));
document.querySelector('.primary').addEventListener('click', () => window.print());
draw();

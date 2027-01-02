const landmarks = [
  [45, 'Northeast', 'Find the triangle halfway between north and east. The path climbs across six contour lines.'],
  [105, '15° south of east', 'Look for the round inlet just below east. From the center you cross the open ground between the ridges.'],
  [210, '30° west of south', 'The square crossing sits between south and southwest. The contour lines bend around its position.'],
  [285, '15° north of west', 'Follow the blue pointer to the diamond. The trees sit a little north of due west.']
];
const tags = document.querySelector('.tags');
const buttons = [...tags.querySelectorAll('button')];
const dial = document.querySelector('#dial');
const result = document.querySelector('#result');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const degrees = angle => `${String(angle).padStart(3,'0')}°`;
let angle = landmarks[0][0];

function updateDial() {
  document.querySelector('output').textContent = degrees(dial.value);
  result.textContent = '';
}
buttons.forEach((button, index) => {
  button.addEventListener('click', () => {
    const [bearing, direction, route] = landmarks[index];
    angle = bearing;
    for (const other of buttons) other.setAttribute('aria-pressed', String(button === other));
    document.querySelector('#pointer').setAttribute('transform', `rotate(${angle} 240 240)`);
    document.querySelector('#bearing').textContent = degrees(angle);
    document.querySelector('#place').textContent = `${button.textContent} · ${direction}`;
    document.querySelector('#route').textContent = route;
    document.querySelector('#from').textContent = `the ${button.textContent.toLowerCase()}`;
    dial.value = '0';
    updateDial();
  });
});

function repel(event) {
  for (const button of buttons) {
    const box = button.getBoundingClientRect();
    const dx = box.x + box.width / 2 - event.clientX;
    const dy = box.y + box.height / 2 - event.clientY;
    const distance = Math.hypot(dx, dy);
    const strength = Math.max(0, 1 - distance / 120);
    button.classList.toggle('near', strength > .35);
    if (!motion.matches) button.firstElementChild.style.transform = `translate(${dx * strength / 5}px, ${dy * strength / 6}px)`;
  }
}
function reset() {
  for (const button of buttons) {
    button.firstElementChild.style.transform = '';
    button.classList.remove('near');
  }
}
tags.addEventListener('pointerdown', repel);
tags.addEventListener('pointermove', repel);
tags.addEventListener('pointerleave', reset);
tags.addEventListener('pointercancel', reset);
motion.addEventListener('change', reset);
dial.addEventListener('input', updateDial);
document.querySelector('#check').addEventListener('click', () => {
  result.textContent = Number(dial.value) === (angle + 180) % 360
    ? `Correct. ${degrees(dial.value)} takes you back to the center.`
    : `Try again. Make a half turn from ${degrees(angle)}.`;
});

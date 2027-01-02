const field = document.querySelector('#field');
const gap = document.querySelector('#gap');
const reading = document.querySelector('#reading');
const saved = new Map();
let eye = 'Right';
function move() {
  field.style.setProperty('--gap', gap.value + '%');
  reading.value = Math.round(field.clientWidth * gap.value / 100) + ' px';
  gap.setAttribute('aria-valuetext', reading.value + ' between marks');
}
gap.addEventListener('input', move);
window.addEventListener('resize', move);
document.querySelector('#swap').addEventListener('click', () => {
  const covered = eye;
  eye = eye === 'Right' ? 'Left' : 'Right';
  field.classList.toggle('reverse', eye === 'Left');
  field.setAttribute('aria-label', 'Cross at ' + covered.toLowerCase() + ' and movable dot at ' + eye.toLowerCase());
  document.querySelector('#cue').textContent = 'Cover your ' + covered.toLowerCase() + ' eye. Look at the cross and move the dot.';
});
document.querySelector('#mark').addEventListener('click', () => {
  saved.set(eye, reading.value);
  document.querySelector('#record').textContent = [...saved].map(([side, value]) => side + ' eye ' + value).join(' · ');
});
move();

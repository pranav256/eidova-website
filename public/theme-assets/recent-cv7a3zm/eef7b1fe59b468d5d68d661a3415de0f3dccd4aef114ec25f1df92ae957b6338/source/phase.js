const cycle = document.querySelector('#cycle');
const stops = document.querySelectorAll('.stops button');
const phases = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];
const notes = [
  'The sunlit half faces away from Earth.',
  'Look west after sunset for the bright right edge.',
  'The right half is bright. Look high in the evening sky.',
  'The dark sliver on the left shrinks each night.',
  'The whole near side is bright. The Moon rises around sunset.',
  'The shadow returns along the right edge after full moon.',
  'The left half is bright. Look for it in the morning sky.',
  'The narrow left crescent is easiest to spot before sunrise.'
];

function draw() {
  const step = cycle.valueAsNumber;
  const angle = step * Math.PI / 16;
  const phase = step % 8 === 0 ? (step / 4) % 8 : 2 * Math.floor(step / 8) + 1;
  const days = (step * 29.53 / 32).toFixed(1);
  const lit = `${Math.round(50 * (1 - Math.cos(angle)))}%`;
  // The visible terminator is a half-ellipse whose width follows the phase angle.
  const radius = Math.abs(190 * Math.cos(angle)).toFixed(3);
  const edge = document.querySelector('#sunlit');
  edge.setAttribute('d', phase === 0 ? '' : `M260 70A190 190 0 0 1 260 450A${radius} 190 0 0 ${Math.cos(angle) < 0 ? 1 : 0} 260 70Z`);
  edge.setAttribute('transform', step > 16 ? 'translate(520 0) scale(-1 1)' : '');
  document.querySelector('#pointer').setAttribute('transform', `rotate(${step * 11.25} 260 260)`);
  document.querySelector('#phase').textContent = phases[phase];
  document.querySelector('#age').textContent = `${days} days since new moon`;
  document.querySelector('#percent').textContent = lit;
  document.querySelector('#trend').textContent = phase === 0 ? 'Cycle boundary' : phase === 4 ? 'Peak brightness' : step < 16 ? 'Growing brighter' : 'Growing dimmer';
  const label = `${phases[phase]}, ${lit} illuminated`;
  cycle.setAttribute('aria-valuetext', `${days} days, ${label}`);
  document.querySelector('#moon-title').textContent = label;
  document.querySelector('#description').textContent = notes[phase];
  for (const stop of stops) stop.setAttribute('aria-pressed', String(Number(stop.value) === step % 32));
}

cycle.addEventListener('input', draw);
for (const stop of stops) stop.addEventListener('click', () => {
  cycle.value = stop.value;
  draw();
});
draw();

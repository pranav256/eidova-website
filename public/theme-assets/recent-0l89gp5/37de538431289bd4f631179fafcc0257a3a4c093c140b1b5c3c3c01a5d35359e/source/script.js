const cues = {
  fan: { color: 'var(--lime)', ends: [110,285,455,645,815,990], note: 'Fan · Six lime beams spread out across the floor.' },
  cross: { color: 'var(--ice)', ends: [860,720,595,505,380,240], note: 'Cross · Blue beams cross above the booth.' },
  shaft: { color: 'var(--amber)', ends: [473,502,532,568,598,627], note: 'Column · Amber beams meet at the centre.' }
};
const form = document.querySelector('#console');
const power = document.querySelector('#power');
const stage = document.querySelector('.stage');
const width = document.querySelector('#width');
const beams = document.querySelectorAll('#beams path');
const pools = [...beams].map(() => {
  const pool = document.createElementNS('http://www.w3.org/2000/svg','ellipse');
  pool.setAttribute('cy', '403');
  document.querySelector('#pools').append(pool);
  return pool;
});

function paint() {
  const cue = cues[form.elements.cue.value];
  const off = power.getAttribute('aria-pressed') === 'true';
  const radius = width.valueAsNumber * 1.25;
  stage.style.color = cue.color;
  stage.classList.toggle('off', off);
  form.querySelector('output').textContent = `${width.value}%`;
  beams.forEach((beam, i) => {
    const x = [205,340,475,625,760,895][i];
    const end = cue.ends[i];
    beam.setAttribute('d', `M${x-8} 77h16L${end+radius} 403H${end-radius}Z`);
    pools[i].setAttribute('cx', end);
    pools[i].setAttribute('rx', radius * 1.3);
    pools[i].setAttribute('ry', radius * .3);
  });
  const message = off ? 'Blackout · Press Blackout again to restore the lights.' : cue.note;
  document.querySelector('#readout').textContent = message;
  document.querySelector('#description').textContent = `${message} Beam width ${width.value}%.`;
}
form.addEventListener('input', paint);
power.addEventListener('click', () => {
  power.setAttribute('aria-pressed', String(power.getAttribute('aria-pressed') !== 'true'));
  paint();
});
form.addEventListener('reset', () => {
  power.setAttribute('aria-pressed', 'false');
  requestAnimationFrame(paint);
});
paint();
form.hidden = false;

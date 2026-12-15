const preference = matchMedia('(prefers-color-scheme: dark)');
function matchAppearance() {
  document.documentElement.dataset.mode = preference.matches ? 'dark' : 'light';
}
matchAppearance();
preference.addEventListener('change', matchAppearance);

const get = id => document.getElementById(id);
const readings = [
  { minutes: 540, name: 'A', direction: 'southeast' },
  { minutes: 720, name: 'B', direction: 'south' },
  { minutes: 900, name: 'C', direction: 'southwest' },
];
const matched = new Set();
let current = 0;
function bearing(minutes) {
  const hourAngle = (minutes / 60 - 12) * 15 * Math.PI / 180;
  return 180 + Math.atan2(Math.sin(hourAngle), Math.cos(hourAngle) * Math.sin(Math.PI / 4)) * 180 / Math.PI;
}
function clock(minutes) {
  return String(Math.floor(minutes / 60)).padStart(2, '0') + ':' + String(minutes % 60).padStart(2, '0');
}
function draw() {
  const time = get('solar-time').valueAsNumber;
  get('time-label').value = clock(time);
  get('solar-time').setAttribute('aria-valuetext', clock(time) + ' apparent solar time');
  get('time-hand').setAttribute('transform', 'rotate(' + bearing(time) + ' 300 250)');
  get('dial-description').textContent = 'Measured Sun bearing ' + bearing(readings[current].minutes).toFixed(1) + ' degrees. Selected time ' + clock(time) + ' has bearing ' + bearing(time).toFixed(1) + ' degrees. North is up.';
}
function selectReading(index) {
  current = index;
  const reading = readings[index];
  get('bearing').textContent = bearing(reading.minutes).toFixed(1) + '°';
  get('bearing-note').textContent = 'Observation ' + reading.name + ' · ' + reading.direction;
  get('measured-ray').setAttribute('transform', 'rotate(' + bearing(reading.minutes) + ' 300 250)');
  get('feedback').textContent = matched.has(index) ? 'This reading is already in your log. You can compare it again.' : 'Aim for the clay ray, then record your reading.';
  draw();
}
for (let hour = 8; hour <= 16; hour++) {
  const angle = bearing(hour * 60) * Math.PI / 180;
  const label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
  label.setAttribute('x', 300 + Math.sin(angle) * 150);
  label.setAttribute('y', 256 - Math.cos(angle) * 150);
  label.setAttribute('class', 'hour');
  label.textContent = String(hour).padStart(2, '0');
  get('hour-marks').append(label);
}
document.querySelectorAll('[name="observation"]').forEach(input => input.addEventListener('change', () => selectReading(Number(input.value))));
get('solar-time').addEventListener('input', draw);
get('match-form').addEventListener('submit', event => {
  event.preventDefault();
  const reading = readings[current];
  const chosen = get('solar-time').valueAsNumber;
  if (chosen !== reading.minutes) {
    get('feedback').textContent = 'Not aligned yet. Move the dial ' + (chosen < reading.minutes ? 'later' : 'earlier') + ' until the alloy hand meets the clay ray.';
    return;
  }
  matched.add(current);
  get('log-' + current).textContent = clock(chosen);
  get('feedback').textContent = 'Observation ' + reading.name + ' recorded at ' + clock(chosen) + ' apparent solar time. ' + matched.size + ' of 3 matched.';
  if (matched.size === 3) get('conclusion').textContent = '09:00 → 12:00 → 15:00: equal three-hour steps, unequal compass steps between individual hour marks. Solar noon is the southward reading in this model.';
});
get('reset').addEventListener('click', () => {
  matched.clear();
  readings.forEach((reading, index) => { get('log-' + index).textContent = 'Not matched'; });
  get('conclusion').textContent = 'Match all three readings to compare their spacing.';
  document.querySelector('[name="observation"][value="0"]').checked = true;
  get('solar-time').value = '720';
  selectReading(0);
  get('feedback').textContent = 'Notebook reset. Start again with observation A.';
});
selectReading(0);

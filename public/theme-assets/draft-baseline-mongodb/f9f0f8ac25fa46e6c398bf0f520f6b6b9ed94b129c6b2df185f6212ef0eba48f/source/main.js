const form = document.querySelector('form');
const {space, rate, depth, channels} = form.elements;
const duration = document.querySelector('output');
const error = document.querySelector('#error');
const usage = document.querySelector('#usage');

function calculate() {
  const bytesPerSecond = rate.value * (depth.value / 8) * channels.value;
  usage.textContent = `${(bytesPerSecond * 3600 / 1e9).toFixed(3)} GB per hour`;
  error.hidden = space.validity.valid;
  space.setAttribute('aria-invalid', String(!space.validity.valid));
  if (!space.validity.valid) {
    duration.value = 'Check free space';
    return;
  }
  const minutes = Math.floor(space.valueAsNumber * 1e9 / (60 * bytesPerSecond));
  duration.value = minutes ? `${Math.floor(minutes / 60)} h ${minutes % 60} min` : 'Under 1 min';
}

form.addEventListener('input', calculate);
form.addEventListener('submit', event => event.preventDefault());
form.addEventListener('reset', () => requestAnimationFrame(calculate));
window.addEventListener('pageshow', calculate);
calculate();

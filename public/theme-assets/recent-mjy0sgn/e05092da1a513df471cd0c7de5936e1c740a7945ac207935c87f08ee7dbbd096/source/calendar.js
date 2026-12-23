const input = document.querySelector('#date');
const result = document.querySelector('#result');
const previous = document.querySelector('#previous');
const next = document.querySelector('#next');

function renderDate() {
  const valid = input.validity.valid;
  previous.disabled = !valid || input.value === input.min;
  next.disabled = !valid || input.value === input.max;
  const date = valid ? input.valueAsDate : null;
  const digits = date ? input.value.slice(-2) : '––';
  // Date inputs represent a calendar day at midnight UTC, independent of the reader's time zone.
  const format = options => date.toLocaleDateString('en-GB', { ...options, timeZone: 'UTC' });
  document.querySelector('#weekday').textContent = date ? format({weekday:'long'}) : '—';
  document.querySelector('#tens').textContent = digits[0];
  document.querySelector('#units').textContent = digits[1];
  document.querySelector('#month').textContent = date ? format({month:'long'}) : '—';
  document.querySelector('#year').textContent = date ? date.getUTCFullYear() : '—';
  result.textContent = date ? format({weekday:'long',day:'numeric',month:'long',year:'numeric'}) : 'Choose a date from 1900 to 2099.';
}

previous.addEventListener('click', () => { input.stepDown(); renderDate(); });
next.addEventListener('click', () => { input.stepUp(); renderDate(); });
document.querySelector('#today').addEventListener('click', () => {
  const now = new Date();
  input.valueAsDate = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  renderDate();
});
input.addEventListener('input', renderDate);
document.querySelector('.controls').hidden = previous.hidden = next.hidden = false;
renderDate();

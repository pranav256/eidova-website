const form = document.querySelector('form');
const fields = [...form.querySelectorAll('input')];
const water = document.querySelector('#water');
const spill = document.querySelector('#spill');
function calculate() {
  const invalid = fields.find(input => !input.validity.valid);
  const [area, rain, capacity] = fields.map(input => input.valueAsNumber);
  const collected = Math.round(area * rain * 8) / 10;
  const stored = Math.min(collected, capacity);
  const height = invalid ? 0 : 185 * stored / capacity;
  water.setAttribute('y', 313 - height);
  water.setAttribute('height', height);
  spill.style.visibility = !invalid && collected > capacity ? 'visible' : 'hidden';
  const reading = invalid ? `${invalid.labels[0].textContent} needs a whole number from ${invalid.min} to ${invalid.max}.` : `${Math.floor(100 * stored / capacity)}% full after the storm.`;
  document.querySelector('#reading').textContent = reading;
  document.querySelector('#level').textContent = reading;
  const amounts = [collected, stored, collected - stored];
  document.querySelectorAll('dd').forEach((field, i) => {
    field.textContent = invalid ? '—' : `${amounts[i].toLocaleString('en-GB', {maximumFractionDigits:1})} L`;
  });
}
form.addEventListener('input', calculate);
form.addEventListener('submit', event => event.preventDefault());
form.querySelector('button').addEventListener('click', event => {
  event.preventDefault();
  form.reset();
  calculate();
});
document.querySelector('#paper').addEventListener('click', event => {
  const paper = document.documentElement.dataset.mode === 'dark';
  event.currentTarget.setAttribute('aria-pressed', String(paper));
  document.documentElement.dataset.mode = paper ? 'light' : 'dark';
});
calculate();

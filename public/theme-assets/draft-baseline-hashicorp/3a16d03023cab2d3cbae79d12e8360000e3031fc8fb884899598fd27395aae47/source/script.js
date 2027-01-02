const form = document.querySelector('#plan');
const stale = document.querySelector('#stale');
const read = id => Number(document.getElementById(id).value);
const write = (id, text) => { document.getElementById(id).textContent = text; };
const format = value => value.toLocaleString('en-GB', { maximumFractionDigits: 5 });
const size = tb => tb < 1 ? `${format(tb * 1000)} GB` : `${format(tb)} TB`;

function calculate() {
  const days = read('days');
  const copies = read('count');
  // Count megabits in quarter-hour blocks so exact capacity boundaries stay integral.
  const daily = read('rate') * (read('hours') * 4) * 900;
  const capacity = Math.round(read('space') * 8_000_000);
  const needed = daily * days * copies;
  const spare = capacity - needed;
  const percent = needed / capacity * 100;
  const maxDays = Math.floor(capacity / (daily * copies));
  write('total', size(needed / 8_000_000));
  write('fit', `${size(Math.abs(spare) / 8_000_000)} ${spare < 0 ? 'over capacity' : 'free'} after ${days} ${days === 1 ? 'day' : 'days'}`);
  write('daily', size(daily / 8_000_000));
  write('max', `${format(maxDays)} ${maxDays === 1 ? 'day' : 'days'}`);
  write('share', `${format(percent)}%`);
  document.querySelector('.rack div').style.width = `${Math.min(percent, 100)}%`;
  document.querySelectorAll('tbody tr').forEach((row, index) => {
    const amount = daily * days * (index + 1);
    row.cells[1].textContent = size(amount / 8_000_000);
    row.cells[2].textContent = amount <= capacity ? 'Yes' : 'No';
    row.classList.toggle('current', index + 1 === copies);
  });
  stale.hidden = true;
}

form.addEventListener('input', () => { stale.hidden = false; });
form.addEventListener('submit', event => { event.preventDefault(); calculate(); });
form.addEventListener('reset', () => setTimeout(calculate, 0));
window.addEventListener('pageshow', () => {
  if (form.checkValidity()) calculate();
  else stale.hidden = false;
});

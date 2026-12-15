const distances = {1965: 1200, 1985: 1080, 2005: 850, 2025: 620};
const from = document.querySelector('#from');
const to = document.querySelector('#to');
for (const [year, metres] of Object.entries(distances)) {
  const row = document.querySelector('tbody').insertRow();
  const label = document.createElement('th');
  label.scope = 'row';
  label.textContent = year;
  row.append(label);
  row.insertCell().textContent = `${metres} m`;
}
function compare() {
  for (const option of to.options) option.disabled = Number(option.value) <= Number(from.value);
  if (Number(to.value) <= Number(from.value)) to.selectedIndex = from.selectedIndex;
  const first = distances[from.value];
  const last = distances[to.value];
  const years = Number(to.value) - Number(from.value);
  const change = `${first - last} m in ${years} years`;
  document.querySelector('#earlier').setAttribute('transform', `translate(${124 + first / 2} 0)`);
  document.querySelector('#ice').setAttribute('transform', `scale(${(124 + last / 2) / 724} 1)`);
  document.querySelector('output').value = change;
  document.querySelector('#plate').textContent = `From ${from.value} to ${to.value} the ice retreated ${change}.`;
}
from.addEventListener('change', compare);
to.addEventListener('change', compare);
compare();

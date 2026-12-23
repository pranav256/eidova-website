const scheme = matchMedia('(prefers-color-scheme: dark)');
function appearance() {
  document.documentElement.dataset.mode = scheme.matches ? 'dark' : 'light';
}
appearance();
scheme.addEventListener('change', appearance);

const get = id => document.getElementById(id);
const amount = get('amount');
const unit = get('unit');
const result = get('result');
const message = get('message');
const empty = message.textContent;
const readings = document.querySelector('ul');
const format = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 9 });
const samples = {
  mill: [1.5, 3, 'a hilltop windmill'],
  orchard: [250, 0, 'three fruit trees'],
  bridge: [8, 1, 'a stone bridge'],
};
function convert() {
  const valid = amount.validity.valid;
  amount.setAttribute('aria-invalid', String(!valid));
  get('error').textContent = valid ? '' : amount.validity.stepMismatch ? 'Use at most three decimal places.' : 'Enter a distance from 0 to 100,000.';
  result.value = valid ? `${format.format(amount.valueAsNumber * Number(unit.value))} m` : '—';
  return valid;
}
const sample = get('sample');
let custom = [amount.value, unit.selectedIndex];
function edit() {
  sample.value = '';
  custom = [amount.value, unit.selectedIndex];
  convert();
}
amount.addEventListener('input', edit);
unit.addEventListener('change', edit);
sample.addEventListener('change', () => {
  const [value, index, illustration = 'a hilltop windmill'] = samples[sample.value] || custom;
  amount.value = value;
  unit.selectedIndex = index;
  document.querySelector('figure').dataset.place = sample.value || 'mill';
  get('stamp-title').textContent = `Violet postage stamp with ${illustration}`;
  convert();
});
document.querySelector('form').addEventListener('submit', event => {
  event.preventDefault();
  if (!convert()) {
    amount.focus();
    return;
  }
  const value = amount.valueAsNumber;
  const label = unit.selectedOptions[0].textContent.toLowerCase();
  const distance = `${format.format(value)} ${value === 1 ? label.slice(0, -1) : label}`;
  if ([...readings.children].some(item => item.dataset.distance === distance)) {
    message.textContent = `${distance} is already in the list.`;
    return;
  }
  const row = document.createElement('li');
  row.dataset.distance = distance;
  const remove = document.createElement('button');
  remove.type = 'button';
  remove.textContent = 'Remove';
  remove.setAttribute('aria-label', `Remove ${distance}`);
  remove.addEventListener('click', () => {
    const neighbour = row.nextElementSibling || row.previousElementSibling;
    row.remove();
    message.textContent = neighbour ? `Removed ${distance}.` : empty;
    (neighbour?.querySelector('button') || amount).focus();
  });
  row.append(`${distance} = ${result.value}`, remove);
  readings.append(row);
  message.textContent = `Added ${distance}.`;
});
convert();

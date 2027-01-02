const get = id => document.getElementById(id);
const form = get('brief');
const results = document.querySelector('.band');
const body = document.querySelector('tbody');
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const money = cents => usd.format(cents / 100);

function calculate() {
  const copies = get('copies').valueAsNumber;
  const paper = Number(get('paper').value);
  const inks = Number(get('inks').value);
  const price = Math.round(get('price').valueAsNumber * 100);
  const costs = n => [800 + n * (paper + 125), 2200 * inks + n * (paper + 18 * inks)];
  const [digital, riso] = costs(copies);
  const total = Math.min(digital, riso);
  const method = digital === riso ? 'Both presses' : digital < riso ? 'Digital' : 'Risograph';
  const sales = Math.ceil(total / price);
  get('method').textContent = method;
  get('total').textContent = money(total);
  get('unit').textContent = money(total / copies);
  get('cover').textContent = `${sales.toLocaleString('en-US')} ${sales === 1 ? 'sale' : 'sales'}`;
  get('remaining').textContent = sales > copies ? 'More than the entire run' : `${copies - sales} left after break-even`;
  get('balance').textContent = money(copies * price - total);
  get('basis').textContent = `${get('paper').selectedOptions[0].text} · ${inks} ${inks === 1 ? 'ink' : 'inks'} · ${money(price)} sale price`;
  get('status').textContent = `${copies} ${copies === 1 ? 'copy' : 'copies'} · ${method} at ${money(total)}. ${get('cover').textContent} to break even.`;

  body.replaceChildren();
  const quantities = new Set([25, 50, 100, 250, 500, copies]);
  for (const count of [...quantities].sort((a, b) => a - b)) {
    const row = body.insertRow();
    const heading = document.createElement('th');
    heading.scope = 'row';
    const button = document.createElement('button');
    button.textContent = count;
    button.setAttribute('aria-label', `Plan ${count} ${count === 1 ? 'copy' : 'copies'}`);
    button.setAttribute('aria-pressed', String(count === copies));
    button.addEventListener('click', () => {
      if (!form.reportValidity()) return;
      get('copies').value = count;
      calculate();
      results.tabIndex = -1;
      results.focus({ preventScroll: true });
      results.scrollIntoView({ block: 'start' });
    });
    heading.append(button);
    row.append(heading);
    const pair = costs(count);
    for (const value of pair) {
      const cell = row.insertCell();
      cell.textContent = money(value);
      if (value === Math.min(...pair)) cell.className = 'lower';
    }
  }
  results.hidden = false;
  get('compare').hidden = false;
}

form.addEventListener('input', () => {
  results.hidden = true;
  get('compare').hidden = true;
  get('status').textContent = 'Calculate again to see the new costs.';
});
form.addEventListener('submit', event => {
  event.preventDefault();
  calculate();
});
get('reset').addEventListener('click', () => {
  form.reset();
  calculate();
  get('copies').focus();
});
form.hidden = false;
get('reset').hidden = false;
calculate();

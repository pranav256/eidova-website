const mode = matchMedia('(prefers-color-scheme: dark)');
function followMode() {
  document.documentElement.dataset.mode = ['light', 'dark'].includes(new URLSearchParams(location.search).get('mode')) ? new URLSearchParams(location.search).get('mode') : (mode.matches ? 'dark' : 'light');
}
followMode();
mode.addEventListener('change', followMode);

const get = id => document.getElementById(id);
const total = 12;
const deposit = 3;
const quantity = get('quantity');
const entries = [];
let out = 0;
for (let i = 0; i < total; i++) {
  const crate = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  crate.setAttribute('href', '#box');
  crate.setAttribute('x', 8 + (i % 4) * 110);
  crate.setAttribute('y', 8 + Math.floor(i / 4) * 80);
  get('stock').append(crate);
}
function update() {
  const count = Number(quantity.value);
  get('lend').disabled = out + count > total;
  get('back').disabled = count > out;
  get('undo').disabled = !entries.length;
  get('empty').hidden = entries.length > 0;
  get('left').textContent = total - out;
  get('away').textContent = out;
  get('balance').value = '£' + out * deposit;
  get('yardTitle').textContent = (total - out) + ' crates at the stall and ' + out + ' on loan';
  Array.from(get('stock').children).forEach((crate, i) => {
    crate.style.opacity = i < total - out ? '1' : '.12';
  });
}
function record(direction) {
  const change = direction * Number(quantity.value);
  out += change;
  entries.push(change);
  const row = document.createElement('li');
  const message = (change > 0 ? 'Lent ' : 'Returned ') + Math.abs(change);
  row.textContent = message;
  const amount = document.createElement('b');
  amount.textContent = '£' + out * deposit + ' held';
  row.append(amount);
  get('log').prepend(row);
  get('feedback').textContent = message + ' · ' + out + ' on loan.';
  update();
}
get('lend').onclick = () => record(1);
get('back').onclick = () => record(-1);
get('undo').onclick = () => {
  out -= entries.pop();
  get('log').firstElementChild.remove();
  get('feedback').textContent = 'Last entry removed. ' + out + ' on loan.';
  update();
};
quantity.addEventListener('change', update);
update();

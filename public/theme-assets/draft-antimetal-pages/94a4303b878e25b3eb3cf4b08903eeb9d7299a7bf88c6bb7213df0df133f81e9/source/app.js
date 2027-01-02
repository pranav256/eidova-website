const records = document.querySelector('ol');
const undo = document.querySelector('#undo');
const clear = document.querySelector('#clear');
const status = document.querySelector('[role=status]');
const digits = document.querySelectorAll('.wheel button');
function update(message) {
  const count = records.childElementCount;
  const latest = records.firstElementChild;
  status.textContent = message || (latest ? 'Latest signal for ' + latest.firstElementChild.textContent + '. ' + count + ' of 4 slots used.' : 'The strip is clear.');
  undo.disabled = clear.disabled = !count;
  if (!count) digits[0].focus();
}
digits.forEach(key => key.addEventListener('click', () => {
  const pulses = Number(key.textContent) || 10;
  const line = document.createElement('li');
  const digit = document.createElement('b');
  digit.textContent = key.textContent;
  const signal = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  signal.setAttribute('viewBox', '0 0 208 32');
  signal.setAttribute('preserveAspectRatio', 'none');
  signal.setAttribute('aria-hidden', 'true');
  const trace = document.createElementNS(signal.namespaceURI, 'path');
  trace.setAttribute('d', 'M2 26h4' + 'v-20h10v20h10'.repeat(pulses) + 'H206');
  signal.append(trace);
  line.append(digit, signal, pulses + (pulses === 1 ? ' pulse' : ' pulses'));
  records.prepend(line);
  if (records.childElementCount > 4) records.lastElementChild.remove();
  update('Digit ' + digit.textContent + ' made ' + pulses + (pulses === 1 ? ' pulse.' : ' pulses.'));
}));
undo.addEventListener('click', () => {
  records.firstElementChild.remove();
  update();
});
clear.addEventListener('click', () => {
  records.replaceChildren();
  update();
});

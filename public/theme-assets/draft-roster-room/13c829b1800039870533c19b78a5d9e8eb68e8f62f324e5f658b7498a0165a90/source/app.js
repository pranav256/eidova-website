const keys = document.querySelectorAll('.keys button');
const log = document.querySelector('ol');
const row = document.querySelector('#row');
const hint = document.querySelector('#hint');
const restart = document.querySelector('#restart');
const calls = [0, 1, 2, 2, 1, 0];
const colours = ['one', 'two', 'three', 'four'];
let order;
function render() {
  row.replaceChildren();
  order.forEach((number, i) => {
    const bell = document.createElementNS(row.namespaceURI, 'use');
    bell.setAttribute('href', '#bell');
    bell.setAttribute('class', colours[number - 1]);
    bell.setAttribute('x', 75 + 150 * i);
    const label = document.createElementNS(row.namespaceURI, 'text');
    label.setAttribute('x', 75 + 150 * i);
    label.setAttribute('y', 146);
    label.textContent = number;
    row.append(bell, label);
  });
  const step = log.children.length;
  const place = calls[step];
  const finished = step === calls.length;
  const entry = document.createElement('li');
  entry.textContent = order.join(' ');
  log.append(entry);
  document.querySelector('#call').textContent = finished ? 'Back in rounds' : 'Swap ' + order[place] + ' and ' + order[place + 1];
  hint.textContent = finished ? 'All six calls complete.' : 'Call ' + (step + 1) + ' of 6. Choose a pair. Current order ' + order.join(', ') + '.';
  keys.forEach(key => key.disabled = finished);
  if (finished) restart.focus();
}
keys.forEach((key, i) => key.addEventListener('click', () => {
  if (i !== calls[log.children.length - 1]) {
    hint.textContent = 'That pair holds ' + order[i] + ' and ' + order[i + 1] + '. Try again.';
    return;
  }
  [order[i], order[i + 1]] = [order[i + 1], order[i]];
  render();
}));
function reset() {
  order = [1, 2, 3, 4];
  log.replaceChildren();
  render();
}
restart.addEventListener('click', () => {
  reset();
  keys[0].focus();
});
reset();

const pins = [...document.querySelectorAll('#deck button')];
const log = document.querySelector('ol');
const undo = document.querySelector('#undo');
const historyRows = [];
const standing = () => pins.filter(pin => pin.getAttribute('aria-pressed') === 'true').map(pin => Number(pin.textContent)).sort((a,b) => a-b);
const describe = leave => leave.length ? `${10 - leave.length} down · Left ${leave.join(', ')}` : 'Strike';
function render(leave) {
  for (const pin of pins) pin.setAttribute('aria-pressed', String(leave.includes(Number(pin.textContent))));
  document.querySelector('output').value = describe(leave);
  undo.disabled = !historyRows.length;
}
for (const pin of pins) pin.addEventListener('click', () => {
  pin.setAttribute('aria-pressed', String(pin.getAttribute('aria-pressed') !== 'true'));
  render(standing());
});
document.querySelector('#save').addEventListener('click', () => {
  const leave = standing();
  historyRows.push(leave);
  const row = document.createElement('li');
  row.textContent = describe(leave);
  log.prepend(row);
  document.querySelector('#status').textContent = `Ball ${historyRows.length} recorded. ${row.textContent}`;
  render([]);
});
undo.addEventListener('click', () => {
  if (!historyRows.length) return;
  log.firstElementChild.remove();
  render(historyRows.pop());
  document.querySelector('#status').textContent = 'Last ball restored to the deck.';
  pins[0].focus();
});
render([]);

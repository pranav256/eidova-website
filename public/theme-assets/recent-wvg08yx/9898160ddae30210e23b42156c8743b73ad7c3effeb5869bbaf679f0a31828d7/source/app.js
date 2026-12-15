const buttons = document.querySelectorAll('nav button');
const gap = document.querySelector('#gap');
const statusLine = document.querySelector('[role=status]');
const values = [0, 0, 0];
const suggestions = [-75, -60, -40];
const proofs = [...buttons].map(button => {
  const item = document.createElement('li');
  const letters = document.createElement('span');
  letters.textContent = button.textContent;
  item.append(letters, document.createElement('small'));
  document.querySelector('ol').append(item);
  return item;
});
let selected = 0;
function update() {
  const pair = buttons[selected].textContent;
  const value = gap.valueAsNumber;
  values[selected] = value;
  document.querySelector('svg').setAttribute('aria-label', `${pair}, adjustment ${value} thousandths of an em`);
  document.querySelector('text').textContent = pair[0];
  document.querySelector('#right').textContent = pair[1];
  document.querySelector('#right').setAttribute('x', 248 + value * .235);
  document.querySelector('output').value = `${value} / 1000 em`;
  statusLine.textContent = '';
  proofs.forEach((item, i) => {
    item.firstChild.style.letterSpacing = `${values[i] / 1000}em`;
    item.lastChild.textContent = `${values[i]} / 1000 em`;
    buttons[i].setAttribute('aria-pressed', String(i === selected));
  });
}
buttons.forEach((button, i) => button.addEventListener('click', () => { selected = i; gap.value = values[i]; update(); }));
gap.addEventListener('input', update);
document.querySelector('#reset').addEventListener('click', () => { gap.value = 0; update(); });
document.querySelector('#compare').addEventListener('click', () => {
  const delta = values[selected] - suggestions[selected];
  const result = delta ? `${Math.abs(delta)} units ${delta > 0 ? 'wider' : 'tighter'} than suggested.` : 'Your setting matches the suggestion.';
  statusLine.textContent = `Suggested gap ${suggestions[selected]}. ${result}`;
});
update();

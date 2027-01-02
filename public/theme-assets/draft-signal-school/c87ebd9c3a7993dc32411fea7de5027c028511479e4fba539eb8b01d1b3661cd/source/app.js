const alphabet = {
  a:'1', b:'12', c:'14', d:'145', e:'15', f:'124', g:'1245', h:'125', i:'24', j:'245',
  k:'13', l:'123', m:'134', n:'1345', o:'135', p:'1234', q:'12345', r:'1235', s:'234',
  t:'2345', u:'136', v:'1236', w:'2456', x:'1346', y:'13456', z:'1356'
};
const letter = document.querySelector('#letter');
const pins = [...document.querySelectorAll('fieldset input')];
const message = document.querySelector('#message');
const raised = document.querySelector('#raised');
const chart = document.querySelector('#reference ul');
function describe(dots) {
  return dots.split('').join(' ');
}
for (const [name, dots] of Object.entries(alphabet)) {
  letter.add(new Option(name, name));
  const row = document.createElement('li');
  const label = document.createElement('b');
  label.textContent = name;
  const diagram = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  diagram.setAttribute('viewBox','0 0 32 48');
  diagram.setAttribute('aria-hidden','true');
  pins.forEach((pin, i) => {
    const dot = document.createElementNS(diagram.namespaceURI, 'circle');
    dot.setAttribute('cx', i < 3 ? 8 : 24);
    dot.setAttribute('cy', 8 + i % 3 * 16);
    dot.setAttribute('r', dots.includes(pin.value) ? 6 : 2);
    dot.setAttribute('fill', 'currentColor');
    diagram.append(dot);
  });
  const numbers = document.createElement('span');
  numbers.textContent = describe(dots);
  row.append(label, diagram, numbers);
  chart.append(row);
}
function selected() {
  return pins.filter(pin => pin.checked).map(pin => pin.value).join('');
}
function refresh() {
  const dots = selected();
  raised.value = describe(dots) || 'None';
  message.textContent = dots ? '' : 'The cell is empty.';
}
function start() {
  pins.forEach(pin => pin.checked = false);
  document.querySelector('#target').textContent = letter.value;
  refresh();
}
pins.forEach(pin => pin.onchange = refresh);
letter.onchange = start;
document.querySelector('#hint').onclick = () => {
  message.textContent = 'For ' + letter.value + ', raise ' + describe(alphabet[letter.value]) + '.';
};
document.querySelector('#check').onclick = () => {
  const target = alphabet[letter.value];
  const dots = selected();
  if (dots === target) {
    message.textContent = 'Correct. You made ' + letter.value + '.';
    return;
  }
  const missing = [...target].filter(n => !dots.includes(n)).join('');
  const extra = [...dots].filter(n => !target.includes(n)).join('');
  message.textContent = [missing && 'Raise ' + describe(missing) + '.', extra && 'Lower ' + describe(extra) + '.'].filter(Boolean).join(' ');
};
document.querySelector('#advance').onclick = () => {
  letter.selectedIndex = (letter.selectedIndex + 1) % letter.length;
  start();
  pins[0].focus();
};
letter.value = 'r';
start();

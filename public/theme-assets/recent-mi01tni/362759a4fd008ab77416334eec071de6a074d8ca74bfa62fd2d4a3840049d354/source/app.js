const labels = [['4006381333931', 8], ['5901234123457', 10], ['5012345678900', 11]];
const left = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
const right = left.map(code => [...code].map(bit => bit === '1' ? '0' : '1').join(''));
const parity = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
const keys = document.querySelector('.keys');
const next = document.querySelector('#next');
const status = document.querySelector('[role=status]');
const value = document.querySelector('#value');
let current = 0;
function describe(code) {
  return [...code].map(bit => bit === '1' ? 'ink' : 'paper').join(', ');
}
function pattern(element, code) {
  element.replaceChildren();
  for (const bit of code) {
    const cell = document.createElement('span');
    if (bit === '1') cell.className = 'ink';
    element.append(cell);
  }
}
function show() {
  const [digits, position] = labels[current];
  const start = [...digits.slice(1, 7)].map((digit, i) => parity[digits[0]][i] === 'L' ? left[digit] : [...right[digit]].reverse().join('')).join('');
  const end = [...digits.slice(7)].map(digit => right[digit]).join('');
  const bits = '101' + start + '01010' + end + '101';
  const bars = document.querySelector('#label g');
  bars.replaceChildren();
  [...bits].forEach((bit, i) => {
    if (bit === '0') return;
    const rect = document.createElementNS(bars.namespaceURI, 'rect');
    rect.setAttribute('x', 12 + i);
    rect.setAttribute('width', 1);
    rect.setAttribute('y', 4);
    rect.setAttribute('height', i < 3 || i > 91 || (i >= 45 && i < 50) ? 32 : 29);
    bars.append(rect);
  });
  const offset = 50 + 7 * (position - 7);
  document.querySelector('#window').setAttribute('x', 12 + offset);
  document.querySelector('#counter').textContent = 'Label ' + (current + 1) + ' of ' + labels.length;
  document.querySelector('#sample').textContent = 'Barcode with digit ' + (position + 1) + ' marked for reading';
  value.textContent = digits.slice(0, position) + '?' + digits.slice(position + 1);
  const zoom = document.querySelector('#zoom');
  const code = bits.slice(offset, offset + 7);
  pattern(zoom, code);
  zoom.setAttribute('aria-label', 'Enlarged sample. ' + describe(code));
  for (const button of keys.children) {
    button.disabled = false;
    button.setAttribute('aria-pressed', 'false');
  }
  next.hidden = true;
  status.textContent = 'Which digit fits the blue window?';
}
right.forEach((code, digit) => {
  const key = document.createElement('button');
  const strip = document.createElement('span');
  strip.className = 'pattern';
  pattern(strip, code);
  key.append(strip, String(digit));
  if (digit === 0) key.dataset.primary = '';
  key.setAttribute('aria-label', 'Digit ' + digit + '. ' + describe(code));
  key.addEventListener('click', () => {
    const [digits, position] = labels[current];
    for (const button of keys.children) button.setAttribute('aria-pressed', button === key);
    if (digits[position] !== String(digit)) {
      status.textContent = 'Try again. Compare the width of the first bar and the gap after it.';
      return;
    }
    value.textContent = digits;
    for (const button of keys.children) button.disabled = true;
    const last = current === labels.length - 1;
    status.textContent = 'Correct. The digit is ' + digit + '.' + (last ? ' All three labels complete.' : '');
    next.textContent = last ? 'Start again' : 'Next label';
    next.hidden = false;
    next.focus();
  });
  keys.append(key);
});
next.addEventListener('click', () => {
  current = (current + 1) % labels.length;
  show();
  keys.firstElementChild.focus();
});
show();

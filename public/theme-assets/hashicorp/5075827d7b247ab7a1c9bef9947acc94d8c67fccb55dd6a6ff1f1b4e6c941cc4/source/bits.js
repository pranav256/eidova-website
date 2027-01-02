const glyphs = [
  [14,17,17,31,17,17,17], [30,17,17,30,17,17,30], [15,16,16,16,16,16,15],
  [30,17,17,17,17,17,30], [31,16,16,30,16,16,31], [31,16,16,30,16,16,16],
  [15,16,16,23,17,17,14], [17,17,17,31,17,17,17], [31,4,4,4,4,4,31],
  [7,2,2,2,2,18,12], [17,18,20,24,20,18,17], [16,16,16,16,16,16,31],
  [17,27,21,21,17,17,17], [17,25,25,21,19,19,17], [14,17,17,17,17,17,14],
  [30,17,17,30,16,16,16], [14,17,17,17,21,18,13], [30,17,17,30,20,18,17],
  [15,16,16,14,1,1,30], [31,4,4,4,4,4,4], [17,17,17,17,17,17,14],
  [17,17,17,17,17,10,4], [17,17,17,21,21,21,10], [17,17,10,4,10,17,17],
  [17,17,10,4,4,4,4], [31,1,2,4,8,16,31]
];
const word = 'CODE';
let accepted = '';
let value = 65;
const screen = document.querySelector('#screen');
const switches = document.querySelector('#switches');
const enter = document.querySelector('#enter');
const restart = document.querySelector('#restart');

function draw() {
  const done = accepted === word;
  const letter = value >= 65 && value <= 90 ? String.fromCharCode(value) : '?';
  const display = done ? word : accepted + letter;
  screen.replaceChildren();
  screen.setAttribute('aria-label', `Display reads ${display}`);
  for (let i = 0; i < 4; i++) {
    const glyph = display[i] === '?' ? [14,17,1,2,4,0,4] : glyphs[display.charCodeAt(i) - 65];
    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 5; x++) {
        const dot = document.createElementNS(screen.namespaceURI, 'circle');
        dot.setAttribute('cx', 10 + i * 55 + x * 10);
        dot.setAttribute('cy', 13 + y * 10);
        dot.setAttribute('r', 3.6);
        if (glyph && glyph[y] & (16 >> x)) dot.classList.add(i < accepted.length ? 'saved' : 'live');
        screen.append(dot);
      }
    }
  }
  for (const button of switches.children) {
    const on = Boolean(value & Number(button.value));
    button.setAttribute('aria-pressed', String(on));
    button.lastElementChild.textContent = on ? '1' : '0';
    button.setAttribute('aria-label', `Switch ${button.value} ${on ? '1' : '0'}`);
    button.disabled = done;
  }
  document.querySelector('#target').textContent = word[accepted.length] ?? '✓';
  document.querySelector('#goal').textContent = done ? 'All four entered' : `Aim for ${word.charCodeAt(accepted.length)}`;
  document.querySelector('#value').textContent = value;
  document.querySelector('#binary').textContent = value.toString(2).padStart(8, '0');
  enter.disabled = letter !== word[accepted.length];
  document.querySelector('#hint').textContent = done ? 'You spelled CODE.' : !enter.disabled ? `${letter} matches. Enter it now.` : letter === '?' ? 'Choose a total from 65 to 90.' : `${accepted.length} of 4 entered. The switches show ${letter}.`;
}

for (let weight = 128; weight >= 1; weight /= 2) {
  const button = document.createElement('button');
  button.type = 'button';
  button.value = weight;
  button.append(String(weight) + ' ', document.createElement('span'));
  button.addEventListener('click', () => { value ^= weight; draw(); });
  switches.append(button);
}
for (let code = 65; code <= 90; code++) {
  const pair = document.createElement('div');
  const term = document.createElement('dt');
  const number = document.createElement('dd');
  term.textContent = String.fromCharCode(code);
  number.textContent = code;
  pair.append(term, number);
  document.querySelector('dl').append(pair);
}
enter.addEventListener('click', () => {
  accepted += word[accepted.length];
  draw();
  (accepted === word ? restart : switches.firstElementChild).focus();
});
restart.addEventListener('click', () => {
  accepted = '';
  value = 65;
  draw();
  switches.firstElementChild.focus();
});
draw();

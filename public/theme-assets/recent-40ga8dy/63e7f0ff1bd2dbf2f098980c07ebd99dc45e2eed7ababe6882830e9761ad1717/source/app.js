const alphabet = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
const display = document.querySelector('#alphabet');
const draft = document.querySelector('#draft');
const undo = document.querySelector('#undo');
const clear = document.querySelector('#clear');
const example = document.querySelector('#example');
const pangram = 'A quick brown fox jumps over the lazy dog.';
let previous;
for (const letter of alphabet) {
  const mark = document.createElement('span');
  mark.textContent = letter;
  display.append(mark);
}
function check() {
  const used = new Set(draft.value.replace(/[^a-zA-Z]/g, '').toUpperCase());
  const missing = alphabet.filter(letter => !used.has(letter));
  for (const mark of display.children) mark.classList.toggle('missing', !used.has(mark.textContent));
  document.querySelector('#count').textContent = used.size + ' of 26 letters';
  document.querySelector('#missing').textContent = missing.length ? 'Still needed — ' + missing.join(' ') : 'Every letter is here. You wrote a pangram!';
  clear.disabled = !draft.value;
  example.disabled = draft.value === pangram;
  undo.disabled = previous === undefined;
}
function replace(text) {
  previous = draft.value;
  draft.value = text;
  check();
  draft.focus();
}
example.addEventListener('click', () => replace(pangram));
clear.addEventListener('click', () => replace(''));
undo.addEventListener('click', () => {
  draft.value = previous;
  previous = undefined;
  check();
  draft.focus();
});
draft.addEventListener('input', () => {
  previous = undefined;
  check();
});
check();

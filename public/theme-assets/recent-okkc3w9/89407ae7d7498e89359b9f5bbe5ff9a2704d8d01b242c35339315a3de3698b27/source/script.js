const scheme = matchMedia('(prefers-color-scheme: dark)');
function appearance() {
  const mode = new URLSearchParams(location.search).get('mode');
  document.documentElement.dataset.mode = ['dark','light'].includes(mode) ? mode : scheme.matches ? 'dark' : 'light';
}
scheme.addEventListener('change', appearance);
appearance();

const get = selector => document.querySelector(selector);
const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const marks = '.- -... -.-. -.. . ..-. --. .... .. .--- -.- .-.. -- -. --- .--. --.- .-. ... - ..- ...- .-- -..- -.-- --.. ----- .---- ..--- ...-- ....- ..... -.... --... ---.. ----.'.split(' ');
const input = get('#message');
let decoding = false;
let result = '';
marks.forEach((mark,i) => {
  const pair = document.createElement('div');
  pair.innerHTML = '<dt>'+letters[i]+'</dt><dd>'+mark+'</dd>';
  get('dl').append(pair);
});
function translate() {
  const text = input.value.trim();
  let error = '';
  if (decoding) {
    const words = text.split('/').map(word => word.trim().split(/\s+/));
    const bad = words.flat().find(mark => !marks.includes(mark));
    if (bad !== undefined) error = bad ? 'Check the signal “'+bad+'” against the key.' : 'Put a word on each side of the slash.';
    result = words.map(word => word.map(mark => letters[marks.indexOf(mark)]).join('')).join(' ');
  } else {
    if (/[^a-z0-9\s]/i.test(text)) error = 'Use only letters A to Z, digits and spaces.';
    else if (text.length>60) error = 'Keep the note within 60 characters.';
    result = text.toUpperCase().split(/\s+/).map(word => [...word].map(ch => marks[letters.indexOf(ch)]).join(' ')).join(' / ');
  }
  if (decoding && !error && result.length>60) error = 'Keep the decoded note within 60 characters.';
  get('output').textContent = text ? error || result : 'Start typing above.';
  get('#swap').disabled = !text || !!error;
  input.setAttribute('aria-invalid',String(!!text && !!error));
}
input.oninput = translate;
get('#swap').onclick = () => {
  decoding = !decoding;
  input.value = result;
  get('label').textContent = decoding ? 'Your Morse code' : 'Your message';
  get('#hint').textContent = decoding ? 'Spaces separate letters. A slash separates words.' : 'Use A to Z, numbers and spaces.';
  get('.tape h2').textContent = decoding ? 'Your message' : 'Morse code';
  translate();
  input.focus();
};
translate();

const get = id => document.getElementById(id);
const input = document.querySelector('textarea');
const key = get('open');
let previous;
function read() {
  const letters = input.value.split('\n').map(line => line.match(/[a-z]/i)?.[0] || '').join('').toUpperCase();
  const revealed = key.getAttribute('aria-pressed') === 'true';
  key.textContent = revealed ? 'Hide initials' : 'Reveal initials';
  document.querySelector('output').textContent = !letters ? 'Add a line' : revealed ? letters : letters.length+(letters.length === 1 ? ' letter' : ' letters');
  get('save').hidden = !input.value.trim();
  get('save').href = 'data:text/plain;charset=utf-8,'+encodeURIComponent(input.value);
}
key.onclick = () => { key.setAttribute('aria-pressed',key.getAttribute('aria-pressed') !== 'true'); read(); };
get('other').onclick = () => {
  if (previous === undefined) {
    previous = input.value;
    input.value = 'Here is the old brass bell.\nOnce it rang across the bay.\nMother tied it to the door.\nEveryone knew we were back.';
    get('other').textContent = 'Restore my letter';
  } else {
    input.value = previous;
    previous = undefined;
    get('other').textContent = 'Try another letter';
  }
  key.setAttribute('aria-pressed',false);
  read();
  input.focus();
};
input.oninput = read;
read();

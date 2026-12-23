const drills = [
  ['()[]{}[({})]', ['Open parenthesis', 'Close parenthesis', 'Open square bracket', 'Close square bracket', 'Open brace', 'Close brace']],
  ['+-*/%=*/-+=%', ['Plus', 'Minus', 'Asterisk', 'Slash', 'Percent', 'Equals']],
  [',.;:?!:;!?,.', ['Comma', 'Full stop', 'Semicolon', 'Colon', 'Question mark', 'Exclamation mark']]
];
const select = document.querySelector('#lesson');
const line = document.querySelector('#line');
const prompt = document.querySelector('#prompt');
const next = document.querySelector('#next');
const keys = document.querySelector('#keys');
const best = [];
let position, misses, sequence, names;

function display(wrong = false) {
  document.querySelector('#progress').textContent = `${position} / ${sequence.length}`;
  document.querySelector('#errors').textContent = misses ? `${misses} ${misses === 1 ? 'miss' : 'misses'}` : 'No misses';
  line.replaceChildren(...[...sequence].map((symbol, i) => {
    const span = document.createElement('span');
    span.textContent = symbol;
    span.className = i < position ? 'done' : i === position ? 'current' : '';
    return span;
  }));
  prompt.classList.toggle('wrong', wrong);
  next.hidden = position < sequence.length;
  if (next.hidden) {
    const name = names[sequence.indexOf(sequence[position])];
    prompt.textContent = `${wrong ? 'Try again. ' : ''}${position + 1} of 12 · ${name}`;
    return;
  }
  const id = select.selectedIndex;
  best[id] = Math.min(best[id] ?? Infinity, misses);
  prompt.textContent = `Drill complete. Best result today on this page: ${best[id]} ${best[id] === 1 ? 'miss' : 'misses'}.`;
  const records = document.querySelector('#records');
  records.replaceChildren();
  best.forEach((score, i) => {
    const item = document.createElement('li');
    item.textContent = `${select.options[i].text} · ${score} ${score === 1 ? 'miss' : 'misses'}`;
    records.append(item);
  });
  next.focus({preventScroll:true});
}
function type(symbol) {
  if (position === sequence.length) return;
  const correct = sequence[position] === symbol;
  if (correct) position++;
  else misses++;
  display(!correct);
}
function start() {
  position = misses = 0;
  [sequence, names] = drills[select.selectedIndex];
  keys.replaceChildren();
  names.forEach((name, i) => {
    const key = document.createElement('button');
    key.textContent = sequence[i];
    key.setAttribute('aria-label', name);
    key.addEventListener('click', () => type(sequence[i]));
    keys.append(key);
  });
  display();
}
select.addEventListener('change', start);
document.querySelector('#restart').addEventListener('click', start);
next.addEventListener('click', () => {
  select.selectedIndex = (select.selectedIndex + 1) % drills.length;
  start();
  keys.firstElementChild.focus();
});
document.addEventListener('keydown', event => {
  if (event.metaKey || ((event.ctrlKey || event.altKey) && !event.getModifierState('AltGraph')) || event.repeat || event.isComposing || event.key.length !== 1 || event.key === ' ') return;
  if (event.target === select && /[a-z]/i.test(event.key)) return;
  type(event.key);
});
const scheme = matchMedia('(prefers-color-scheme: dark)');
function appearance() {
  document.documentElement.dataset.mode = new URLSearchParams(location.search).get('mode') || (scheme.matches ? 'dark' : 'light');
}
scheme.addEventListener('change', appearance);
appearance();
start();

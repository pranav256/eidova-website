const preference = matchMedia('(prefers-color-scheme: dark)');
function applyMode() {
  const mode = new URLSearchParams(location.search).get('mode');
  document.documentElement.dataset.mode = ['dark', 'light'].includes(mode) ? mode : preference.matches ? 'dark' : 'light';
}
preference.addEventListener('change', applyMode);
applyMode();

const key = 'half-fold.cards.v1';
const find = selector => document.querySelector(selector);
let cards = [
  ['What is alliteration?', 'Repeating the first sound of nearby words, as in “soft summer sand”.'],
  ['What is a palindrome?', 'A word or phrase that reads the same backwards, like “level”.'],
  ['What is a homophone?', 'A word that sounds like another but has a different meaning, like “sea” and “see”.']
];
let persistent = true;
try {
  const saved = JSON.parse(localStorage.getItem(key));
  if (Array.isArray(saved) && saved.every(c => Array.isArray(c) && c.length === 2 && c.every(v => typeof v === 'string'))) cards = saved;
} catch { persistent = false; }
let queue = cards.slice();
function practice() {
  find('#tally').textContent = (cards.length-queue.length)+' of '+cards.length+' remembered';
  find('progress').max = cards.length || 1;
  find('progress').value = cards.length-queue.length;
  find('#question').textContent = queue[0]?.[0] ?? (cards.length ? 'Round complete.' : 'Add a card to start.');
  find('#answer').hidden = true;
  find('#rate').hidden = true;
  find('#reveal').hidden = !queue.length;
  find('#restart').hidden = Boolean(queue.length) || !cards.length;
}
function list() {
  find('#storage').textContent = persistent ? 'Cards saved in this browser.' : 'Storage unavailable. Cards last until you close or reload this page.';
  find('ul').replaceChildren();
  for (const card of cards) {
    const row = document.createElement('li');
    const remove = document.createElement('button');
    remove.textContent = 'Remove';
    remove.setAttribute('aria-label','Remove '+card[0]);
    remove.onclick = () => {
      cards = cards.filter(c => c !== card);
      queue = queue.filter(c => c !== card);
      save('Card removed.');
    };
    row.append(card[0],remove);
    find('ul').append(row);
  }
}
function save(message) {
  try { localStorage.setItem(key,JSON.stringify(cards)); persistent = true; }
  catch { persistent = false; }
  find('#notice').textContent = message;
  list();
  practice();
}
find('form').onsubmit = event => {
  event.preventDefault();
  const fields = event.currentTarget.elements;
  const card = [fields.prompt.value.trim(),fields.answer.value.trim()];
  if (card.includes('')) {find('#notice').textContent = 'Fill in both parts of your card.'; return;}
  cards.push(card);
  queue.push(card);
  event.currentTarget.reset();
  save('Added to this round.');
};
find('#reveal').onclick = () => {
  find('#answer').textContent = queue[0][1];
  find('#answer').hidden = find('#rate').hidden = false;
  find('#reveal').hidden = true;
  find('#again').focus({preventScroll:true});
};
function rate(repeat) {
  const card = queue.shift();
  if (repeat) queue.push(card);
  practice();
  find(queue.length ? '#reveal' : '#restart').focus({preventScroll:true});
}
find('#got').onclick = () => rate(false);
find('#again').onclick = () => rate(true);
find('#restart').onclick = () => { queue=cards.slice(); practice(); find('#reveal').focus(); };
list();
practice();

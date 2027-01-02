const byId = id => document.getElementById(id);
const dots = byId('dots');
const title = document.querySelector('h1');
const form = document.querySelector('form');
const guess = byId('guess');
const answer = byId('answer');
let round = 1;
let totalMiss = 0;
let count;
function cover() {
  dots.setAttribute('hidden','');
  byId('cover').hidden = true;
  title.hidden = false;
  form.hidden = false;
  guess.focus();
}
byId('show').onclick = () => {
  count = Math.floor(Math.random() * 20) + 5;
  const grid = Array.from({length: 36}, (_, i) => i);
  dots.replaceChildren();
  for (let i = 0; i < count; i++) {
    const slot = grid.splice(Math.floor(Math.random() * grid.length), 1)[0];
    const circle = document.createElementNS(dots.namespaceURI, 'circle');
    circle.setAttribute('cx', 30 + slot % 9 * 80 + Math.random() * 20);
    circle.setAttribute('cy', 30 + Math.floor(slot / 9) * 78 + Math.random() * 20);
    circle.setAttribute('r', 20);
    dots.append(circle);
  }
  byId('ready').hidden = true;
  title.hidden = true;
  dots.removeAttribute('hidden');
  const delay = Number(byId('speed').value);
  if (delay) setTimeout(cover, delay);
  else {
    byId('cover').hidden = false;
    byId('cover').focus();
  }
};
byId('cover').onclick = cover;
form.onsubmit = event => {
  event.preventDefault();
  if (!Number.isInteger(guess.valueAsNumber) || guess.valueAsNumber < 1 || guess.valueAsNumber > 30 || !Number.isInteger(count)) {
    answer.textContent = 'Enter a whole-number estimate from 1 to 30. Your round is kept.';
    guess.focus();
    return;
  }
  totalMiss += Math.abs(guess.valueAsNumber - count);
  form.hidden = true;
  title.hidden = true;
  dots.removeAttribute('hidden');
  answer.textContent = 'You guessed ' + guess.value + '. There were ' + count + ' dots.' + (round === 5 ? ' Average miss: ' + (totalMiss / 5).toFixed(1) + '.' : '');
  byId('next').textContent = round === 5 ? 'Play again' : 'Next round';
  byId('next').hidden = false;
  byId('next').focus();
};
byId('next').onclick = () => {
  round = round % 5 + 1;
  if (round === 1) totalMiss = 0;
  byId('round').textContent = 'Round ' + round + ' of 5';
  dots.setAttribute('hidden', '');
  byId('next').hidden = true;
  answer.textContent = '';
  guess.value = '';
  title.hidden = false;
  byId('ready').hidden = false;
  byId('show').focus();
};

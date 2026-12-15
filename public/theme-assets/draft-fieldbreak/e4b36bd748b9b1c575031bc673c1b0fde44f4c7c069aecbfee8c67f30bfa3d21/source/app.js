const get = id => document.getElementById(id);
const system = matchMedia('(prefers-color-scheme: dark)');
function appearance() {
  document.body.dataset.mode = system.matches ? 'dark' : 'light';
}
appearance();
system.addEventListener('change', appearance);

const sides = [...document.querySelectorAll('.sides button')];
const points = [...document.querySelectorAll('.points button')];
const slip = document.querySelector('tbody');
const ends = [];
const selected = group => group.findIndex(button => button.getAttribute('aria-pressed') === 'true');

function closeQuestion() {
  get('confirm').hidden = true;
}
for (const group of [sides, points]) {
  for (const key of group) key.addEventListener('click', () => {
    closeQuestion();
    group.forEach(button => button.setAttribute('aria-pressed', button === key));
    get('record').disabled = selected(sides) < 0 || selected(points) < 0;
    get('instruction').textContent = selected(sides) < 0 ? 'Choose a team.' : selected(points) < 0 ? 'Choose the points.' : `${sides[selected(sides)].textContent} will score ${selected(points) + 1}.`;
  });
}

function refresh(message) {
  closeQuestion();
  const scores = ends.at(-1) ?? [0, 0];
  const winner = scores.findIndex(score => score >= 13);
  get('pines').textContent = String(scores[0]).padStart(2, '0');
  get('oaks').textContent = String(scores[1]).padStart(2, '0');
  get('instruction').textContent = winner < 0 ? message : `${sides[winner].textContent} win! Pines ${scores[0]}, Oaks ${scores[1]}.`;
  for (const button of [...sides, ...points]) {
    button.setAttribute('aria-pressed', 'false');
    button.disabled = winner >= 0;
  }
  get('record').disabled = true;
  get('blank').disabled = winner >= 0;
  get('undo').disabled = get('new').disabled = !ends.length;
  get('empty').hidden = ends.length > 0;
  document.querySelector('table').hidden = !ends.length;
  if (winner < 0) sides[0].focus();
  else get('undo').focus();
}

function addEnd(team, score) {
  const totals = [...(ends.at(-1) ?? [0, 0])];
  if (score) totals[team] += score;
  ends.push(totals);
  const row = slip.insertRow(0);
  const change = score ? `${sides[team].textContent} +${score}` : 'Void';
  for (const value of [ends.length, change, ...totals]) row.insertCell().textContent = value;
  refresh(`End ${ends.length} recorded. Pines ${totals[0]}, Oaks ${totals[1]}.`);
}
get('record').addEventListener('click', () => addEnd(selected(sides), selected(points) + 1));
get('blank').addEventListener('click', () => addEnd(-1, 0));
get('undo').addEventListener('click', () => {
  ends.pop();
  slip.deleteRow(0);
  refresh('Last end removed. Choose a team and points.');
});
get('new').addEventListener('click', () => {
  get('confirm').hidden = false;
  get('cancel').focus();
});
get('cancel').addEventListener('click', () => {
  closeQuestion();
  get('new').focus();
});
get('erase').addEventListener('click', () => {
  ends.length = 0;
  slip.replaceChildren();
  refresh('New game. Choose a team and points.');
});

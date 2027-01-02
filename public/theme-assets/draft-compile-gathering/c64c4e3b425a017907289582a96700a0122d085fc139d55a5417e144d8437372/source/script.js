const choices = [...document.querySelectorAll('.options button')];
const names = choices.map(button => button.querySelector('strong').textContent);
const preference = [];
const ballots = [];
const statusText = document.querySelector('#status');
const add = document.querySelector('#add');
const count = document.querySelector('#count');
const example = document.querySelector('#example');
const reset = document.querySelector('#reset');
const result = document.querySelector('#result');

function update(message) {
  choices.forEach((button, i) => {
    const rank = preference.indexOf(i);
    button.setAttribute('aria-pressed', String(rank >= 0));
    button.querySelector('b').textContent = ['First','Second','Third'][rank] || 'Choose';
  });
  add.disabled = preference.length !== 3;
  count.disabled = !ballots.length || preference.length > 0;
  example.hidden = ballots.length > 0 || preference.length > 0;
  reset.hidden = !ballots.length && !preference.length;
  document.querySelector('#total').textContent = `${ballots.length} ${ballots.length === 1 ? 'ballot' : 'ballots'}`;
  statusText.textContent = message;
  result.hidden = true;
}
choices.forEach((button, index) => button.addEventListener('click', () => {
  const position = preference.indexOf(index);
  if (position < 0) preference.push(index);
  else preference.splice(position, 1);
  update(['Pick your first choice.', 'Pick your second choice.', 'Pick your third choice.', 'Ready to add this ballot.'][preference.length]);
}));
add.addEventListener('click', () => {
  ballots.push(preference.splice(0));
  update('Ballot added. Pass the device to the next voter or count votes.');
  choices[0].focus({preventScroll:true});
});
reset.addEventListener('click', () => {
  ballots.length = 0;
  preference.length = 0;
  update('Cleared. Pick your first choice.');
  choices[0].focus();
});
function tally(votes, sample) {
  result.replaceChildren();
  const write = (tag, text) => {
    const line = document.createElement(tag);
    line.textContent = text;
    result.append(line);
  };
  write('h2', sample ? 'Sample count · 9 ballots' : 'Group count');
  const remaining = [0,1,2];
  while (remaining.length) {
    const totals = [0,0,0];
    for (const vote of votes) totals[vote.find(id => remaining.includes(id))]++;
    write('h3', `Round ${4 - remaining.length}`);
    const ranked = [...remaining].sort((a,b) => totals[b] - totals[a]);
    for (const id of ranked) {
      const line = document.createElement('p');
      line.className = 'barline';
      line.textContent = `${names[id]} · ${totals[id]}`;
      line.style.setProperty('--share', `${totals[id] / votes.length * 100}%`);
      result.append(line);
    }
    if (totals[ranked[0]] > votes.length / 2) {
      write('strong', `${names[ranked[0]]} wins with ${totals[ranked[0]]} of ${votes.length} votes.`);
      break;
    }
    const last = ranked.at(-1);
    if (totals[last] === totals[ranked.at(-2)]) {
      write('strong', 'Tie. The decision stays open.');
      break;
    }
    write('p', `${names[last]} drops out. Its ballots move to the next choice.`);
    remaining.splice(remaining.indexOf(last), 1);
  }
  result.hidden = false;
  result.focus();
}
count.addEventListener('click', () => tally(ballots, false));
example.addEventListener('click', () => tally([[0,1,2],[0,1,2],[0,2,1],[0,2,1],[1,2,0],[1,0,2],[1,0,2],[2,1,0],[2,1,0]], true));
const scheme = matchMedia('(prefers-color-scheme: dark)');
function appearance() {
  const mode = new URLSearchParams(location.search).get('mode');
  document.documentElement.dataset.mode = ['light', 'dark'].includes(mode) ? mode : (scheme.matches ? 'dark' : 'light');
}
scheme.addEventListener('change', appearance);
appearance();

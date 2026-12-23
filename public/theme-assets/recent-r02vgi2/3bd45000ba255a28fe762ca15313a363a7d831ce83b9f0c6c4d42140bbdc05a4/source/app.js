const names = document.querySelector('#names');
const list = document.querySelector('ul');
const previous = document.querySelector('#prev');
const next = document.querySelector('#next');
let group = [];
let round = 0;
function show() {
  const seats = [group[0], ...group.slice(round + 1), ...group.slice(1, round + 1)];
  list.replaceChildren();
  for (let i = 0; i < seats.length / 2; i++) {
    const row = document.createElement('li');
    const first = document.createElement('span');
    const second = document.createElement('span');
    first.textContent = seats[i] || 'Break';
    second.textContent = seats[seats.length - 1 - i] || 'Break';
    row.append(first, document.createElement('i'), second);
    list.append(row);
  }
  document.querySelector('#round').textContent = 'Round ' + (round + 1) + ' of ' + (group.length - 1);
  previous.disabled = round === 0;
  next.disabled = round === group.length - 2;
}
function build() {
  const entries = names.value.split('\n').map(s => s.trim()).filter(Boolean);
  const unique = new Set(entries.map(s => s.toLowerCase()));
  const error = document.querySelector('#error');
  if (entries.length < 2 || entries.length > 12 || entries.length !== unique.size || unique.has('break')) {
    error.textContent = 'Use 2 to 12 different names. Reserve “Break” for the empty seat.';
    group = [];
    round = 0;
    list.replaceChildren();
    document.querySelector('#round').textContent = 'Correct the names to make pairs.';
    previous.disabled = next.disabled = true;
    return;
  }
  error.textContent = '';
  group = entries;
  if (group.length % 2) group.push(null);
  round = 0;
  show();
}
document.querySelector('form').addEventListener('submit', event => { event.preventDefault(); build(); });
previous.addEventListener('click', () => { round--; show(); });
next.addEventListener('click', () => { round++; show(); });
build();

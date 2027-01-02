const suppers = [
  ['Sunday supper', [
    ['Jo would like the window seat.', s => s[0] === 'Jo'],
    ['Lina wants to sit beside Jo.', s => beside(s, 'Lina', 'Jo')],
    ['Rae needs the seat by the door.', s => s[3] === 'Rae']
  ]],
  ['The birthday tea', [
    ['Rae wants the second seat from the window.', s => s[1] === 'Rae'],
    ['Vik sits immediately left of Jo.', s => s.indexOf('Vik') + 1 === s.indexOf('Jo')],
    ['Lina would like an end seat.', s => end(s, 'Lina')]
  ]],
  ['A midnight feast', [
    ['Vik and Lina each need an end seat.', s => end(s, 'Vik') && end(s, 'Lina')],
    ['Rae sits somewhere to the left of Jo.', s => s.indexOf('Rae') < s.indexOf('Jo')],
    ['Vik would like to sit beside Rae.', s => beside(s, 'Vik', 'Rae')]
  ]]
];
function beside(seats, a, b) { return Math.abs(seats.indexOf(a) - seats.indexOf(b)) === 1; }
function end(seats, name) { return seats[0] === name || seats[3] === name; }
const answer = document.querySelector('#answer');
const check = document.querySelector('#check');
let round = 0;
let solved = false;
const seats = Array.from({length:4}, (_, i) => {
  const label = document.createElement('label');
  label.textContent = `Seat ${i + 1}`;
  const select = document.createElement('select');
  select.add(new Option('Who?', ''));
  for (const name of ['Jo','Lina','Rae','Vik']) select.add(new Option(name));
  select.addEventListener('change', () => { answer.textContent = 'Check the clues when everyone is seated.'; });
  label.append(select);
  document.querySelector('#seats').append(label);
  return select;
});
function clearSeats() {
  solved = false;
  for (const seat of seats) {
    seat.value = '';
    seat.disabled = false;
  }
  answer.textContent = 'Each friend needs one seat.';
  check.textContent = 'Check seats';
}
function invite() {
  clearSeats();
  document.querySelector('#number').textContent = `Invitation ${round + 1} of 3`;
  document.querySelector('#host').textContent = suppers[round][0];
  document.querySelector('#clues').replaceChildren(...suppers[round][1].map(([text]) => {
    const item = document.createElement('li');
    item.textContent = text;
    return item;
  }));
}
document.querySelector('form').addEventListener('submit', event => {
  event.preventDefault();
  if (solved) {
    round = (round + 1) % suppers.length;
    invite();
    document.querySelector('#invitation').scrollIntoView({block:'nearest'});
    seats[0].focus({preventScroll:true});
    return;
  }
  const order = seats.map(seat => seat.value);
  const missing = order.indexOf('');
  if (missing !== -1) {
    answer.textContent = `Choose someone for seat ${missing + 1}.`;
    seats[missing].focus();
    return;
  }
  const repeat = order.findIndex((name,i) => order.indexOf(name) !== i);
  if (repeat !== -1) {
    answer.textContent = `${order[repeat]} has two seats. Choose someone else for seat ${repeat + 1}.`;
    seats[repeat].focus();
    return;
  }
  const clue = suppers[round][1].findIndex(([,accept]) => !accept(order));
  if (clue !== -1) {
    answer.textContent = `Look again at clue ${clue + 1}. ${suppers[round][1][clue][0]}`;
    return;
  }
  solved = true;
  seats.forEach(seat => seat.disabled = true);
  answer.textContent = round === 2 ? 'All three tables are ready. Supper is served!' : 'Everyone has the right seat.';
  check.textContent = round === 2 ? 'Play again' : 'Next invitation';
});
document.querySelector('#clear').addEventListener('click', () => { clearSeats(); seats[0].focus(); });
const scheme = matchMedia('(prefers-color-scheme: dark)');
function appearance() {
  document.documentElement.dataset.mode = new URLSearchParams(location.search).get('mode') || (scheme.matches ? 'dark' : 'light');
}
scheme.addEventListener('change', appearance);
appearance();
invite();

const doors = [...document.querySelectorAll('.door')];
const decide = document.querySelector('#decide');
const result = document.querySelector('#result');
const again = document.querySelector('#again');
const stay = document.querySelector('#stay');
const change = document.querySelector('#switch');
const scores = [{wins:0, attempts:0}, {wins:0, attempts:0}];
const randomDoor = list => list[Math.floor(Math.random() * list.length)];
const number = door => doors.indexOf(door) + 1;
let prize = randomDoor(doors);
let first;
let other;

function label(door, text) {
  door.querySelector('span').textContent = 'Door ' + number(door) + ', ' + text;
}
doors.forEach(door => door.addEventListener('click', () => {
  first = door;
  const opened = randomDoor(doors.filter(item => item !== first && item !== prize));
  other = doors.find(item => item !== first && item !== opened);
  doors.forEach(item => item.disabled = true);
  first.classList.add('chosen');
  opened.classList.add('open');
  label(first, 'Your pick');
  label(opened, 'Empty');
  result.textContent = 'Door ' + number(opened) + ' is empty. Keep door ' + number(first) + ' or switch to door ' + number(other) + '?';
  stay.textContent = 'Keep ' + number(first);
  change.textContent = 'Switch to ' + number(other);
  decide.hidden = false;
  stay.focus();
}));
function reveal(switched) {
  const final = switched ? other : first;
  const won = final === prize;
  const score = scores[Number(switched)];
  score.attempts++;
  if (won) score.wins++;
  document.querySelector(switched ? '#moved' : '#kept').textContent = score.wins + ' of ' + score.attempts;
  doors.forEach(door => {
    door.classList.add('open');
    door.classList.toggle('chosen', door === final);
    label(door, door === final ? 'Your pick' : door === prize ? 'Star' : 'Empty');
  });
  prize.classList.add('winner');
  result.textContent = (won ? 'You found it!' : 'You missed it.') + ' The star was behind door ' + number(prize) + '.';
  decide.hidden = true;
  again.hidden = false;
  again.focus();
}
stay.addEventListener('click', () => reveal(false));
change.addEventListener('click', () => reveal(true));
again.addEventListener('click', () => {
  prize = randomDoor(doors);
  doors.forEach(door => {
    door.disabled = false;
    door.classList.remove('open', 'chosen', 'winner');
    door.querySelector('span').textContent = 'Door ' + number(door);
  });
  again.hidden = true;
  result.textContent = 'New round. Pick one of the three doors.';
  doors[0].focus();
});

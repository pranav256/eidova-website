const mail = [
  ['8 Boathouse Row', 'RB 14'], ['2 Mill Lane', 'MK 21'],
  ['14 High Fields', 'HV 06'], ['1 Oar Street', 'RB 03']
];
const bags = [...document.querySelectorAll('[data-route]')];
const cue = document.querySelector('#cue');
const again = document.querySelector('#again');
let sorted = 0;

function showMail() {
  const done = sorted === mail.length;
  bags.forEach(bag => {
    const count = mail.slice(0, sorted).filter(([,code]) => code.startsWith(bag.dataset.route)).length;
    bag.querySelector('span').textContent = count + (count === 1 ? ' card' : ' cards');
    bag.disabled = done;
  });
  const [street, code] = done ? ['All bags ready', '4 of 4'] : mail[sorted];
  document.querySelector('#street').textContent = street;
  document.querySelector('#code').textContent = code;
  cue.textContent = done ? 'All four cards sorted. Time for delivery.' : 'Card ' + (sorted + 1) + ' of 4. Find the bag for ' + code + '.';
  if (done) again.focus();
}
bags.forEach(bag => bag.addEventListener('click', () => {
  const code = mail[sorted][1];
  if (!code.startsWith(bag.dataset.route)) {
    cue.textContent = 'Keep this card. Look for ' + code.slice(0, 2) + ' on a different bag.';
    return;
  }
  sorted++;
  showMail();
}));
again.addEventListener('click', () => {
  sorted = 0;
  showMail();
  bags[0].focus();
});
showMail();

const dark = matchMedia('(prefers-color-scheme: dark)');
function setMode() {
  document.body.dataset.mode = dark.matches ? 'dark' : 'light';
}
dark.addEventListener('change', setMode);
setMode();

const get = id => document.getElementById(id);
const calls = [...document.querySelectorAll('.calls button')].reverse();
const names = calls.map(button => button.lastChild.textContent);
const pending = new Set();
let floor = 2;
let direction = 0;

function refresh(message) {
  if (!pending.size) direction = 0;
  else if (![...pending].some(target => (target - floor) * direction > 0)) {
    direction = Math.sign(pending.values().next().value - floor);
  }
  calls.forEach((button, level) => {
    button.disabled = level === floor;
    button.setAttribute('aria-pressed', pending.has(level));
  });
  get('car').style.transform = `translateY(${(4 - floor) * 100}%)`;
  get('floor').textContent = `Floor ${floor}`;
  const move = direction === 0 ? 'Choose a floor.' : direction > 0 ? 'Next move up.' : 'Next move down.';
  get('status').textContent = `${message} ${move}`;
  const requests = [...pending].sort((a,b) => a - b);
  get('pending').textContent = pending.size ? `Requested floors ${requests.join(', ')}` : 'No requests';
  get('step').disabled = !pending.size;
}
calls.forEach((button, level) => button.addEventListener('click', () => {
  const cancelled = pending.delete(level);
  if (!cancelled) pending.add(level);
  refresh(`${names[level]} ${cancelled ? 'cancelled' : 'requested'}.`);
}));
get('step').addEventListener('click', () => {
  floor += direction;
  const stopped = pending.delete(floor);
  if (stopped) {
    const entry = document.createElement('li');
    entry.textContent = `${floor} ${names[floor]}`;
    get('stops').append(entry);
  }
  refresh(`${stopped ? 'Stopped at' : 'Passing'} ${names[floor]}.`);
  if (!pending.size) get('restart').focus();
});
get('restart').addEventListener('click', () => {
  pending.clear();
  floor = 2;
  get('stops').replaceChildren(get('stops').firstElementChild);
  refresh('At Clocks.');
  calls[4].focus();
});
refresh('At Clocks.');

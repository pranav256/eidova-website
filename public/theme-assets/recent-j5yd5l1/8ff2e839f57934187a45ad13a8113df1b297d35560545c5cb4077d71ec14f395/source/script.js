const get = id => document.getElementById(id);
const cycle = get('cycle');
const toggle = get('toggle');
const reset = get('reset');
let duration;
let remaining;
let deadline;
let timer;
function paint() {
  const seconds = Math.ceil(remaining / 1000);
  const two = n => String(n).padStart(2, '0');
  get('time').textContent = two(Math.floor(seconds / 60)) + ':' + two(seconds % 60);
  get('time').dateTime = 'PT' + seconds + 'S';
  get('ring').setAttribute('stroke-dasharray', 100 * remaining / duration + ' 100');
}
function stop(state, label) {
  clearInterval(timer);
  timer = null;
  get('state').textContent = state;
  toggle.textContent = label;
}
function prepare() {
  stop('Ready', 'Start timer');
  cycle.disabled = false;
  reset.disabled = true;
  duration = Number(cycle.value) * 60000;
  remaining = duration;
  paint();
}
function tick() {
  remaining = Math.max(0, deadline - Date.now());
  paint();
  if (!remaining) {
    stop('Time is up', 'Start again');
    cycle.disabled = false;
  }
}
toggle.addEventListener('click', () => {
  if (timer !== null) {
    tick();
    if (remaining) stop('Paused', 'Resume timer');
    return;
  }
  if (!remaining) prepare();
  deadline = Date.now() + remaining;
  cycle.disabled = true;
  reset.disabled = false;
  get('state').textContent = 'Running';
  toggle.textContent = 'Pause timer';
  timer = setInterval(tick, 250);
});
cycle.addEventListener('change', prepare);
reset.addEventListener('click', prepare);
prepare();

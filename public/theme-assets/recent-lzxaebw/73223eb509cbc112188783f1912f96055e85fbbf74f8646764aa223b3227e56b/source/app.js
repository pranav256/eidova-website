const glasses = [...document.querySelectorAll('.glass')];
const capacities = [4, 7];
const advance = document.querySelector('#advance');
const reset = document.querySelector('#reset');
const historyList = document.querySelector('ol');
let time;
let remaining;
function show(message) {
  const finished = time >= 9;
  glasses.forEach((glass, i) => {
    const level = 90 * Math.sqrt(remaining[i] / capacities[i]);
    const top = glass.querySelector('.top');
    top.setAttribute('y', 110 - level);
    top.setAttribute('height', level);
    const bottom = glass.querySelector('.bottom');
    bottom.setAttribute('y', 110 + level);
    bottom.setAttribute('height', 90 - level);
    glass.querySelector('p').textContent = remaining[i] + ' min left';
    glass.querySelector('button').disabled = finished;
  });
  advance.disabled = finished || remaining.every(value => value === 0);
  document.querySelector('#elapsed').textContent = time + ' min';
  document.querySelector('#hint').textContent = time === 9 ? 'Exactly nine minutes. Solved!' : finished ? 'Past nine minutes. Try again.' : advance.disabled ? 'Turn a glass to start it.' : 'Next stop in ' + Math.min(...remaining.filter(Boolean)) + ' min.';
  const entry = document.createElement('li');
  entry.textContent = time + ' min / ' + message;
  historyList.prepend(entry);
  if (finished) reset.focus();
}
glasses.forEach((glass, i) => glass.querySelector('button').addEventListener('click', () => {
  remaining[i] = capacities[i] - remaining[i];
  show('Turned the ' + capacities[i] + '-minute glass.');
}));
advance.addEventListener('click', () => {
  const delta = Math.min(...remaining.filter(Boolean));
  time += delta;
  remaining = remaining.map(value => Math.max(0, value - delta));
  show('Advanced ' + delta + ' min.');
  if (time < 9 && advance.disabled) glasses[0].querySelector('button').focus();
});
function start() {
  remaining = [0, 0];
  time = 0;
  historyList.replaceChildren();
  show('Both glasses empty on top.');
}
reset.addEventListener('click', start);
start();

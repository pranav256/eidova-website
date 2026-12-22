const interval = document.querySelector('#interval');
const start = document.querySelector('#start');
const chart = document.querySelector('#chart');
const appearance = document.querySelector('#appearance');
const hours = Array.from({ length: 24 }, (_, hour) => hour);
const backup = hours.filter(hour => hour % 6 === 0);
const index = hours.filter(hour => hour % 8 === 1);

function time(hour) {
  return `${String(hour).padStart(2, '0')}:00`;
}

function schedule(first) {
  const runs = hours.filter(hour => hour % Number(interval.value) === first);
  const clashes = runs.filter(hour => backup.includes(hour) || index.includes(hour));
  return { first, runs, clashes };
}

function drawRow(name, active, half, conflicts) {
  const row = document.createElement('div');
  row.className = 'row';
  const title = document.createElement('span');
  title.textContent = name;
  row.append(title);
  for (const hour of half) {
    const cell = document.createElement('span');
    if (!active) cell.textContent = time(hour).slice(0, 2);
    else if (active.includes(hour)) {
      cell.className = 'run';
      if (conflicts?.includes(hour)) {
        cell.classList.add('conflict');
        cell.textContent = '×';
      }
    }
    row.append(cell);
  }
  chart.append(row);
}

function render(recommended = false) {
  const { first, runs, clashes } = schedule(Number(start.value));
  chart.replaceChildren();
  for (const half of [hours.slice(0, 12), hours.slice(12)]) {
    drawRow('', null, half);
    drawRow('Backup', backup, half);
    drawRow('Index', index, half);
    drawRow('Export', runs, half, clashes);
  }
  for (const [id, times] of Object.entries({ backup, index, export: runs, clashes })) {
    document.getElementById(id).textContent = times.map(time).join(' · ') || 'None';
  }
  const total = document.querySelector('#total');
  total.textContent = clashes.length === 1 ? '1 clash' : `${clashes.length} clashes`;
  total.classList.toggle('clear', !clashes.length);
  const advice = recommended ? 'Quietest start' : 'First export';
  const outcome = !clashes.length ? 'All runs are clear.' : recommended ? 'Some clashes are unavoidable at this interval.' : 'Crosses mark shared hours.';
  document.querySelector('#detail').textContent = `${advice} at ${time(first)} UTC. ${outcome}`;
}

function setIntervalOptions() {
  const period = Number(interval.value);
  const previous = Number(start.value) % period;
  start.replaceChildren(...hours.slice(0, period).map(hour => new Option(time(hour), hour)));
  start.value = String(previous);
  render();
}

interval.addEventListener('change', setIntervalOptions);
start.addEventListener('change', () => render());
document.querySelector('#suggest').addEventListener('click', () => {
  const choices = hours.slice(0, Number(interval.value)).map(schedule);
  const best = choices.reduce((a, b) => b.clashes.length < a.clashes.length ? b : a);
  start.value = String(best.first);
  render(true);
});
document.querySelector('#reset').addEventListener('click', () => {
  interval.value = '6';
  start.value = '0';
  setIntervalOptions();
  interval.focus();
});
appearance.addEventListener('click', () => {
  const light = document.documentElement.classList.toggle('light');
  appearance.setAttribute('aria-pressed', String(light));
});
setIntervalOptions();

const film = document.querySelector('#scrub');
const heat = document.querySelector('select');
const statusLine = document.querySelector('[role=status]');
const runners = [document.querySelector('#moss'), document.querySelector('#fig')];
const finishes = [[12, 14], [15, 13]];
const names = ['Moss', 'Fig'];
function show() {
  const frame = film.valueAsNumber;
  const distances = finishes[heat.selectedIndex].map((finish, i) => (frame - finish) * (i ? 19 : 21));
  runners.forEach((runner, i) => runner.setAttribute('x', 650 + distances[i]));
  document.querySelector('#frame').value = `${frame} / 20`;
  document.querySelector('#prev').disabled = frame === 0;
  document.querySelector('#next').disabled = frame === 20;
  document.querySelector('#track-title').textContent = distances.map((distance, i) => `${names[i]} ${distance < 0 ? 'before' : distance > 0 ? 'past' : 'on'} the line.`).join(' ');
  film.setAttribute('aria-valuetext', `Frame ${frame}. ${document.querySelector('#track-title').textContent}`);
}
film.addEventListener('input', show);
document.querySelector('#prev').addEventListener('click', () => { film.stepDown(); show(); });
document.querySelector('#next').addEventListener('click', () => { film.stepUp(); show(); });
heat.addEventListener('change', () => { film.value = 9; statusLine.textContent = ''; show(); });
document.querySelectorAll('#judge button').forEach((button, i) => button.addEventListener('click', () => {
  const times = finishes[heat.selectedIndex];
  const winner = times[0] < times[1] ? 0 : 1;
  const margin = Math.abs(times[0] - times[1]);
  statusLine.textContent = i === winner ? `Correct. ${names[i]} arrived on frame ${times[i]}, ${margin} frames (${margin / 10} s) ahead.` : `Look again at frame ${times[winner]}.`;
  film.value = times[winner];
  show();
}));
document.querySelector('#light').addEventListener('click', event => {
  const light = document.documentElement.dataset.mode === 'dark';
  document.documentElement.dataset.mode = light ? 'light' : 'dark';
  event.currentTarget.setAttribute('aria-pressed', String(light));
});
show();

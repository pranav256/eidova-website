const passes = [
  {name:'Mallow', start:3, end:13},
  {name:'Echo', start:11, end:18},
  {name:'Hearth', start:16, end:26},
  {name:'Alpine', start:30, end:41},
  {name:'Fable', start:45, end:56}
];
const delay = document.querySelector('select');
const paths = document.querySelectorAll('#paths path');
const time = minute => `20:${String(minute).padStart(2, '0')}`;
const selected = new Set([0, 2]);
const rows = passes.map(({name, start, end}, i) => {
  const button = document.createElement('button');
  button.textContent = `${name}  ${time(start)}–${time(end)}`;
  const track = document.createElement('span');
  const bar = document.createElement('span');
  bar.style.marginLeft = `${start / 60 * 100}%`;
  bar.style.width = `${(end - start) / 60 * 100}%`;
  track.append(bar);
  button.append(track);
  button.addEventListener('click', () => {
    if (selected.has(i)) selected.delete(i);
    else selected.add(i);
    plan();
  });
  document.querySelector('#timeline').append(button);
  return button;
});
function plan() {
  let last;
  let duration = 0;
  const conflicts = [];
  passes.forEach((pass, i) => {
    const active = selected.has(i);
    rows[i].setAttribute('aria-pressed', String(active));
    paths[i].classList.toggle('chosen', active);
    if (!active) return;
    if (last && pass.start - last.end < Number(delay.value)) {
      const gap = pass.start - last.end;
      conflicts.push(`${last.name} and ${pass.name} ${gap < 0 ? `overlap by ${-gap} minutes` : `leave only ${gap} minutes to reset`}.`);
    }
    last = pass;
    duration += pass.end - pass.start;
  });
  document.querySelector('#reading h3').textContent = !selected.size ? 'No passes selected' : conflicts.length ? 'Change the schedule' : 'All selected passes fit';
  document.querySelector('#reading p').textContent = conflicts.length ? conflicts.join(' ') : `${duration} minutes of viewing between 20:00 and 21:00.`;
}
delay.addEventListener('change', plan);
document.querySelector('#clear').addEventListener('click', () => { selected.clear(); plan(); });
document.querySelector('#day').addEventListener('click', event => {
  const day = document.documentElement.dataset.mode === 'dark';
  event.currentTarget.setAttribute('aria-pressed', String(day));
  document.documentElement.dataset.mode = day ? 'light' : 'dark';
});
plan();

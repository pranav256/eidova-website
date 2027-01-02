const turns = document.querySelector('#turns');
const cue = document.querySelector('#cue');
const back = document.querySelector('#back');
const forward = document.querySelector('#forward');
const rewind = document.querySelector('#rewind');
const hub = 20;
const full = 45;
const lengthSeconds = 1800;
function clock(seconds) {
  return [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2,'0')).join(':');
}
function update() {
  const count = turns.valueAsNumber;
  const radius = hub + (full - hub) * count / Number(turns.max);
  const fraction = (radius ** 2 - hub ** 2) / (full ** 2 - hub ** 2);
  const elapsed = Math.round(lengthSeconds * fraction);
  const offset = Number(cue.value) - elapsed;
  document.querySelector('#takeup').setAttribute('r',radius);
  document.querySelector('#supply').setAttribute('r',Math.sqrt(full ** 2 + hub ** 2 - radius ** 2));
  document.querySelector('#counter').textContent = String(count).padStart(4,'0');
  document.querySelector('#elapsed').textContent = clock(elapsed);
  document.querySelector('#remaining').textContent = clock(lengthSeconds - elapsed);
  const distance = Math.abs(offset);
  const hint = offset > 0 ? ' seconds before the cue.' : ' seconds past the cue.';
  document.querySelector('#feedback').textContent = distance <= 2 ? 'Cue found at ' + clock(elapsed) + '.' : distance + hint;
  back.disabled = rewind.disabled = count === 0;
  forward.disabled = count === Number(turns.max);
}
function wind(count) {
  const restoreFocus = document.activeElement === back || document.activeElement === forward || document.activeElement === rewind;
  turns.valueAsNumber = count;
  update();
  if (restoreFocus || document.activeElement === document.body) turns.focus();
}
back.onclick = () => wind(turns.valueAsNumber - 1);
forward.onclick = () => wind(turns.valueAsNumber + 1);
rewind.onclick = () => wind(0);
turns.oninput = cue.onchange = update;
update();

const takes = [[12, 8], [8, 14], [16, 13]];
const shift = document.querySelector('#shift');
const check = document.querySelector('#check');
const reset = document.querySelector('#zero');
const status = document.querySelector('[role=status]');
const sheet = document.querySelectorAll('li');
const signed = n => n > 0 ? '+' + n : String(n);
const x = frame => 40 + frame * 20;
let index = 0;
function show() {
  const [picture, recorded] = takes[index];
  const delta = Number(shift.value);
  const sound = recorded + delta;
  const frames = 'Picture frame ' + picture + '. Sound frame ' + sound + '.';
  document.querySelector('#take').textContent = 'Take ' + (index + 1) + ' of 3';
  document.querySelector('#value').textContent = signed(delta) + (Math.abs(delta) === 1 ? ' frame' : ' frames');
  document.querySelector('#frames').textContent = frames;
  document.querySelector('#description').textContent = frames;
  document.querySelector('#slate').setAttribute('transform', 'translate(' + x(picture) + ' 0)');
  document.querySelector('#cue').setAttribute('transform', 'translate(' + x(picture) + ' 0)');
  document.querySelector('#frame').textContent = 'Frame ' + picture;
  document.querySelector('#wave').setAttribute('transform', 'translate(' + x(sound) + ' 286)');
  status.textContent = '';
}
shift.addEventListener('input', show);
reset.addEventListener('click', () => {
  shift.value = 0;
  show();
  shift.focus();
});
check.addEventListener('click', () => {
  if (index === takes.length) {
    index = 0;
    sheet.forEach((row, i) => row.textContent = 'Take ' + (i + 1));
    check.textContent = 'Check sync';
    shift.disabled = reset.disabled = false;
    reset.click();
    return;
  }
  const [picture, sound] = takes[index];
  const delta = Number(shift.value);
  if (sound + delta !== picture) {
    status.textContent = sound + delta < picture ? 'The sound is early. Move it right.' : 'The sound is late. Move it left.';
    shift.focus();
    return;
  }
  sheet[index].textContent = 'Take ' + (index + 1) + ' / ' + signed(delta) + ' frames';
  index++;
  if (index === takes.length) {
    status.textContent = 'All three takes are in sync.';
    shift.disabled = reset.disabled = true;
    check.textContent = 'Start again';
  } else {
    reset.click();
    status.textContent = 'Take ' + index + ' saved. Now align take ' + (index + 1) + '.';
  }
});
show();

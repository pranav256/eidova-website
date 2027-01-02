const inputs = [...document.querySelectorAll('input')];
const joints = [['neck', 413, 244], ['wing', 355, 255], ['head', 440, 134]];
const cues = [];
const save = document.querySelector('#save');
const message = document.querySelector('#message');
const list = document.querySelector('ol');
const angles = () => inputs.map(input => input.valueAsNumber);
const describe = values => `Neck ${values[0]}°, wing ${values[1]}°, beak ${values[2]}°`;
function pose(values) {
  inputs.forEach((input, i) => {
    const [name, x, y] = joints[i];
    input.value = values[i];
    input.previousElementSibling.textContent = `${input.value}°`;
    input.setAttribute('aria-valuetext', `${input.value} degrees`);
    document.getElementById(name).setAttribute('transform', `rotate(${input.value} ${x} ${y})`);
  });
  document.querySelector('#pose').textContent = `Paper heron in the reeds. ${describe(values)}.`;
  const duplicate = cues.findIndex(cue => cue.every((value, i) => value === values[i]));
  save.disabled = duplicate >= 0 || cues.length === 3;
  message.textContent = duplicate >= 0 ? `Showing cue ${duplicate + 1}.` : cues.length === 3 ? 'Remove a cue to save another pose.' : `Room for ${3 - cues.length} more ${cues.length === 2 ? 'pose' : 'poses'}.`;
}
function showCues() {
  list.replaceChildren();
  document.querySelector('#empty').hidden = cues.length > 0;
  cues.forEach((values, i) => {
    const row = document.createElement('li');
    const recall = document.createElement('button');
    recall.textContent = `Show cue ${i + 1}`;
    recall.addEventListener('click', () => { pose(values); inputs[0].focus(); });
    const label = document.createElement('span');
    label.textContent = describe(values);
    const remove = document.createElement('button');
    remove.textContent = 'Remove';
    remove.setAttribute('aria-label', `Remove cue ${i + 1}`);
    remove.addEventListener('click', () => {
      cues.splice(i, 1);
      showCues();
      (list.querySelector('button') || save).focus();
    });
    row.append(recall, label, remove);
    list.append(row);
  });
  pose(angles());
}
inputs.forEach(input => input.addEventListener('input', () => pose(angles())));
save.addEventListener('click', () => { cues.push(angles()); showCues(); inputs[0].focus({preventScroll:true}); });
document.querySelector('#rest').addEventListener('click', () => pose(inputs.map(input => Number(input.defaultValue))));
document.querySelector('#dark').addEventListener('click', event => {
  const dim = document.documentElement.dataset.mode === 'light';
  document.documentElement.dataset.mode = dim ? 'dark' : 'light';
  event.currentTarget.setAttribute('aria-pressed', String(dim));
});
pose(angles());

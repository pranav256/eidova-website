const signs = [...document.querySelectorAll('#key button')];
const prompts = [123, 204, 352];
const writing = document.querySelector('#writing');
const undo = document.querySelector('#undo');
const clear = document.querySelector('#clear');
const next = document.querySelector('#next');
const marks = [];
let step = 0;
function update() {
  const target = prompts[step];
  const sum = marks.reduce((total, key) => total + Number(key.dataset.value), 0);
  document.querySelector('#step').textContent = 'Study ' + (step + 1) + ' of 3';
  document.querySelector('#target').textContent = target;
  writing.replaceChildren();
  for (const sign of signs) {
    const copies = marks.filter(key => key === sign).length;
    sign.disabled = copies === 9 || sum === target;
    for (let i = 0; i < copies; i++) writing.append(sign.querySelector('svg').cloneNode(true));
  }
  const feedback = sum === target ? 'Correct.' : sum > target ? 'Too high. Undo a sign.' : (target - sum) + ' to go.';
  document.querySelector('[role=status]').textContent = 'Total ' + sum + '. ' + feedback;
  undo.disabled = clear.disabled = !marks.length;
  next.disabled = sum !== target;
  next.textContent = step === prompts.length - 1 ? 'Start over' : 'Next number';
  if (!next.disabled) next.focus();
}
signs.forEach(key => key.addEventListener('click', () => {
  marks.push(key);
  update();
  if (key.disabled && next.disabled) undo.focus();
}));
undo.addEventListener('click', () => {
  const key = marks.pop();
  update();
  key.focus();
});
function reset() {
  marks.length = 0;
  update();
  signs[0].focus();
}
clear.addEventListener('click', reset);
next.addEventListener('click', () => {
  step = (step + 1) % prompts.length;
  reset();
});
update();

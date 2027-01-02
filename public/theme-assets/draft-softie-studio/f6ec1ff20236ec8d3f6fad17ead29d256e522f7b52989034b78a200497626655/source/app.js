const dark = matchMedia('(prefers-color-scheme: dark)');
function setMode() {
  document.body.dataset.mode = dark.matches ? 'dark' : 'light';
}
setMode();
dark.addEventListener('change', setMode);

const lines = [
  ['Close your lips. Puff gently.', 'Pip packs', 'pink pears', 'in a purple pot.'],
  ['Keep the teeth close and let the air slip through.', 'Six seals', 'slide sideways', 'past seven silver sails.'],
  ['Round your lips, then open them as you start the vowel.', 'Wendy weaves', 'wet willow', 'into wide white wheels.']
];
const sounds = document.querySelectorAll('.sounds button');
const more = document.querySelector('#more');
const again = document.querySelector('#again');
let selected = 0;
let step = 1;

function showLine() {
  const [tip, ...parts] = lines[selected];
  document.querySelector('#tip').textContent = tip;
  document.querySelector('#phrase').textContent = parts.slice(0, step).join(' ');
  document.querySelector('#step').textContent = `Part ${step} of ${parts.length}`;
  more.textContent = step === parts.length ? 'Next sound' : 'Add a part';
  again.disabled = step === 1;
  sounds.forEach((button, index) => button.setAttribute('aria-pressed', index === selected));
}
function selectSound(index) {
  selected = index;
  step = 1;
  showLine();
}
sounds.forEach((button, index) => button.addEventListener('click', () => selectSound(index)));
more.addEventListener('click', () => {
  if (step === lines[selected].length - 1) return selectSound((selected + 1) % lines.length);
  step++;
  showLine();
});
again.addEventListener('click', () => {
  selectSound(selected);
  more.focus();
});

const scheme = matchMedia('(prefers-color-scheme: dark)');
function setMode() {
  document.documentElement.dataset.mode = scheme.matches ? 'dark' : 'light';
}
setMode();
scheme.addEventListener('change', setMode);

const form = document.querySelector('form');
const rail = [...document.querySelectorAll('.rail button')];
const boxes = [...form.querySelectorAll('input')];
const pieces = {
  courier: ['Green coat', 'Leather satchel', 'Collar insert'],
  keeper: ['Honey jacket', 'Veiled hat', 'Pair of gloves'],
  minstrel: ['Embroidered tunic', 'Cream collar', 'Prop lute'],
};
const costumes = rail.map(button => ({ button, id:button.dataset.id, out:false, checked:new Set() }));
let active = costumes[0];

function progress(message = '') {
  const role = active.button.querySelector('b').textContent;
  document.querySelector('#progress').textContent = `${role}${message}. ${active.checked.size} of ${boxes.length} pieces checked.`;
}

function choose(costume) {
  active = costume;
  for (const item of costumes) {
    item.button.setAttribute('aria-pressed', String(active === item));
    document.getElementById(item.id).toggleAttribute('hidden', active !== item);
  }
  document.querySelector('#tag').textContent = `Rail ${active.button.querySelector('span').textContent}`;
  document.querySelector('#role').textContent = active.button.querySelector('b').textContent;
  document.querySelector('#task').textContent = active.out ? 'Check the return' : 'Pack the costume';
  form.querySelector('button').textContent = active.out ? 'Record return' : 'Record loan';
  boxes.forEach((box, i) => {
    box.checked = active.checked.has(i);
    box.nextElementSibling.textContent = pieces[active.id][i];
  });
  progress();
}
costumes.forEach(costume => costume.button.addEventListener('click', () => choose(costume)));
boxes.forEach((box, i) => box.addEventListener('change', () => {
  if (box.checked) active.checked.add(i);
  else active.checked.delete(i);
  progress();
}));
form.addEventListener('submit', event => {
  event.preventDefault();
  active.out = !active.out;
  active.checked.clear();
  active.button.querySelector('small').textContent = active.out ? 'On loan' : 'Available';
  choose(active);
  progress(active.out ? ' loan recorded' : ' returned to the rail');
});
choose(active);

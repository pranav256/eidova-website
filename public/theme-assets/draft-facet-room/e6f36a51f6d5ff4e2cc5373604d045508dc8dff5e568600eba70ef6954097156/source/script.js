const preference = matchMedia('(prefers-color-scheme: dark)');
function matchAppearance() {
  document.documentElement.dataset.mode = preference.matches ? 'dark' : 'light';
}
matchAppearance();
preference.addEventListener('change', matchAppearance);

const get = id => document.getElementById(id);
function arrange() {
  const gravel = get('gravel').valueAsNumber;
  const soil = get('soil').valueAsNumber;
  const height = Number(get('plant').value);
  const free = 24 - gravel - soil - height;
  const surface = 343 - 10 * (gravel + soil);
  get('g').textContent = gravel + ' cm';
  get('s').textContent = soil + ' cm';
  get('base').setAttribute('y', 343 - gravel * 10);
  get('base').setAttribute('height', gravel * 10);
  get('bed').setAttribute('y', surface);
  get('bed').setAttribute('height', soil * 10);
  get('shoot').setAttribute('transform', 'translate(180 ' + surface + ') scale(1 ' + height / 10 + ')');
  get('gap').value = Math.abs(free) + (free < 0 ? ' cm over' : ' cm');
  get('gap').classList.toggle('over', free <= 0);
  get('advice').textContent = free < 0 ? 'Choose a shorter plant or reduce the layers.' : free === 0 ? 'The leaves touch the lid.' : 'The leaves clear the lid.';
  get('alt').textContent = height + ' cm plant above ' + (gravel + soil) + ' cm of layers. ' + get('advice').textContent;
}
document.querySelector('.settings').addEventListener('input', arrange);
arrange();

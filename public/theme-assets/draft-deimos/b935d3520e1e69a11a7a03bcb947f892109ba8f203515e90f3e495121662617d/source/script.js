const dark = matchMedia('(prefers-color-scheme: dark)');
function setMode() {
  const mode = new URLSearchParams(location.search).get('mode');
  document.body.dataset.mode = ['light', 'dark'].includes(mode) ? mode : dark.matches ? 'dark' : 'light';
}
setMode();
dark.addEventListener('change', setMode);

const get = selector => document.querySelector(selector);
const models = [
  {
    graphic: '#wheel', title: get('#drawing').textContent, about: get('#about').textContent,
    material: get('#material').textContent, size: '24 cm', angles: [-28, 62, 152, 242],
    notes: [get('#note').textContent, 'The green bead drops below the right rim.', 'The two rings meet near the left side of the drawing.', 'The bead has reached the upper left. One more quarter turn would close the orbit.']
  },
  {
    graphic: '#fan-model', title: 'A six-leaf paper fan over a green half disc',
    about: 'Six leaves share a hinge. Turning the handle reveals how much green paper the folded edges hide.',
    material: 'Tinted rag paper, linen and brass', size: '31 cm', angles: [0, 35, 70, 105],
    notes: ['The handle rests at the bottom of the dial.', 'The first leaf approaches the vertical line.', 'The striped leaf now points down and right.', 'The handle crosses into the upper left quadrant.']
  },
  {
    graphic: '#window', title: 'A rotating star chart behind a fixed pink horizon',
    about: 'A blue disc carries a chain of seven stars. The pink cover hides every point below the horizon.',
    material: 'Blue card, silver ink and vellum', size: '18 cm', angles: [0,90,180,270],
    notes: ['Four stars are above the horizon.', 'A quarter turn brings the western pair into view.', 'The three lower stars have risen above the mask.', 'The long edge of the constellation rises on the right.']
  }
];
const buttons = [...document.querySelectorAll('.items button')];
const turn = get('#turn');
let current = models[0];
function rotate() {
  const index = Number(turn.value);
  get(current.graphic).querySelector('.moving').setAttribute('transform', `rotate(${current.angles[index]} 255 233)`);
  get('output').textContent = `Position ${index + 1} of 4`;
  get('#note').textContent = current.notes[index];
}
turn.addEventListener('input', rotate);
buttons.forEach((button, index) => {
  button.addEventListener('click', () => {
    get(current.graphic).setAttribute('display', 'none');
    current = models[index];
    get(current.graphic).removeAttribute('display');
    for (const item of buttons) item.setAttribute('aria-pressed', String(item === button));
    get('#drawing').textContent = current.title;
    get('#code').textContent = `Plate ${button.querySelector('small').textContent}`;
    get('#name').textContent = button.lastChild.textContent;
    for (const key of ['about','size','material']) get('#' + key).textContent = current[key];
    turn.value = 0;
    rotate();
  });
});
const find = get('#find');
function filter() {
  const query = find.value.trim().toLowerCase();
  for (const item of buttons) item.hidden = !item.textContent.toLowerCase().includes(query);
  const count = buttons.filter(item => !item.hidden).length;
  get('#results').textContent = count ? `${count} instrument${count === 1 ? '' : 's'}` : 'No match. Try a year or clear the search.';
  get('#clear').hidden = !query;
}
find.addEventListener('input', filter);
get('#clear').addEventListener('click', () => {
  find.value = '';
  filter();
  find.focus();
});

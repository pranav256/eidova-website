const scheme = matchMedia('(prefers-color-scheme: dark)');
function appearance() {
  document.documentElement.dataset.mode = scheme.matches ? 'dark' : 'light';
}
appearance();
scheme.addEventListener('change', appearance);

const models = [
  { id: 'court', name: 'Reading court', size: '32 × 32 cm', stock: 'Ivory board',
    description: 'A square opening brings daylight into a quiet room. Two rows of arches frame the reading tables.',
    method: 'Four mitred folds meet around the skylight.', detail: 'The cutout lifts clear of the arches. A folded lip stiffens its inner edge.' },
  { id: 'forum', name: 'Listening forum', size: '36 × 30 cm', stock: 'Blue mount board',
    description: 'A low sound room sits beneath a stepped terrace. The broad top doubles as a stage for small performances.',
    method: 'Alternate bands of blue and white mark the stacked roof.', detail: 'The upper block lifts as one piece. Corner tabs locate it on the lower platform.' },
  { id: 'market', name: 'Market hall', size: '42 × 28 cm', stock: 'Fluted card',
    description: 'A pleated roof spans a row of market stalls. The open east wall leaves room to rearrange the display.',
    method: 'A single scored sheet folds into three ridges.', detail: 'The roof separates from the ribbed wall. Tabs tuck inside the end posts.' },
];
const figure = document.querySelector('figure');
const layers = document.querySelector('#layers');
const setting = document.querySelector('#setting');
const note = document.querySelector('#note');
const statusLine = document.querySelector('#status');
let index = 0;

function prepare() {
  const model = models[index];
  note.value = `Please quote for a paper model of ${model.name} for a ${setting.value.toLowerCase()}.\nFootprint ${model.size}. Material ${model.stock.toLowerCase()}.\nInclude a removable roof and a protective tray.`;
  statusLine.textContent = 'The note stays here. Nothing is sent.';
}

function view() {
  const model = models[index];
  const lifted = layers.getAttribute('aria-pressed') === 'true';
  figure.classList.toggle('lifted', lifted);
  layers.textContent = lifted ? 'Lower the roof' : 'Lift the roof';
  document.querySelector('#method').textContent = lifted ? model.detail : model.method;
  document.querySelector('#drawing-title').textContent = `${model.name}. ${model.description} ${lifted ? model.detail : model.method}`;
}

function show(offset) {
  index = (index + offset + models.length) % models.length;
  const model = models[index];
  figure.dataset.model = model.id;
  document.querySelector('#number').textContent = `Model 0${index + 1} / 03`;
  for (const key of ['name', 'description', 'size', 'stock']) document.getElementById(key).textContent = model[key];
  view();
  prepare();
}

document.querySelector('#previous').addEventListener('click', () => show(-1));
document.querySelector('#next').addEventListener('click', () => show(1));
layers.addEventListener('click', () => {
  layers.setAttribute('aria-pressed', String(layers.getAttribute('aria-pressed') !== 'true'));
  view();
});
setting.addEventListener('change', prepare);
document.querySelector('#select-note').addEventListener('click', () => {
  note.focus();
  note.select();
  statusLine.textContent = 'Use your device’s copy command to keep this note.';
});
show(0);

const models = [
  {name:'Continents collide', view:'Side view of the crust', stages:[
    'The leading edges begin to buckle.', 'Pressure folds the rock layers together.', 'The crust thickens as the land rises.', 'A mountain belt stands over the compressed layers.'
  ]},
  {name:'Ocean floor spreads', view:'Side view beneath the ocean', stages:[
    'Two oceanic plates begin to move apart.', 'Hot mantle material rises beneath the ridge.', 'Some rising rock melts as pressure falls.', 'Cooling magma makes new crust between the older plates.'
  ]},
  {name:'Plates slide past', view:'Overhead view of a fault', stages:[
    'A stream crosses the fault in one continuous line.', 'Opposite movement shifts the two banks.', 'The former channel ends lie farther apart.', 'The offset shows the sideways motion of the fault.'
  ]}
];
const diagram = document.querySelector('#diagram');
const selectors = [...document.querySelectorAll('nav button')];
const advance = document.querySelector('#advance');
const pin = document.querySelector('#pin');
const pair = document.querySelector('#pair');
const notice = document.querySelector('#notice');
let model = 0;
let stage = 0;

function updatePins() {
  const pinned = pair.querySelector(`[data-frame="${model}-${stage}"]`);
  pin.disabled = Boolean(pinned) || pair.childElementCount === 2;
  pin.textContent = pinned ? 'Diagram pinned' : pair.childElementCount === 2 ? 'Notebook full' : 'Pin diagram';
  document.querySelector('#count').textContent = `(${pair.childElementCount})`;
  notice.textContent = ['Pin up to two stages to compare them here.', 'Choose a second stage or a different model.', 'Remove a diagram to make space for another.'][pair.childElementCount];
}
function render() {
  const {name, view, stages} = models[model];
  selectors.forEach((button, i) => {
    button.setAttribute('aria-pressed', String(model === i));
    diagram.children[i].style.display = i === model ? 'inline' : 'none';
  });
  const scene = diagram.children[model];
  if (model === 0) {
    const scale = .42 + stage * .19;
    scene.querySelector('.fold').setAttribute('transform', `translate(0 ${154 * (1 - scale)}) scale(1 ${scale})`);
  } else {
    for (const side of ['west','east']) {
      const distance = (side === 'west' ? -1 : 1) * stage * 20;
      scene.querySelector(`.${side}`).setAttribute('transform', model === 1 ? `translate(${distance} 0)` : `translate(0 ${distance})`);
    }
  }
  document.querySelector('#model').textContent = name;
  document.querySelector('#view').textContent = view;
  document.querySelector('#stage').textContent = `Stage ${stage + 1} of 4`;
  document.querySelector('#observation').textContent = stages[stage];
  diagram.setAttribute('aria-label', `${name}. ${view}. ${stages[stage]}`);
  advance.textContent = stage === 3 ? 'Start model again' : 'Move plates';
  updatePins();
}
selectors.forEach((button, i) => button.addEventListener('click', () => {
  model = i;
  stage = 0;
  render();
}));
advance.addEventListener('click', () => {
  stage = (stage + 1) % 4;
  render();
});
pin.addEventListener('click', () => {
  const snapshot = document.querySelector('.screen figure').cloneNode(true);
  snapshot.querySelectorAll('[id]').forEach(element => element.removeAttribute('id'));
  snapshot.dataset.frame = `${model}-${stage}`;
  const title = `${models[model].name}, stage ${stage + 1}`;
  snapshot.querySelector('figcaption').textContent = `${title}. ${models[model].stages[stage]}`;
  const remove = document.createElement('button');
  remove.textContent = 'Remove';
  remove.setAttribute('aria-label', `Remove ${title}`);
  remove.addEventListener('click', () => {
    snapshot.remove();
    updatePins();
    (pair.querySelector('button') || pin).focus();
  });
  snapshot.append(remove);
  pair.append(snapshot);
  updatePins();
  advance.focus({preventScroll:true});
});
document.querySelector('#day').addEventListener('click', event => {
  const light = document.documentElement.dataset.mode === 'dark';
  document.documentElement.dataset.mode = light ? 'light' : 'dark';
  event.currentTarget.setAttribute('aria-pressed', String(light));
});
render();

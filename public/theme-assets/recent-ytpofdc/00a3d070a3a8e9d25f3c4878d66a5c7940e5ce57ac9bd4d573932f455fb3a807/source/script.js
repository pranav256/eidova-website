const get = id => document.getElementById(id);
const names = ['heron','comb','sprig'];
const notes = [get('note').textContent,'The honeycomb has one long lower corner. That small asymmetry makes its reflection easy to spot.','Three cuts for the leaves, a narrow stem and a bud. Look at the direction of the stem on the baked face.'];
const labels = document.querySelectorAll('.labels button');
const shapes = document.querySelectorAll('#stamp > g');
let selected = 0;
function render(pressed) {
  labels.forEach((button,i) => button.setAttribute('aria-pressed',String(i === selected)));
  shapes.forEach((shape,i) => shape.style.display = i === selected ? '' : 'none');
  get('case').classList.toggle('dough',pressed);
  get('stamp').setAttribute('transform',pressed ? 'translate(400 0) scale(-1 1)' : '');
  get('name').textContent = `The ${names[selected]}`;
  get('note').textContent = notes[selected];
  get('press').textContent = pressed ? 'Lift the seal' : 'Press into dough';
  const face = pressed ? 'Dough impression' : 'Carved face';
  document.querySelector('figcaption').textContent = face;
  document.querySelector('svg').setAttribute('aria-label',`${face} of the ${names[selected]}`);
  get('result').textContent = pressed ? 'The design now faces the other way.' : '';
}
labels.forEach((button,i) => button.onclick = () => { selected = i; render(false); });
get('press').onclick = () => render(!get('case').classList.contains('dough'));
render(false);

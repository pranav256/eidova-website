const get = id => document.getElementById(id);
const paper = get('paper');
const guide = get('guide');
const marks = get('marks');
const plates = document.querySelectorAll('.index button');
const caption = document.querySelector('figcaption');
const leaves = [
  ['oak',get('species').textContent,caption.querySelector('i').textContent,caption.querySelector('p').textContent],
  ['hazel','Common hazel','Corylus avellana','The blade is almost round, with a heart-shaped base. Closely spaced teeth catch the light along the edge.'],
  ['beech','European beech','Fagus sylvatica','An oval blade ends in a fine point. Parallel side veins run straight to the gentle waves along the edge.']
];
const drawings = leaves.map(() => []);
let current = 0;
let stroke;

function redraw() {
  marks.replaceChildren(...drawings[current]);
  get('undo').disabled = get('clear').disabled = !marks.childElementCount;
}

function outline(show) {
  guide.style.display = show ? '' : 'none';
  get('toggle').textContent = show ? 'Hide outline' : 'Show outline';
}

function openPlate(index) {
  current = index;
  stroke = null;
  const [id,name,latin,note] = leaves[current];
  plates.forEach((el,i) => el.setAttribute('aria-pressed',String(i === current)));
  guide.querySelectorAll('use').forEach(el => el.setAttribute('href',`#${id}`));
  get('species').textContent = name;
  caption.querySelector('i').textContent = latin;
  caption.querySelector('p').textContent = note;
  outline(true);
  redraw();
}

plates.forEach((button,index) => button.onclick = () => openPlate(index));
get('toggle').onclick = () => outline(guide.style.display === 'none');
get('undo').onclick = () => { drawings[current].pop(); redraw(); };
get('clear').onclick = () => { drawings[current].length = 0; redraw(); };

function point(event) {
  const p = new DOMPoint(event.clientX,event.clientY).matrixTransform(paper.getScreenCTM().inverse());
  return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
}
paper.onpointerdown = event => {
  if (!event.isPrimary || event.button !== 0) return;
  paper.setPointerCapture(event.pointerId);
  stroke = document.createElementNS(paper.namespaceURI,'polyline');
  stroke.setAttribute('stroke-width',get('grade').value);
  const start = point(event);
  stroke.setAttribute('points',`${start} ${start}`);
  drawings[current].push(stroke);
  redraw();
};
paper.onpointermove = event => {
  if (stroke && paper.hasPointerCapture(event.pointerId)) stroke.setAttribute('points',stroke.getAttribute('points')+' '+point(event));
};
paper.onlostpointercapture = () => { stroke = null; };

let second = false;
function answer(index) {
  openPlate(index);
  get('question').hidden = true;
  get('view').hidden = false;
  get('view').onclick = () => openPlate(index);
  get('result').textContent = `Closest match in the booklet: ${leaves[index][1]}.`;
  get('restart').hidden = false;
  get('view').focus();
}
function ask(next) {
  second = next;
  get('question').hidden = false;
  get('result').textContent = '';
  get('view').hidden = true;
  get('restart').hidden = !second;
  get('prompt').textContent = second ? 'How does the edge look?' : 'Does the leaf have deep, rounded lobes?';
  get('yes').textContent = second ? 'Sharp teeth' : 'Rounded lobes';
  get('no').textContent = second ? 'Gentle waves' : 'No deep lobes';
  get('yes').focus();
}
get('yes').onclick = () => answer(second ? 1 : 0);
get('no').onclick = () => second ? answer(2) : ask(true);
get('restart').onclick = () => ask(false);

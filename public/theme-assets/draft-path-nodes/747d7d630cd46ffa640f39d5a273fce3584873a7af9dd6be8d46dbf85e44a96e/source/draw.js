const scheme = matchMedia('(prefers-color-scheme: dark)');
function setAppearance() { const requested = new URLSearchParams(location.search).get('mode'); document.documentElement.dataset.mode = ['light','dark'].includes(requested) ? requested : scheme.matches ? 'dark' : 'light'; }
scheme.addEventListener('change', setAppearance); setAppearance();
const plates = [['The arch',300,36],['The dinghy',144,360],['The kingfisher',456,60]];
const paper = document.querySelector('#paper');
const x = document.querySelector('#x');
const y = document.querySelector('#y');
const next = document.querySelector('#next');
let index = 0;

function draw() {
  const [name,tx,ty] = plates[index];
  const a = x.valueAsNumber, b = y.valueAsNumber;
  document.querySelector('#across').textContent = a;
  document.querySelector('#down').textContent = b;
  document.querySelector('#arms').setAttribute('d',`M100 204L${a} ${b} 500 204`);
  document.querySelector('#curve').setAttribute('d',`M100 204Q${a} ${b} 500 204`);
  document.querySelector('#point').setAttribute('cx',a);
  document.querySelector('#point').setAttribute('cy',b);
  const directions = [];
  if (a !== tx) directions.push(a < tx ? 'right' : 'left');
  if (b !== ty) directions.push(b < ty ? 'down' : 'up');
  next.disabled = directions.length > 0;
  document.querySelector('#match').textContent = next.disabled ? `Move ${directions.join(' and ')}.` : index === 2 ? 'All three drawings match.' : `${name} matches.`;
}

function resetPoint() {
  x.value = 300;
  y.value = 288;
  draw();
}

function showPlate() {
  const [name,tx,ty] = plates[index];
  document.querySelector('#count').textContent = `Drawing ${index + 1} of 3`;
  document.querySelector('#plate').textContent = name;
  document.querySelector('#guide').setAttribute('d',`M100 204Q${tx} ${ty} 500 204`);
  Array.from(document.querySelector('#prints').children).forEach((print,i) => print.toggleAttribute('hidden', i !== index));
  next.textContent = index === 2 ? 'Draw again' : 'Next drawing →';
  resetPoint();
}

paper.addEventListener('click', event => {
  const box = paper.getBoundingClientRect();
  x.value = (event.clientX - box.left) * 600 / box.width;
  y.value = (event.clientY - box.top) * 400 / box.height;
  draw();
});
for (const slider of [x,y]) slider.addEventListener('input',draw);
document.querySelector('#reset').addEventListener('click',resetPoint);
next.addEventListener('click', () => {
  index = (index + 1) % plates.length;
  showPlate();
  x.focus();
});
showPlate();

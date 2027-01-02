const preference = matchMedia('(prefers-color-scheme: dark)');
function matchAppearance() {
  document.documentElement.dataset.mode = preference.matches ? 'dark' : 'light';
}
matchAppearance();
preference.addEventListener('change', matchAppearance);

const get = id => document.getElementById(id);
const rise = 120;
let position = 0;
function draw() {
  const count = get('steps').valueAsNumber;
  const limit = Number(get('limit').value);
  const step = rise / count;
  const width = 400 / (count + 1);
  const height = 84 / count;
  const pools = get('pools');
  pools.replaceChildren();
  for (let i = 0; i <= count; i++) {
    const x = width * i;
    const y = 116 - i * height;
    const pool = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    pool.setAttribute('d', 'M' + x + ' ' + y + 'h' + width + 'V148H' + x + 'Z');
    pool.setAttribute('fill', 'url(#waves)');
    pool.setAttribute('stroke', '#e3f3df');
    pool.setAttribute('stroke-width', 2);
    pools.append(pool);
  }
  get('salmon').setAttribute('transform', 'translate(' + (position + 0.5) * width + ' ' + (128 - position * height) + ')');
  const finished = position === count;
  const status = finished ? 'Top pool reached!' : step > limit ? 'Add more steps.' : position + ' of ' + count + ' jumps.';
  get('count').textContent = count;
  get('state').value = Number(step.toFixed(1)) + ' cm per step. ' + status;
  get('description').textContent = 'Salmon in pool ' + (position + 1) + ' of ' + (count + 1) + '. ' + status;
  get('jump').disabled = step > limit;
  get('jump').textContent = finished ? 'Start again' : 'Jump upstream';
}
get('jump').onclick = () => {
  position = position === get('steps').valueAsNumber ? 0 : position + 1;
  draw();
};
get('steps').oninput = get('limit').onchange = () => {
  position = 0;
  draw();
};
draw();

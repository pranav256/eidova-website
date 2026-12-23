const scheme = matchMedia('(prefers-color-scheme: dark)');
function appearance() { document.body.dataset.mode = ['light', 'dark'].includes(new URLSearchParams(location.search).get('mode')) ? new URLSearchParams(location.search).get('mode') : (scheme.matches ? 'dark' : 'light'); }
scheme.addEventListener('change',appearance);
appearance();
const get = id => document.getElementById(id);
const faces = [[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]];
function draw(a,b) {
  document.querySelectorAll('.dice i').forEach((die,index) => {
    die.replaceChildren();
    for (const position of faces[(index ? b : a)-1]) {
      const dot = document.createElement('span');
      dot.style.gridArea = `${1+Math.floor(position/3)} / ${1+position%3}`;
      die.append(dot);
    }
  });
}
let trials = 0;
let hits = 0;
function target() {
  const total = get('sum').valueAsNumber;
  get('value').value = total;
  const pairs = [];
  const grid = get('grid');
  grid.replaceChildren();
  const corner = document.createElement('b');
  corner.className = 'corner';
  corner.setAttribute('aria-hidden', 'true');
  grid.append(corner);
  for (let b=1; b<=6; b++) {
    const header = document.createElement('b');
    header.className = 'axis';
    header.textContent = b;
    header.setAttribute('aria-hidden', 'true');
    grid.append(header);
  }
  for (let a=1; a<=6; a++) {
    const header = document.createElement('b');
    header.className = 'axis';
    header.textContent = a;
    header.setAttribute('aria-hidden', 'true');
    grid.append(header);
    for (let b=1; b<=6; b++) {
      const cell = document.createElement('span');
      cell.textContent = a+b;
      if (a+b === total) {
        cell.className = 'hit';
        pairs.push(`${a} + ${b}`);
      }
      grid.append(cell);
    }
  }
  get('pairs').textContent = pairs.join('  ·  ');
  get('chance').textContent = `${pairs.length} of 36 outcomes · ${(100*pairs.length/36).toFixed(1)}%`;
  trials = hits = 0;
  get('result').textContent = 'No rolls yet.';
  get('reset').disabled = true;
  draw(Math.floor(total/2),Math.ceil(total/2));
}
const die = () => Math.floor(Math.random()*6)+1;
get('roll').onclick = () => {
  const a = die(), b = die();
  draw(a,b);
  trials++;
  if (a+b === get('sum').valueAsNumber) hits++;
  get('result').textContent = `${a} + ${b} = ${a+b}. Matches so far, ${hits} of ${trials}.`;
  get('reset').disabled = false;
};
get('reset').onclick = () => { target(); get('roll').focus(); };
get('sum').oninput = target;
target();

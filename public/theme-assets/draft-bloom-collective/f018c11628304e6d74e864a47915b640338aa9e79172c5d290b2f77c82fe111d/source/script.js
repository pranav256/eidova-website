const get = id => document.getElementById(id);
const scheme = matchMedia('(prefers-color-scheme: dark)');
function appearance() { document.documentElement.dataset.mode = ['light', 'dark'].includes(new URLSearchParams(location.search).get('mode')) ? new URLSearchParams(location.search).get('mode') : (scheme.matches ? 'dark' : 'light'); }
scheme.onchange = appearance;
appearance();
function oval(parent,x,y,rx,ry,angle,fill) {
  const shape = document.createElementNS(parent.namespaceURI,'ellipse');
  for (const [name,value] of Object.entries({cx:x,cy:y,rx,ry,transform:`rotate(${angle})`,fill})) shape.setAttribute(name,value);
  parent.append(shape);
}
for (let i=0;i<28;i++) oval(get('petals'),0,-174,24,60,i*360/28,i%2?'var(--bc-mint)':'var(--bc-pink)');
const angle = get('angle'), amount = get('amount');
const presets = [...document.querySelectorAll('[data-step]')];
const clues = {
  '90':'The fifth seed returns to the first spoke.',
  '120':'Three spokes appear, with wide gaps between them.',
  '137.5':'The seeds spread across the disc in curved rows.',
  '144':'Two turns around the disc place five seeds on five spokes.'
};
function draw() {
  const count = amount.valueAsNumber;
  get('seeds').replaceChildren();
  for (let i=0;i<count;i++) {
    const fill = i===count-1?'var(--last)':i%2?'var(--seed)':'var(--seed-light)';
    oval(get('seeds'),0,-9.5*Math.sqrt(i),5,7,angle.valueAsNumber*i,fill);
  }
  get('degrees').value = angle.value+'°';
  get('count').value = count;
  for (const button of presets) button.setAttribute('aria-pressed',String(button.dataset.step===angle.value));
  get('observation').textContent = clues[angle.value] || 'Watch the gap between rows as you adjust the turn.';
  get('add').disabled = count===300;
}
for (const button of presets) button.onclick = () => { angle.value=button.dataset.step; draw(); };
get('add').onclick = () => { amount.stepUp(); draw(); if(get('add').disabled) amount.focus(); };
angle.oninput = amount.oninput = draw;
draw();

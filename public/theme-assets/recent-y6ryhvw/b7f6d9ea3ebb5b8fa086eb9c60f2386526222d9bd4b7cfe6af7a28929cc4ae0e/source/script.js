const get = id => document.getElementById(id);
const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const gap = get('pitch');
const ink = get('amount');
let inverse = false;

function density(x,y) {
  const u = (x-429)/272, v = (y-310)/272;
  const r = u*u+v*v;
  if (r > 1) return .86 * Math.exp(-(((x-520)/250)**2 + ((y-582)/54)**2)*1.15);
  const light = -.56*u - .62*v + .55*Math.sqrt(1-r);
  return Math.max(.01,.91-.89*Math.max(0,light)-.26*Math.max(0,r-.6));
}

function draw() {
  const step = gap.valueAsNumber;
  ctx.fillStyle = inverse ? 'black' : 'white';
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle = inverse ? 'white' : 'black';
  let dots = 0;
  ctx.beginPath();
  for (let y=step/2; y<canvas.height; y+=step) {
    for (let x=step/2; x<canvas.width; x+=step) {
      const radius = step*.5*Math.sqrt(density(x,y)*ink.valueAsNumber/100);
      if (radius < .45) continue;
      ctx.moveTo(x+radius,y);
      ctx.arc(x,y,radius,0,Math.PI*2);
      dots++;
    }
  }
  ctx.fill();
  get('spacing').value = step;
  get('coverage').value = ink.value+'%';
  get('count').textContent = `${dots} dots`;
  get('invert').setAttribute('aria-pressed',String(inverse));
  get('settings').textContent = `${inverse ? 'White on black' : 'Black on white'} · ${step} pixel spacing · ${ink.value}% coverage`;
}
gap.oninput = ink.oninput = draw;
get('invert').onclick = () => { inverse = !inverse; draw(); };
get('defaults').onclick = () => {
  gap.value = gap.defaultValue;
  ink.value = ink.defaultValue;
  inverse = false;
  draw();
};
get('export').onclick = event => { event.currentTarget.href = canvas.toDataURL('image/png'); };
draw();

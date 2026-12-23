const preference = matchMedia('(prefers-color-scheme: dark)');
function applyMode() {
  const mode = new URLSearchParams(location.search).get('mode');
  document.documentElement.dataset.mode = ['dark', 'light'].includes(mode) ? mode : preference.matches ? 'dark' : 'light';
}
preference.addEventListener('change', applyMode);
applyMode();

const patterns = [
  ['L1 R1','L1 R2','R1 L2','L2 R3','R2 L3','L3 R4','R3 L4','L4 R5','R4 L5'],
  ['L1 R1','L1 R2','R1 L2','L2 L3','R2 R3','L3 R4','R3 L4','L4 R5','R4 L5'],
  ['L1 R1','L1 R5','R1 L2','L2 R2','R2 L3','L3 R3','R3 L4','L4 R4','R4 L5']
];
const buttons = [...document.querySelectorAll('nav button')];
const back = document.querySelector('#back');
const next = document.querySelector('#next');
const show = document.querySelector('#show');
const point = key => [key[0] === 'L' ? 105 : 225, 390 - Number(key[1])*50];
const locationName = key => (key[0] === 'L' ? 'left ' : 'right ') + key[1];
let pattern = 0, step = 0;
for (let row=1; row<=5; row++) {
  const y = point('L'+row)[1];
  document.querySelector('#holes').innerHTML += '<text x="16" y="'+y+'" text-anchor="middle" dominant-baseline="central" fill="#22221e">'+row+'</text>' + [105,225].map(x => '<circle cx="'+x+'" cy="'+y+'" r="11" fill="#22221e" stroke="#efeee8" stroke-width="3"/>').join('');
}
function draw() {
  const steps = patterns[pattern];
  const under = i => pattern === 2 ? i % 2 === 1 : pattern === 1 && [3,4].includes(i);
  document.querySelector('#laces').innerHTML = steps.slice(0,step+1).map((pass,i) => {
    const [a,b] = pass.split(' ');
    return '<path d="M'+point(a)+' L'+point(b)+'" stroke="'+(i===step?'#90361c':'#22221e')+'" stroke-dasharray="'+(under(i)?'4 12':'none')+'" stroke-width="8" stroke-linecap="round"/>';
  }).join('');
  const [from,to] = steps[step].split(' ').map(locationName);
  const start = pattern === 2 ? 'Lace row 1. Leave a short end on the left for the long diagonal.' : 'Centre the lace across row 1. Leave equal ends for crossing.';
  document.querySelector('#step').textContent = 'Step '+(step+1)+' of 9\n'+(step ? 'From '+from+', pass '+(under(step)?'underneath':'over the tongue')+' to '+to+'.' : start)+(step===8?' Tie at the ankle.':'');
  back.disabled = step === 0;
  next.disabled = step === 8;
  show.textContent = step === 8 ? 'Start over' : 'Show finished shoe';
  buttons.forEach((b,i) => b.setAttribute('aria-pressed',String(pattern===i)));
}
buttons.forEach((b,i) => b.onclick = () => { pattern=i; step=0; draw(); });
back.onclick = () => { step = Math.max(0, step - 1); draw(); };
next.onclick = () => { step = Math.min(patterns[pattern].length - 1, step + 1); draw(); };
show.onclick = () => { step = step === 8 ? 0 : 8; draw(); };
draw();

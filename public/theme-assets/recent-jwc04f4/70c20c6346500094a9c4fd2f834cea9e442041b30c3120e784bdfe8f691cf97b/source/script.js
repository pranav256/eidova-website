const preference = matchMedia('(prefers-color-scheme: dark)');
function applyMode() {
  const mode = new URLSearchParams(location.search).get('mode');
  document.documentElement.dataset.mode = ['dark', 'light'].includes(mode) ? mode : preference.matches ? 'dark' : 'light';
}
preference.addEventListener('change', applyMode);
applyMode();

const get = s => document.querySelector(s);
const meter = get('select');
const speed = get('#speed');
const play = get('#play');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const points = [[290,337,'Down'],[111,232,'In'],[497,201,'Out'],[316,77,'Up']];
let pattern, beat, timer, animation;
function place(x,y) {
  get('#tip').setAttribute('cx',x);
  get('#tip').setAttribute('cy',y);
  get('#rod').setAttribute('x2',x);
  get('#rod').setAttribute('y2',y);
}
function show(animate) {
  cancelAnimationFrame(animation);
  const [x,y,name] = pattern[beat];
  get('#counter').textContent = 'Beat '+(beat+1)+' of '+pattern.length;
  get('#gesture').textContent = name;
  if (!animate || reduced.matches) return place(x,y);
  const [fromX,fromY] = pattern[(beat+pattern.length-1)%pattern.length];
  const start = performance.now();
  const duration = 42000/Number(speed.value);
  function move(now) {
    const t = Math.min(1,Math.max(0,(now-start)/duration));
    const progress = t*t*(3-2*t);
    place(fromX+(x-fromX)*progress,fromY+(y-fromY)*progress-28*Math.sin(t*Math.PI));
    if (t<1) animation=requestAnimationFrame(move);
  }
  animation=requestAnimationFrame(move);
}
function advance() {
  beat=(beat+1)%pattern.length;
  show(true);
}
function pause() {
  clearInterval(timer);
  timer=null;
  play.textContent='Play';
  show(false);
}
function run() {
  clearInterval(timer);
  timer=setInterval(advance,60000/Number(speed.value));
  play.textContent='Pause';
}
function reset() {
  pattern=[points[0],...points.slice(5-Number(meter.value))];
  beat=0;
  get('#path').setAttribute('d','M'+pattern.map(([x,y]) => x+' '+y).join('L')+'Z');
  get('#marks').innerHTML = pattern.map(([x,y],i) => '<circle cx="'+x+'" cy="'+y+'" r="22" fill="#07080a" stroke="#d3d3d4" stroke-width="2"/><text x="'+(x-9)+'" y="'+(y-36)+'" fill="#f5f4f2" font-size="30">'+(i+1)+'</text>').join('');
  pause();
}
play.onclick=() => timer ? pause() : run();
get('#step').onclick=() => {pause(); advance();};
get('#reset').onclick=reset;
meter.onchange=reset;
speed.oninput=() => {
  get('output').textContent=speed.value+' beats per minute';
  if (timer) run();
};
document.addEventListener('visibilitychange',() => {if(document.hidden) pause();});
reset();

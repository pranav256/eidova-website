const scheme = matchMedia('(prefers-color-scheme: dark)');
function appearance() {
  const mode = new URLSearchParams(location.search).get('mode');
  document.documentElement.dataset.mode = ['dark','light'].includes(mode) ? mode : scheme.matches ? 'dark' : 'light';
}
scheme.addEventListener('change', appearance);
appearance();

const get = selector => document.querySelector(selector);
const angle = get('#angle');
const offset = get('#offset');
const run = get('#run');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let motor;
function position() {
  const radius = Number(offset.value);
  const radians = angle.value*Math.PI/180;
  const dy = Math.round(radius*Math.sin(radians));
  const cx = 260+radius;
  get('#cam').setAttribute('transform','rotate('+angle.value+' 260 475)');
  get('#disc').setAttribute('cx',cx);
  get('#disc').setAttribute('cy',475);
  get('#spoke').setAttribute('d','M260 475H'+(cx+55));
  get('#follower').setAttribute('transform','translate(0 '+(14+dy)+')');
  get('#pointer').setAttribute('transform','translate(0 '+(8+dy)+')');
  get('output').textContent=angle.value+'°';
  get('#travel').textContent = radius ? 'Lift '+(radius-dy)+' of '+2*radius+' units' : 'Centred axle. No lift.';
}
function stop() {
  clearInterval(motor);
  motor=null;
  run.textContent='Run';
}
function turn(degrees) {
  angle.value=(Number(angle.value)+degrees)%360;
  position();
}
run.onclick=() => {
  if (reduced.matches) { stop(); turn(45); return; }
  if (motor) return stop();
  run.textContent='Pause';
  motor=setInterval(() => turn(3),36);
};
get('#turn').onclick=() => { stop(); turn(90); };
angle.oninput=() => { stop(); position(); };
offset.onchange=() => { stop(); position(); };
get('#reset').onclick=() => { stop(); angle.value=0; offset.value=24; position(); };
document.addEventListener('visibilitychange',() => { if (document.hidden) stop(); });
reduced.addEventListener('change',() => { if (reduced.matches) stop(); });
position();

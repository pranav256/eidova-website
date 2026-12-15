const preference = matchMedia('(prefers-color-scheme: dark)');
function applyMode() {
  const mode = new URLSearchParams(location.search).get('mode');
  document.documentElement.dataset.mode = ['dark', 'light'].includes(mode) ? mode : preference.matches ? 'dark' : 'light';
}
preference.addEventListener('change', applyMode);
applyMode();

const find = s => document.querySelector(s);
const mode = find('select');
const play = find('#play');
const route = [1,4,0,2,3,1,0,4,2,0,3,1];
let bay, floor, delivered, caught, timer;
if (matchMedia('(prefers-reduced-motion: reduce)').matches) mode.value = 'step';
function draw(note='') {
  const done = delivered===route.length;
  const lane = route[delivered];
  find('#cart').style.left = (bay*20+10)+'%';
  find('#box').style.display = done?'none':'block';
  if (!done) {
    find('#box').style.left = (lane*20+10)+'%';
    find('#box').style.top = (12+floor*11)+'%';
  }
  find('#caught').textContent = caught;
  find('#remaining').textContent = route.length-delivered;
  find('#restart').hidden = !timer && !floor && !delivered && bay===2;
  const position = done ? 'Round over. You caught '+caught+' of 12.' : 'Parcel '+(lane+1)+' · Cart '+(bay+1)+' · Floors left '+(6-floor);
  find('#message').textContent = note+position;
  find('#floor').setAttribute('aria-label',position);
  find('#left').disabled = done || bay===0;
  find('#right').disabled = done || bay===4;
  play.textContent = done?'Play again':mode.value==='step'?'Next floor':timer?'Pause':delivered||floor?'Resume':'Start round';
}
function stop() {
  clearInterval(timer);
  timer = null;
}
function restart() {
  stop();
  bay = 2;
  floor = delivered = caught = 0;
  draw();
}
function advance() {
  floor++;
  if (floor<6) return draw();
  const hit = bay===route[delivered];
  if (hit) caught++;
  delivered++;
  floor=0;
  if (delivered===route.length) stop();
  draw(hit?'Caught! ':'Missed. ');
}
function move(direction) {
  if (delivered===route.length) return;
  bay = Math.max(0,Math.min(4,bay+direction));
  draw();
}
find('#left').onclick = () => move(-1);
find('#right').onclick = () => move(1);
document.addEventListener('keydown',event => {
  if (event.target===mode || event.altKey || event.metaKey || event.ctrlKey) return;
  if (event.key==='ArrowLeft' || event.key==='ArrowRight') {
    event.preventDefault();
    move(event.key==='ArrowLeft'?-1:1);
  }
});
play.onclick = () => {
  if (delivered===route.length) restart();
  if (mode.value==='step') return advance();
  if (timer) stop(); else timer=setInterval(advance,510);
  draw();
};
mode.onchange = () => {stop(); draw();};
document.addEventListener('visibilitychange',() => {if(document.hidden && timer) {stop(); draw();}});
find('#restart').onclick = restart;
restart();

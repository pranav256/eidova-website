const appearance = matchMedia('(prefers-color-scheme: dark)');
function applyMode(){
  const mode = new URLSearchParams(location.search).get('mode');
  document.body.dataset.mode = ['light', 'dark'].includes(mode) ? mode : appearance.matches ? 'dark' : 'light';
}
applyMode();
appearance.addEventListener('change',applyMode);

const readings = [1012,1017,1013,1013,1006,1009];
const degrees = value => (value-1010)*4.5;
const ticks = document.querySelector('#ticks');
for(let value=980; value<=1040; value++){
  const angle = degrees(value);
  const major = value%10===0;
  const label = major ? '<text transform="translate(0 -117) rotate('+(-angle)+')" dy="5">'+value+'</text>' : '';
  ticks.innerHTML += '<g transform="rotate('+angle+')"><path d="M0 -156V'+(major?-137:-147)+'" stroke="currentColor" style="color:#35454a" stroke-width="'+(major?3:1.5)+'"/>'+label+'</g>';
}
let index = 0, marked = null;
const [set,next] = document.querySelectorAll('button');
function render(){
  const now = readings[index], last = index===readings.length-1;
  document.querySelector('#needle').setAttribute('transform','rotate('+degrees(now)+')');
  const hand = document.querySelector('#marker');
  hand.style.display = marked===null?'none':'';
  hand.setAttribute('transform','rotate('+degrees(readings[marked]??now)+')');
  document.querySelector('#reading').textContent = String(index*3+6).padStart(2,'0')+':00 · '+now+' hPa';
  document.querySelector('#saved').textContent = marked===null?'Marker unset':'Marker at '+readings[marked]+' hPa';
  const change = now-readings[marked];
  document.querySelector('[role=status]').textContent = marked===null?'Mark the morning reading.' : marked===index?'Ready for the next reading.' : change===0?'Steady for three hours.':(change>0?'Up ':'Down ')+Math.abs(change)+' hPa in three hours.';
  next.textContent = last?'Start again':'Next reading';
  next.disabled = marked!==index;
  set.disabled = marked===index;
}
set.onclick = ()=>{ marked=index; render(); next.focus(); };
next.onclick = ()=>{
  index = (index+1)%readings.length;
  if(!index) marked=null;
  render();
  if(!set.disabled) set.focus();
};
render();

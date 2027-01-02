const appearance = matchMedia('(prefers-color-scheme: dark)');
function applyAppearance() {
  const mode = new URLSearchParams(location.search).get('mode');
  document.body.dataset.mode = ['light', 'dark'].includes(mode) ? mode : appearance.matches ? 'dark' : 'light';
}
applyAppearance();
appearance.addEventListener('change',applyAppearance);

const capacity = [5,14,29,52,84,126];
const volume = document.querySelector('#volume');
const depth = document.querySelector('input');
const old = document.querySelector('#old');
const button = document.querySelector('button');
const outline = 'M-255 -21C-244 -94 -144 -62 -118 -99S-24 -147 11 -112S115 -88 178 -108S305 -34 209 13S141 130 60 117S-14 159 -80 112S-290 50 -255 -21Z';
const scale = level => 'scale('+(level+1)/7+')';
document.querySelector('#curves').innerHTML = Array.from({length:12},(_,i)=>'<path d="'+outline+'" transform="'+scale(i+1)+'"/>').join('');
old.setAttribute('d',outline);
old.setAttribute('transform',scale(4));
document.querySelector('#shore').setAttribute('d',outline);
const share = v => Math.round(v/capacity.at(-1)*100)+'%';
document.querySelector('tbody').innerHTML = capacity.map((v,i)=>'<tr><td>'+(i+1)+' m</td><td>'+v+' million L</td><td>'+share(v)+'</td></tr>').join('');
function redraw(){
  const level = depth.valueAsNumber;
  const stored = capacity[level-1];
  depth.setAttribute('aria-valuetext',level+' m');
  document.querySelector('#shore').setAttribute('transform',scale(level));
  document.querySelector('h2').textContent = level+' m';
  volume.textContent = stored+' million litres · '+share(stored);
  const change = stored-capacity[3];
  document.querySelector('#difference').textContent = change===0?'At the old shore.':Math.abs(change)+' million litres '+(change>0?'above':'below')+' the old volume.';
  document.querySelectorAll('tbody tr').forEach((row,i)=>row.setAttribute('aria-current',i===level-1));
}
button.onclick = () => {
  const show = button.getAttribute('aria-pressed')==='false';
  old.style.display = show?'block':'none';
  button.setAttribute('aria-pressed',show);
  document.querySelector('figcaption').textContent = 'Solid line · Current shore'+(show?' / Dashed line · Old shore':'');
};
depth.oninput = redraw;
redraw();

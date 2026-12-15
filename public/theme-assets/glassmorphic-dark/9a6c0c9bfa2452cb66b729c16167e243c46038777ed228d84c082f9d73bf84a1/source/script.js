const get = id => document.getElementById(id);
const media = matchMedia('(prefers-color-scheme: dark)');
function appearance() { document.documentElement.dataset.mode=media.matches?'dark':'light'; }
media.onchange=appearance;
appearance();
const time = get('time');
const record = get('record');
const delays = [4,7.2,2.5];
function move() {
  get('cursor').setAttribute('transform',`translate(${time.valueAsNumber*75})`);
  get('seconds').value = time.valueAsNumber.toFixed(1)+' s';
  get('result').textContent = 'Place the marker where the first large wave begins.';
}
function load() {
  const delay = delays[record.selectedIndex];
  let path = 'M0 45';
  for(let x=2;x<=900;x+=2) {
    const seconds = x/75-delay;
    const amplitude = seconds<0 ? 1.3 : 37*Math.exp(-seconds/3);
    const y = 45+amplitude*(.64*Math.sin(x*2.36)+.36*Math.cos(x*.45));
    path+=`L${x} ${y.toFixed(2)}`;
  }
  get('wave').setAttribute('d',path);
  get('trace').setAttribute('aria-label',`Thunder starts at ${delay} seconds in this twelve-second trace.`);
  time.value=0;
  move();
}
time.oninput=move;
record.onchange=load;
get('clear').onclick=()=>{ time.value=0; move(); time.focus(); };
get('mark').onclick=()=>{
  const delay=delays[record.selectedIndex];
  const offset=Math.round((time.valueAsNumber-delay)*10);
  get('result').textContent = Math.abs(offset)<=2 ? `Good match. Thunder starts at ${delay} seconds. The storm is ${(delay*.343).toFixed(2)} km away.` : offset<0 ? 'Too early. Move right towards the burst.' : 'Too late. Move left to the start of the burst.';
};
load();

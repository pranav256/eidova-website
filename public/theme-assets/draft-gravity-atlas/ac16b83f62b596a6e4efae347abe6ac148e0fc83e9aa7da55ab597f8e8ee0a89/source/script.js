const get = id => document.getElementById(id);
const names = ['Earth','Mars','Moon'];
const gravity = [9.81,3.71,1.62];
const ground = ['M0 278L32 230L63 267L91 256L110 278H187L247 229L300 274V318H0Z','M0 278V232H47V246H64V265H103V278H213V243H253V226H300V318H0Z','M0 278Q45 230 99 278H189Q248 205 300 267V318H0Z'];
let land = [];
let height;
names.forEach((name,i) => {
  const pane = document.createElement('figure');
  pane.innerHTML = '<strong>'+name+'</strong><svg viewBox="0 0 300 318" aria-hidden="true"><path d="M0 278H300V318H0Z" fill="var(--stone)"/><path d="'+ground[i]+'" fill="var(--stone)"/><path d="M150 27V259" stroke="var(--stone)" stroke-width="3" stroke-dasharray="6 7"/><circle cx="150" cy="27" r="19" fill="var(--ball)" stroke="var(--white)" stroke-width="4"/></svg><figcaption></figcaption>';
  get('worlds').append(pane);
  const key = document.createElement('button');
  key.onclick = () => { get('time').value = Math.ceil(land[i]*100); compare(get('time').value/100); };
  get('landings').append(key);
});
function compare(t) {
  get('seconds').value = t.toFixed(2)+' s';
  gravity.forEach((g,i) => {
    const remaining = t >= land[i] ? 0 : Math.max(0,height-g*t*t/2);
    const pane = get('worlds').children[i];
    pane.querySelector('circle').setAttribute('cy',259-232*remaining/height);
    pane.querySelector('figcaption').textContent = remaining ? remaining.toFixed(2)+' m' : 'Landed';
  });
}
function heightChanged() {
  height = Number(get('height').value);
  get('metres').value = height+' m';
  land = gravity.map(g => Math.sqrt(2*height/g));
  get('time').max = Math.ceil(land[2]*100);
  get('time').value = 0;
  names.forEach((name,i) => get('landings').children[i].textContent = name+' landing '+land[i].toFixed(2)+' s');
  compare(0);
}
get('zero').onclick = () => { get('time').value = 0; compare(0); };
get('height').oninput = heightChanged;
get('time').oninput = () => compare(get('time').value/100);
heightChanged();
get('time').value = 100;
compare(1);

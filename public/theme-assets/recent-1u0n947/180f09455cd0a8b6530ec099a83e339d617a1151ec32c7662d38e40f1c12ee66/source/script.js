const cities = [...document.querySelectorAll('select')];
const offsets = [0,6,18,-10,11];
const ruler = document.querySelector('input');
const jump = document.querySelector('button');
const wrap = n => (n+48)%48;
function clock(n){return String(Math.floor(n/2)).padStart(2,'0')+(n%2?':30':':00');}
function render(){
  const time = ruler.valueAsNumber;
  const diff = offsets[cities[1].selectedIndex]-offsets[cities[0].selectedIndex];
  const open = t => t>=18 && t<34;
  const works = t => open(t) && open(wrap(t+diff));
  const first = Array.from({length:16},(_,i)=>18+i).find(works);
  document.querySelectorAll('section').forEach((panel,i)=>{
    const absolute = time+i*diff, local = wrap(absolute);
    panel.querySelector('.hour').setAttribute('transform','rotate('+local*15+')');
    panel.querySelector('.minute').setAttribute('transform','rotate('+(local%2)*180+')');
    panel.querySelector('p').textContent = clock(local);
    panel.querySelector('small').textContent = absolute<0?'Previous day':absolute>=48?'Next day':'Same day';
  });
  ruler.setAttribute('aria-valuetext',clock(time));
  document.querySelector('[role=status]').textContent = first===undefined?'No shared working hours.':works(time)?'Both offices are open.':'Outside shared hours.';
  jump.disabled = first===undefined;
  jump.onclick = () => { ruler.value = first; render(); };
}
cities.forEach(city=>city.onchange=render);
ruler.oninput = render;
render();

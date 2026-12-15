const scheme = matchMedia('(prefers-color-scheme: dark)');
function appearance() {
  const mode = new URLSearchParams(location.search).get('mode');
  document.documentElement.dataset.mode = ['dark','light'].includes(mode) ? mode : scheme.matches ? 'dark' : 'light';
}
scheme.addEventListener('change', appearance);
appearance();

const get = selector => document.querySelector(selector);
const lap=get('#lap');
const wear=get('#wear');
const loss=(i,stop)=> (i>=stop ? i-stop : i)*Number(wear.value)+(i+1===stop?180:0);
const time=stop=>Array.from({length:12},(_,i)=>loss(i,stop)).reduce((a,b)=>a+b,9000);
const seconds=n=>(n/10).toFixed(1)+' s';
function update(){
  const stop=Number(lap.value);
  const gap=time(stop)-time(13);
  get('#number').textContent=stop;
  get('.timing h2').textContent=gap===0?'Dead heat':seconds(Math.abs(gap))+(gap<0?' faster':' slower');
  get('#time').textContent='One stop '+seconds(time(stop))+' · No stop '+seconds(time(13));
  const list=get('ol');
  list.replaceChildren();
  for(let i=0;i<12;i++){
    const item=document.createElement('li');
    item.textContent=i+1;
    item.classList.toggle('stop',i+1===stop);
    item.style.setProperty('--loss',loss(i,stop)/54+'rem');
    item.setAttribute('aria-label','Lap '+(i+1)+', extra '+seconds(loss(i,stop)));
    list.append(item);
  }
}
lap.oninput=wear.onchange=update;
get('button').onclick=()=>{
  let best=1;
  for(let n=2;n<12;n++) if(time(n)<time(best)) best=n;
  lap.value=best;
  update();
};
update();

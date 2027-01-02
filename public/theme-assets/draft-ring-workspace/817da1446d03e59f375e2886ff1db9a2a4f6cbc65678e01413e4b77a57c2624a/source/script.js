const scheme = matchMedia('(prefers-color-scheme: dark)');
function appearance() {
  const mode = new URLSearchParams(location.search).get('mode');
  document.documentElement.dataset.mode = ['dark','light'].includes(mode) ? mode : scheme.matches ? 'dark' : 'light';
}
scheme.addEventListener('change', appearance);
appearance();

const get = selector => document.querySelector(selector);
const rpm=[100/3,45];
const switches=[...document.querySelectorAll('.switch')];
const settings=[0,1];
const fine=get('#fine');
get('#grooves').innerHTML=Array.from({length:26},(_,i)=>'<circle cx="188" cy="187" r="'+(62+i*3.8)+'"/>').join('');
function render(){
  const speed=rpm[settings[1]]*(1+Number(fine.value)/100);
  const ratio=speed/rpm[settings[0]];
  const pitch=12*Math.log2(ratio);
  const duration=Math.round(180/ratio);
  get('#label').textContent=settings[0]?'45':'33⅓';
  switches.forEach((group,i)=>[...group.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(settings[i]===j))));
  get('label b').textContent=fine.value+'%';
  const values=[speed.toFixed(2)+' rpm',(pitch>0?'+':'')+pitch.toFixed(2)+' semitones',Math.floor(duration/60)+':'+String(duration%60).padStart(2,'0')];
  document.querySelectorAll('dd').forEach((dd,i)=>dd.textContent=values[i]);
}
switches.forEach((group,i)=>[...group.children].forEach((button,j)=>button.onclick=()=>{settings[i]=j;render()}));
fine.oninput=render;
get('#match').onclick=()=>{settings[1]=settings[0];fine.value=0;render()};
render();

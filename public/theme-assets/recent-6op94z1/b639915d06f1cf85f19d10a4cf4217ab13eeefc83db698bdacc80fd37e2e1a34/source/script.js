const scheme = matchMedia('(prefers-color-scheme: dark)');
function appearance() {
  const mode = new URLSearchParams(location.search).get('mode');
  document.documentElement.dataset.mode = ['dark','light'].includes(mode) ? mode : scheme.matches ? 'dark' : 'light';
}
scheme.addEventListener('change', appearance);
appearance();

const get = selector => document.querySelector(selector);
const count=get('#count');
const notes=get('ol');
const estimate=get('output');
const statusLine=get('[role=status]');
function update(){
  const n=count.valueAsNumber;
  const valid=Number.isInteger(n)&&n>=10&&n<=40;
  estimate.classList.toggle('invalid',!valid);
  estimate.textContent=valid?'About '+(n+40)+'°F / '+Math.round((n+8)*5/9)+'°C':'Use a whole count from 10 to 40 to estimate the temperature.';
  get('#save').disabled=!valid||notes.children.length>=6;
  get('#clear').disabled=!notes.children.length;
  get('#tap').disabled=n>=40;
  get('header span').textContent='('+notes.children.length+')';
  statusLine.textContent=notes.children.length===6?'Notebook full. Clear your notes for a new set.':'';
}
count.oninput=update;
get('#tap').onclick=()=>{count.value=Number.isInteger(count.valueAsNumber)&&count.valueAsNumber>=0?count.valueAsNumber+1:1;update()};
get('#zero').onclick=()=>{count.value=0;update()};
get('#save').onclick=()=>{
  const item=document.createElement('li');
  item.textContent=count.value+' chirps · '+estimate.textContent;
  notes.append(item);
  update();
  if(notes.children.length<6) statusLine.textContent='Observation '+notes.children.length+' saved on this page.';
};
get('#clear').onclick=()=>{notes.replaceChildren();update();statusLine.textContent='Notes cleared.'};
update();

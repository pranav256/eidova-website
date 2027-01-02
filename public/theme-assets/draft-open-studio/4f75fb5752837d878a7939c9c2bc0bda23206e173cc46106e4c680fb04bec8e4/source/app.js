const scheme = matchMedia('(prefers-color-scheme: dark)');
function setAppearance() { const requested = new URLSearchParams(location.search).get('mode'); document.documentElement.dataset.mode = ['light','dark'].includes(requested) ? requested : scheme.matches ? 'dark' : 'light'; }
scheme.addEventListener('change', setAppearance); setAppearance();
const scale=document.querySelector('#scale'),record=document.querySelector('#record'),save=document.querySelector('#save');
const names=['Bottle','Pear','Cup'], heights=[32,16,8];
const hint=document.querySelector('#hint');
function draw(){
  document.querySelector('#pencil').setAttribute('transform',`translate(0 ${380-10*scale.valueAsNumber})`);
  document.querySelector('#value').textContent=scale.value;
  document.querySelector('#task').textContent=names[record.children.length]??'Height ratio';
  hint.textContent='';
}
scale.addEventListener('input',draw);
save.addEventListener('click',()=>{
  const i=record.children.length;
  if(scale.valueAsNumber!==heights[i]){hint.textContent=scale.valueAsNumber<heights[i]?'Move the line higher.':'Move the line lower.';return}
  const item=document.createElement('li');item.textContent=`${names[i]} · ${heights[i]} marks`;record.append(item);draw();
  if(i===2){
    scale.disabled=save.disabled=true;
    hint.textContent='4 to 2 to 1. The bottle is four cups tall.';
    document.querySelector('#reset').focus();
  }else scale.focus();
});
document.querySelector('#reset').addEventListener('click',()=>{record.replaceChildren();scale.disabled=save.disabled=false;scale.value=22;draw();scale.focus()});
draw();

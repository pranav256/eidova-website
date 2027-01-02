const digits=n=>String(n).padStart(4,'0');
const historyList=document.querySelector('ol');
let count=98;
function render(previous){
  const changed=[];
  const value=digits(count);
  document.querySelector('svg').setAttribute('aria-label','Counter reading '+value);
  document.querySelectorAll('svg g').forEach((wheel,i)=>{
    const current=Number(value[i]);
    wheel.querySelectorAll('text').forEach((t,j)=>t.textContent=(current+j+9)%10);
    const moved=previous!==undefined&&digits(previous)[i]!==value[i];
    wheel.classList.toggle('turned',moved);
    if(moved)changed.push(['thousands','hundreds','tens','ones'][i]);
  });
  const detail=changed.length?'Moved '+changed.join(', ')+'.':'Ready to count.';
  document.querySelector('output').value=value+' · '+(previous>count?'Counter wrapped. ':'')+detail;
}
function add(step){
  const previous=count;
  count=(count+step)%10000;
  const item=document.createElement('li');
  item.textContent=digits(previous)+' + '+step+' → '+digits(count);
  historyList.prepend(item);
  if(historyList.children.length>3)historyList.lastChild.remove();
  render(previous);
}
function set(value){count=value;historyList.replaceChildren();render()}
document.querySelector('#one').onclick=()=>add(1);
document.querySelector('#ten').onclick=()=>add(10);
document.querySelector('#last').onclick=()=>set(9999);
document.querySelector('#reset').onclick=()=>set(98);
render();

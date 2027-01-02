const points=[[208,110],[544,133],[150,330],[612,338]],targets=[2,0,3,1];
const buttons=[...document.querySelectorAll('.letters button')];
const swap=document.querySelector('#swap'),next=document.querySelector('#next'),message=document.querySelector('output');
let pair=0,late=false;
function draw(){
  document.querySelector('#set').textContent='Pair '+(pair+1)+' of 4';
  document.querySelector('figcaption').textContent=late?'Second plate · 23:00':'First plate · 22:00';
  swap.textContent=late?'Show first plate':'Show second plate';
  const list=document.querySelector('ul');list.replaceChildren();
  document.querySelectorAll('.field').forEach((field,i)=>{
    const [x,y]=points[(i+pair)%4];
    const shift=i===targets[pair]?19:-19;
    field.setAttribute('transform','translate('+x+' '+y+')');
    field.querySelector('.point').setAttribute('cx',late?shift:-19);
    const row=document.createElement('li');
    row.textContent=buttons[i].textContent+' · ('+(x-19)+', '+y+') → ('+(x+shift)+', '+y+')';list.append(row);
  });
}
function start(){
  late=false;next.disabled=true;draw();
  message.value='Compare the light inside each ring.';
  buttons.forEach(b=>b.setAttribute('aria-pressed','false'));
}
swap.onclick=()=>{late=!late;draw()};
buttons.forEach((button,i)=>button.onclick=()=>{
  buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  next.disabled=i!==targets[pair];
  message.value=button.textContent+(next.disabled?' stayed still. Try another ring.':' moved 38 units to the right. You found the asteroid.');
});
next.onclick=()=>{pair=(pair+1)%4;start();next.textContent=pair===3?'Start again':'Next pair';swap.focus()};
start();

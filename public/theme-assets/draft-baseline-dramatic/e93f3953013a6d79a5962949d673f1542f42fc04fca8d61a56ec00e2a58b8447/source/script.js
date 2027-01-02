const jumps = [
  ['Steady flight','Stable skis throughout. A short wobble follows the landing.',17,18,18.5,19],
  ['Late recovery','One ski dips in flight. The jumper recovers with a clean telemark landing.',16,16,17,17.5],
  ['Clean finish','Quiet arms, level skis and a controlled glide through the outrun.',19,19,19,19]
];
const buttons = [...document.querySelectorAll('nav button')];
const score = document.querySelector('#score');
const output = document.querySelector('output');
const list = document.querySelector('ol');
let active = 0;
function hide(){
  list.replaceChildren();
  output.textContent='Enter your mark in half points.';
}
function choose(i){
  active=i;
  buttons.forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)));
  document.querySelector('#jump').textContent=jumps[i][0];
  document.querySelector('#observation').textContent=jumps[i][1];
  hide();
}
buttons.forEach((b,i)=>b.onclick=()=>choose(i));
score.oninput=hide;
document.querySelector('form').onsubmit=event=>{
  event.preventDefault();
  if(!score.reportValidity())return;
  const marks=[...jumps[active].slice(2),score.valueAsNumber];
  const low=marks.indexOf(Math.min(...marks));
  const high=marks.lastIndexOf(Math.max(...marks));
  let total=0;
  list.replaceChildren(...marks.map((mark,i)=>{
    const li=document.createElement('li');
    const dropped=i===low||i===high;
    if(!dropped)total+=mark;
    li.textContent=`${i===4?'You':'Judge '+(i+1)} · ${mark.toFixed(1)} · ${dropped?'Dropped':'Counts'}`;
    li.classList.toggle('counts',!dropped);
    return li;
  }));
  const counted=marks.filter((mark,i)=>i!==low&&i!==high);
  output.textContent=`${counted.map(mark=>mark.toFixed(1)).join(' + ')} = ${total.toFixed(1)} / 60 style points`;
};
choose(0);

const platform=document.querySelector('select');
const lift=document.querySelector('input');
const doors=[...document.querySelectorAll('.doors button')];
let door=0;
function target(){return [[25,8],[72,52],[45,75]][platform.selectedIndex][Number(lift.checked)]}
function update(){
  const end=target(), delta=end-door*20;
  doors.forEach((button,i)=>button.setAttribute('aria-pressed',i===door));
  const x=80+door*160;
  document.querySelector('#active').setAttribute('x',x);
  document.querySelector('#exit').setAttribute('cx',80+end*8);
  document.querySelector('#walk').setAttribute('d','M'+x+' 120V169H'+(80+end*8));
  document.querySelector('output').textContent='Door '+doors[door].textContent+' · '+Math.abs(delta)+' m '+(delta<0?'left':'right')+' to the '+(lift.checked?'lift':'stairs');
}
doors.forEach((button,i)=>button.onclick=()=>{door=i;update()});
platform.onchange=lift.onchange=update;
document.querySelector('#best').onclick=()=>{door=Math.round(target()/20);update()};
update();

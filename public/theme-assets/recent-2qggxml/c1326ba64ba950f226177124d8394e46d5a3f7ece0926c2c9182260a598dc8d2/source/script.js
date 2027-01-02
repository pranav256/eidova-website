const glass = document.querySelector('select');
const tilt = document.querySelector('input');
const buttons = document.querySelectorAll('button');
let band = 0;
function trace(){
  const angle = tilt.valueAsNumber;
  const spread = glass.selectedIndex?31:17;
  const y = 150+326*Math.tan(angle*Math.PI/180);
  document.querySelector('#entry').setAttribute('d','M24 '+y+'L349 150');
  document.querySelectorAll('.ray').forEach((ray,i)=>{
    const exitY = 130-angle*1.7+i*spread*.12;
    const exitX = 422+(exitY-24)*153/265;
    ray.setAttribute('d','M349 150L'+exitX+' '+exitY+'L926 '+(107-angle*4+i*spread));
    ray.style.opacity = band===0 || i===band-1 ? '1' : '.08';
  });
  buttons.forEach((button,i)=>button.setAttribute('aria-pressed',i===band));
  tilt.setAttribute('aria-valuetext',angle+' degrees');
  document.querySelector('[role=status]').textContent = buttons[band].textContent+' · '+glass.value+' glass · '+angle+'° tilt · '+(glass.selectedIndex?'Wider':'Narrower')+' spread';
}
buttons.forEach((button,i)=>button.onclick=()=>{band=i;trace();});
glass.onchange = trace;
tilt.oninput = trace;
trace();

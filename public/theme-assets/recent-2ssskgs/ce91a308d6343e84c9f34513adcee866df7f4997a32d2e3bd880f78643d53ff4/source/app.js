const [lengthControl,turns] = document.querySelectorAll('input');
const [size,count] = document.querySelectorAll('label output');
const palette = document.querySelector('select'), trim = document.querySelector('button');
const trimStatus=document.querySelector('#trim-status');
const threads = [['#c53171','#f7896a','#912447'],['#363d83','#ad86db','#31294b'],['#157456','#eba942','#194536']];
let trimmed = false;
function wind(){
  const cm = lengthControl.valueAsNumber, loops = turns.valueAsNumber;
  const [main,accent,tie] = threads[palette.selectedIndex];
  size.value = cm+' cm';
  count.value = loops;
  document.querySelector('#ends').textContent = 2*loops+' ends';
  document.querySelector('#length-summary').textContent = cm+' cm winding length · '+loops+' turns';
  document.querySelector('#yarn').value = ((2*cm*loops+40)/100).toFixed(2)+' m';
  document.querySelector('svg').style.setProperty('--tie',tie);
  const paths = [];
  for(let i=0;i<loops*2;i++){
    const t = i/(loops*2-1)*2-1;
    const spread = t*(55+loops*1.8);
    const bottom = 150+cm*12+(trimmed?-12:Math.sin(i*5)*13);
    const path = 'M200 80C'+(200+65*t)+' 80 '+(200+35*t)+' 112 '+(200+27*t)+' 138S'+(200+spread*.7)+' '+(bottom-55)+' '+(200+spread)+' '+bottom;
    paths.push('<path d="'+path+'" stroke="'+(i%7<3?accent:main)+'" stroke-width="10"/><path d="'+path+'" stroke="#fff4" stroke-width="3" stroke-dasharray="2 4"/>');
  }
  document.querySelector('#fringe').innerHTML = paths.join('');
  trim.textContent = trimmed?'Undo trim':'Trim ends';
  trim.setAttribute('aria-pressed',String(trimmed));
  trimStatus.textContent=trimmed?'Fringe trimmed evenly.':'Loose fringe preview.';
}
lengthControl.oninput = turns.oninput = palette.onchange = wind;
trim.onclick = ()=>{ trimmed=!trimmed; wind(); };
wind();

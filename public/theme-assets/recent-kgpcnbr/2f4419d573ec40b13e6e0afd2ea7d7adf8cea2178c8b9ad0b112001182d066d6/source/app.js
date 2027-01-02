let farSide = false, swapped = false;
function frame(){
  const left = farSide===swapped ? 'Mira' : 'Sol';
  const names = [left,left==='Mira'?'Sol':'Mira'];
  document.querySelectorAll('figcaption span').forEach((label,i)=>{
    label.textContent = names[i];
    document.querySelector('#'+names[i].toLowerCase()).setAttribute('transform',i?'translate(663 32) scale(-1 1)':'translate(217 32)');
  });
  document.querySelector('#camera').setAttribute('transform',farSide?'rotate(180 125 66)':'rotate(0)');
  document.querySelectorAll('aside text,aside circle').forEach(el=>el.setAttribute('transform',swapped?(el.getAttribute(el.tagName==='text'?'x':'cx')==='50'?'translate(150)':'translate(-150)'):'translate(0)'));
  document.querySelector('[role=status]').textContent = (farSide?'Far side':'Near side')+' · '+left+' is on screen left.';
}
const [cross,swap] = document.querySelectorAll('button');
cross.onclick = ()=>{ farSide=!farSide; frame(); };
swap.onclick = ()=>{ swapped=!swapped; frame(); };
frame();

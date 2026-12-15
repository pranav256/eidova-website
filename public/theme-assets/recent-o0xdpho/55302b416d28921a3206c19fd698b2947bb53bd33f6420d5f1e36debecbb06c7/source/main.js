const range=document.querySelector('input');
function draw(){
 const degree=range.valueAsNumber;
 document.querySelector('#plate').removeAttribute('transform-origin');
 document.querySelector('#plate').setAttribute('transform','rotate('+degree+' 260 190)');
 document.querySelector('output').value=(degree>0?'+':'')+degree+'°';
 range.setAttribute('aria-valuetext','Ink plate rotated '+degree+' degrees');
 document.querySelector('[role=status]').textContent=degree===0?'The plates line up.':Math.abs(degree)<5?'A small angle makes a wide, slow-moving moiré band.':'Larger angles tighten the bands.';
}
range.oninput=draw;
document.querySelector('#reset').onclick=()=>{range.value=0;draw();range.focus()};draw();

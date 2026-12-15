const buttons=[...document.querySelectorAll('#widths button')],head=document.querySelector('#head');
let brim=buttons[1];
function update(){
  const cm=Number(head.value),size=['S','M','L','XL'][Math.floor((cm-52)/3)];
  for(const b of buttons)b.setAttribute('aria-pressed',String(b===brim));
  document.querySelector('#rim').setAttribute('rx',215+Number(brim.value)*15);
  document.querySelector('#caption').textContent=brim.textContent+' brim · '+brim.value+' cm';
  head.setAttribute('aria-valuetext',cm+' centimetres');
  document.querySelector('#fit').textContent=`${cm} cm · Size ${size} · ${brim.textContent}`;
}
buttons.forEach(b=>b.addEventListener('click',()=>{brim=b;update()}));head.addEventListener('input',update);update();

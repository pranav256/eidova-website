let across=false,weights=1;
const more=document.querySelector('#more'),less=document.querySelector('#less');
function draw(){
  const bend=weights*(across?3:1);
  const curve=units=>'M115 144Q470 '+(144+units*16)+' 825 144';
  for(const part of document.querySelectorAll('#strip,#edge')) part.setAttribute('d',curve(bend));
  document.querySelector('#other').setAttribute('d',curve(weights*(across?1:3)));
  document.querySelector('#mass').setAttribute('transform','translate(408 '+(134+bend*8)+')');
  document.querySelectorAll('#mass g').forEach((item,i)=>item.style.display=i<weights?'':'none');
  document.querySelector('#grain').setAttribute('patternTransform',across?'rotate(90)':'rotate(0)');
  const cut=across?'Across the grain':'Along the grain';
  document.querySelector('b').textContent=cut;
  document.querySelector('span').textContent=weights+(weights===1?' weight':' weights');
  document.querySelector('output').value=cut+' · '+bend+(bend===1?' unit':' units')+' of bend';
  more.disabled=weights===4;less.disabled=weights===0;
}
more.onclick=()=>{weights++;draw()};less.onclick=()=>{weights--;draw()};
document.querySelector('#turn').onclick=()=>{across=!across;draw()};
draw();

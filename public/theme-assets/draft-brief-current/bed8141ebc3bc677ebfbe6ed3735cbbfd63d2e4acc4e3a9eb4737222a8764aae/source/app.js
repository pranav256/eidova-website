const q=id=>document.getElementById(id),buttons=[...document.querySelectorAll('#plants button')];
const samples=[['#ac452f','#d88365','Madder roots give a brick red on wool and a softer clay tone on linen.'],['#233e6f','#5384a9','Indigo leaves supply the blue. The linen sample has the lighter finish.'],['#c9991a','#ead47c','Weld gives a golden yellow on wool and a pale straw yellow on linen.']];
let dye=0;
function show(id,index,plant,fabric){
  const frame=q(id),name=buttons[plant].textContent+' · '+q('fibre').options[fabric].text;
  frame.querySelector('.cloth').setAttribute('fill',samples[plant][fabric]);
  q('threads'+index).setAttribute('patternTransform',fabric?'scale(.65)':'rotate(25) scale(1.5)');
  frame.querySelector('figcaption').textContent=(index?'Pinned · ':'')+name;
  return name;
}
function render(){
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(dye===i)));
  show('live',0,dye,q('fibre').selectedIndex);q('note').textContent=samples[dye][2];
}
buttons.forEach((b,i)=>b.addEventListener('click',()=>{dye=i;render()}));
q('fibre').addEventListener('change',render);
q('keep').addEventListener('click',()=>{
  q('feedback').textContent='Pinned '+show('pin',1,dye,q('fibre').selectedIndex);
  q('clear').hidden=q('pin').hidden=false;q('keep').textContent='Replace pin';
});
q('clear').addEventListener('click',()=>{q('clear').hidden=q('pin').hidden=true;q('feedback').textContent='Pin removed.';q('keep').textContent='Pin swatch';q('keep').focus()});render();

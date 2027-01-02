const reach=[[1,2,4],[2,3,6],[1,4,5],[4,5,6]];
const selected=new Set();
const plots=[...document.querySelectorAll('.plots button')],output=document.querySelector('output');
function draw(){
  const covered=new Set([...selected].flatMap(i=>reach[i]));
  const open=[1,2,3,4,5,6].filter(n=>!covered.has(n));
  document.querySelectorAll('.home').forEach((el,i)=>el.classList.toggle('covered',covered.has(i+1)));
  document.querySelectorAll('.site').forEach((el,i)=>el.classList.toggle('planted',selected.has(i)));
  plots.forEach((el,i)=>el.setAttribute('aria-pressed',selected.has(i)));
  output.value=open.length?covered.size+' of 6 shaded. Still in sun: '+open.join(', '):'All six homes have shade!';
}
plots.forEach((el,i)=>el.onclick=()=>{
  if(selected.has(i))selected.delete(i);
  else if(selected.size<2)selected.add(i);
  else {output.value='Both trees are planted. Remove one to try a different corner.';return}
  draw();
});
document.querySelector('#reset').onclick=()=>{selected.clear();draw()};
draw();

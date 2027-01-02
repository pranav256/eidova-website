const phase=document.querySelector('#phase'),level=document.querySelector('#level');
function draw(){
  const angle=phase.valueAsNumber*Math.PI/180, strength=level.valueAsNumber/100;
  const lines=['','',''];
  for(let x=0;x<=720;x+=2){
    const t=x*Math.PI/90;
    const a=Math.sin(t),b=strength*Math.sin(t+angle);
    [42-30*a,119-30*b,216-30*(a+b)].forEach((y,i)=>{lines[i]+=`${x?'L':'M'}${x} ${y.toFixed(2)}`});
  }
  ['#first','#second','#sum'].forEach((id,i)=>document.querySelector(id).setAttribute('d',lines[i]));
  const peak=Math.round(100*Math.hypot(1+strength*Math.cos(angle),strength*Math.sin(angle)));
  document.querySelector('#degrees').textContent=phase.value+'°';
  document.querySelector('#percent').textContent=level.value+'%';
  document.querySelector('#result').textContent=peak?`Combined peak ${peak}% of the first wave.`:'Silence. The waves cancel.';
}
for(const range of [phase,level])range.addEventListener('input',draw);
document.querySelector('#half').addEventListener('click',()=>{phase.value=180;draw()});
document.querySelector('#reset').addEventListener('click',()=>{phase.value=60;level.value=75;draw()});
draw();

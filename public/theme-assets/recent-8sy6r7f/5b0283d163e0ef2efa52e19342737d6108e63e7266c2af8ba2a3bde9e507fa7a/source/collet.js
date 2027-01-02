const groups=[...document.querySelectorAll('svg > g')];
const keys=[...document.querySelectorAll('button')];
const gap=document.querySelector('input');
const notes=['The polished cone guides the thin graphite stick onto the paper.','A crosshatched sleeve gives damp fingers something to hold.','The long hollow barrel stores spare leads behind a spring clutch.','Pressing the cap opens the clutch. The jaws catch the lead again when you let go.'];
function separate(){
  groups.forEach((g,i)=>g.setAttribute('transform','translate('+((i-1.5)*gap.value)+' 0)'));
  document.querySelector('output').value=gap.value+'%';
}
function inspect(i){
  keys.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
  groups.forEach((g,j)=>g.setAttribute('opacity',i===j?1:.55));
  document.querySelector('[role=status]').textContent=notes[i];
}
keys.forEach((b,i)=>b.onclick=()=>{gap.value=100;separate();inspect(i)});
gap.oninput=separate;
separate();inspect(2);

const options = Array.from(document.querySelectorAll('#flowers button'));
const clues = [['Turn 90° clockwise',1],['Fly 180° from the sun',2],['Turn 90° counterclockwise',3]];
const next = document.querySelector('#next');
const reply = document.querySelector('#reply');
let round = 0;
function show(){
  const [clue,target] = clues[round];
  document.querySelector('#round').textContent = `Dance ${round+1} of 3`;
  document.querySelector('#clue').textContent = clue;
  document.querySelector('#bee').setAttribute('transform',`translate(250 228) rotate(${90*target})`);
  reply.textContent = 'Start at the sun above the hive.';
  for(const option of options)option.disabled=false;
  next.hidden = true;
}
options.forEach((option,i)=>option.addEventListener('click',()=>{
  if(i!==clues[round][1]){
    reply.textContent='Try again. Each quarter turn is 90°.';
    return;
  }
  reply.textContent=option.textContent+' is right.';
  for(const button of options)button.disabled=true;
  next.hidden=false;
  next.textContent=round===2?'Play again':'Next dance';
  next.focus();
}));
next.addEventListener('click',()=>{round=(round+1)%clues.length;show();options[0].focus()});
show();

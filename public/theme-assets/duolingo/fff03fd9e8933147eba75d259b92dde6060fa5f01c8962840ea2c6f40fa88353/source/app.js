const rounds=[
  ['kiwi','Tiny black seeds circle a pale centre.','Look for a small fruit with fuzzy brown skin.','A kiwi has a ring of tiny seeds.'],
  ['melon','A red wedge has a thick green rim.','Look for a large fruit with a striped rind.','The green rind protects the juicy watermelon.'],
  ['avocado','One round pit fills the lower half.','Find the green fruit with a narrow top.','The avocado has one large seed.'],
  ['orange','Thin white lines separate eight juicy segments.','The skin is the colour of the segments.','An orange comes apart in segments.']
];
const choices=[...document.querySelectorAll('#choices button')];
const explain=document.querySelector('#explain'),next=document.querySelector('#next');
let index=0;
function progress(count){
  document.querySelector('progress').value=count;
  document.querySelector('#score').textContent=`${count} of 4`;
}
function show(){
  for(const [id] of rounds)document.getElementById(id).toggleAttribute('hidden',id!==rounds[index][0]);
  document.querySelector('#clue').textContent=rounds[index][1];
  for(const button of choices){button.disabled=false;delete button.dataset.state}
  explain.textContent='Choose one of the four fruits.';
  next.hidden=true;
  progress(index);
}
for(const button of choices)button.addEventListener('click',()=>{
  const [answer,,hint,fact]=rounds[index];
  for(const other of choices)delete other.dataset.state;
  if(answer!==button.value){
    button.dataset.state='miss';explain.textContent='Try again. '+hint;return;
  }
  button.dataset.state='hit';
  for(const other of choices)other.disabled=true;
  progress(index+1);
  const last=index===rounds.length-1;
  explain.textContent=(last?'All four matched! ':'You got it! ')+fact;
  next.textContent=last?'Play again':'Next slice';next.hidden=false;next.focus();
});
next.addEventListener('click',()=>{index=(index+1)%rounds.length;show();choices[0].focus()});
show();

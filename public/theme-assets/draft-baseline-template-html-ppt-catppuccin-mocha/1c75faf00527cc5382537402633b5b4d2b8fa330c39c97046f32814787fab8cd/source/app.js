const selected=new Set();
const lower=document.querySelector('#lower');
const plan=document.querySelector('#selection');
const berths=[];
function render(){
  for(const b of berths){
    const chosen=selected.has(b.value);
    b.setAttribute('aria-pressed',String(chosen));
    b.disabled=(lower.checked&&b.value.endsWith('2'))||(!chosen&&selected.size===2);
  }
  const [first,second]=selected;
  plan.textContent=!first?'No bunks chosen.':!second?`Bunk ${first} selected. Choose another for a companion.`:`${first} + ${second} · ${first[0]===second[0]?'Sharing a cabin':'Separate cabins'}. Select a bunk again to remove it.`;
}
for(const cabin of ['A','B','C']){
  const room=document.createElement('article');
  const title=document.createElement('h2');title.textContent='Cabin '+cabin;room.append(title);
  for(const level of [2,1]){
    const button=document.createElement('button');
    button.value=cabin+level;
    button.textContent=button.value+(level===2?' Upper':' Lower');
    button.addEventListener('click',()=>{if(!selected.delete(button.value))selected.add(button.value);render()});
    room.append(button);berths.push(button);
  }
  document.querySelector('#car').append(room);
}
lower.addEventListener('change',()=>{if(lower.checked)for(const name of selected)if(name.endsWith('2'))selected.delete(name);render()});
document.querySelector('#clear').addEventListener('click',()=>{selected.clear();render()});
render();

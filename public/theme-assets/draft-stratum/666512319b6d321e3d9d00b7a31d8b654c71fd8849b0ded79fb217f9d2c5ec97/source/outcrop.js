const events=[...document.querySelectorAll('#events button')];
const undo=document.querySelector('#undo'),check=document.querySelector('#check'),clear=document.querySelector('#clear');
const answer=[3,0,2,1],chosen=[];
function show(){
  events.forEach((b,i)=>b.disabled=chosen.includes(i));
  document.querySelector('ol').replaceChildren(...answer.map((_,i)=>{
    const li=document.createElement('li');li.textContent=events[chosen[i]]?.textContent||'Open';return li;
  }));
  document.querySelector('output').value=chosen.length+' of 4 placed';
  undo.disabled=clear.disabled=!chosen.length;
  check.disabled=chosen.length!==4;
}
events.forEach((b,i)=>b.onclick=()=>{chosen.push(i);show();(events.find(x=>!x.disabled)||check).focus()});
undo.onclick=()=>{const last=chosen.pop();show();events[last].focus()};
clear.onclick=()=>{chosen.length=0;show();events[0].focus()};
check.onclick=()=>{
  const wrong=answer.findIndex((v,i)=>chosen[i]!==v);
  document.querySelector('output').value=wrong===-1?'Correct. The vein cut two layers before limestone covered it.':['Start with the bottom layer.','The clay was already there when the vein formed.','The vein stops below the cap.'][wrong];
};
show();

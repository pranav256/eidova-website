const input=document.querySelector('input');
const markers=Array.from({length:9},()=>{
  const bar=document.createElement('div');
  bar.setAttribute('role','img');
  bar.append(document.createElement('span'),document.createElement('i'));
  document.querySelector('.bars').append(bar);return bar;
});
function update(){
  const trips=[16,24,11,18,21,19,13,22,Number(input.value)];
  trips.forEach((v,i)=>{
    markers[i].firstChild.textContent=v;
    markers[i].lastChild.style.height=(v/60*80)+'%';
    markers[i].setAttribute('aria-label',`Trip ${i+1}: ${v} minutes`);
  });
  const ordered=trips.slice().sort((a,b)=>a-b),total=trips.reduce((a,b)=>a+b,0);
  const mean=total/9,mid=ordered[4],values=document.querySelectorAll('strong');
  document.querySelector('#time').textContent=input.value+' min';
  values[0].textContent=mean.toFixed(1)+' min';values[1].textContent=mid+' min';
  document.querySelector('#gap').textContent='Difference of '+Math.abs(mean-mid).toFixed(1)+' min';
  const middle=document.createElement('u');middle.textContent=mid;
  document.querySelector('#order').replaceChildren('Sorted times in minutes · '+ordered.slice(0,4).join(', ')+', ',middle,', '+ordered.slice(5).join(', '));
  document.querySelector('#sum').textContent=total+' minutes divided by 9 gives the mean. The fifth time in the sorted row is the median.';
}
input.oninput=update;
document.querySelector('button').onclick=()=>{input.value=32;update();input.focus()};
update();

const slider=document.querySelector('input');
function update(){
 const seconds=slider.valueAsNumber,count=Math.floor(seconds*5/4),span=960*.8/seconds;
 const peaks=Array.from({length:count},(_,i)=>{
  const x=(i+.5)*span;
  return 'H'+(x-7)+' Q'+(x-3)+' 190 '+x+' 54 Q'+(x+2)+' 190 '+(x+7)+' 190';
 }).join(' ');
 document.querySelector('svg path[stroke-width="3"]').setAttribute('d','M0 190 '+peaks+' H960');
 document.querySelector('output').value=seconds+' s · '+count+' distinct peaks';
 document.querySelector('#count').textContent=String(count).padStart(2,'0');
 document.querySelector('[role=status]').textContent='The simulated signal shows '+count+' peaks in '+seconds+' seconds.';
 slider.setAttribute('aria-valuetext',seconds+' seconds, '+count+' peaks');
}
slider.oninput=update;update();

const appearance = matchMedia('(prefers-color-scheme: dark)');
function applyMode(){ document.body.dataset.mode = appearance.matches ? 'dark' : 'light'; }
applyMode();
appearance.addEventListener('change',applyMode);

const [left,right,reset] = document.querySelectorAll('button');
const shoots = ['left','right'].map(side=>[...document.querySelectorAll('#'+side+' use')]);
const remaining = shoots.map(group=>group.length);
function update(){
  shoots.forEach((group,i)=>{
    group.forEach((leaf,k)=>leaf.style.display=k<remaining[i]?'':'none');
    [left,right][i].disabled = !remaining[i];
  });
  document.querySelector('[role=status]').textContent = remaining.some(Boolean)
    ? 'Left side: '+remaining[0]+' · Right side: '+remaining[1]
    : 'All done. The crown fits the circle.';
}
[left,right].forEach((button,i)=>button.onclick=()=>{
  remaining[i]--;
  update();
  if(button.disabled) (remaining[1-i]?[right,left][i]:reset).focus();
});
reset.onclick=()=>{
  shoots.forEach((group,i)=>remaining[i]=group.length);
  update();
  left.focus();
};
update();

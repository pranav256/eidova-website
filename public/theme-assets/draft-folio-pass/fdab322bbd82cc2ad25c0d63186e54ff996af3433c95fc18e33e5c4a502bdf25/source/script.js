const checks=[...document.querySelectorAll('input[type=checkbox]')];
const groups=document.querySelector('#groups');
function update(){
  const selected=checks.filter(c=>c.checked);
  const temperatures=[...new Set(selected.map(c=>c.dataset.group))].sort();
  document.querySelector('#count').textContent=selected.length?`${selected.length} ${selected.length===1?'piece':'pieces'}`:'Nothing selected';
  groups.replaceChildren(...temperatures.map(temperature=>{
    const items=selected.filter(c=>c.dataset.group===temperature);
    const line=document.createElement('section');
    const title=document.createElement('h3');
    title.textContent=`${temperature}° · ${items.length} ${items.length===1?'piece':'pieces'}`;
    line.append(title);
    for(const item of items){
      const piece=document.createElement('p');
      piece.textContent=item.nextElementSibling.textContent.trim();
      line.append(piece);
    }
    return line;
  }));
  document.querySelector('#tip').textContent=selected.length?'Keep wool separate. Follow the cycle on each label.':'Check the care label before choosing a cycle.';
  document.querySelector('#print').disabled=!selected.length;
}
checks.forEach(c=>c.addEventListener('change',update));
document.querySelector('#reset').onclick=()=>{checks.forEach(c=>c.checked=false);update()};
document.querySelector('#print').onclick=()=>window.print();
update();

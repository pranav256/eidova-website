const rail = [{name:'Wool overcoat',number:8},null,null,null];
const add = document.querySelector('#add'), take = document.querySelector('#take');
const coat = document.querySelector('select');
let serial = 8, active = 0;
const hooks = rail.map((_,i)=>{
  const button = document.createElement('button');
  button.onclick = ()=>{ active=i; show(); };
  document.querySelector('#hooks').append(button);
  return button;
});
function show(){
  const free = rail.filter(item=>!item).length;
  document.querySelector('[role=status]').textContent = free ? free+' of 4 hooks free' : 'All hooks full. Return a coat first.';
  add.disabled = !free;
  hooks.forEach((hook,i)=>{
    const item = rail[i];
    hook.disabled = !item;
    hook.setAttribute('aria-pressed',String(i===active));
    hook.innerHTML = '<svg viewBox="0 0 64 80" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M26 10A6 6 0 1 1 32 16V20L4 34H60L32 20"/>'+(item?'<path fill="#a9bec0" d="M22 22L32 29L42 22L57 32L63 66L52 68L46 45L49 78H15L18 45L12 68L1 66L7 32Z"/><path d="M22 23L32 42L42 23M32 42V78" fill="none" stroke="#111113"/>':'')+'</svg>';
    hook.append('Hook '+(i+1)+' · '+(item?'No. '+item.number:'Free'));
  });
  const current = rail[active];
  document.querySelector('strong').textContent = current ? String(current.number).padStart(3,'0') : '—';
  document.querySelector('#stub').textContent = current ? 'Hook '+(active+1)+' · '+current.name : 'No coats on the rail';
  take.disabled = !current;
}
add.onclick = ()=>{
  active = rail.indexOf(null);
  rail[active] = {number:++serial,name:coat.value};
  show();
  if(add.disabled) hooks[active].focus();
};
take.onclick = ()=>{
  rail[active] = null;
  active = rail.findIndex(Boolean);
  show();
  if(take.disabled) add.focus();
};
show();

const scheme = matchMedia('(prefers-color-scheme: dark)');
function setAppearance() { const requested = new URLSearchParams(location.search).get('mode'); document.documentElement.dataset.mode = ['light','dark'].includes(requested) ? requested : scheme.matches ? 'dark' : 'light'; }
scheme.addEventListener('change', setAppearance); setAppearance();
const q=id=>document.getElementById(id),work=[...document.querySelectorAll('#work input')];
function update(){
  const list=document.querySelector('#ticket ul'),names=[];let total=0;list.replaceChildren();
  work.forEach((box,i)=>{
    const part=q(['heels','laces','sole'][i]);
    part.setAttribute(i===1?'stroke':'fill',box.checked?'#ac3026':i===1?'#fff2cf':'#654632');
    if(!box.checked)return;
    const item=document.createElement('li'),name=box.nextSibling.textContent.trim();
    names.push(name);total+=Number(box.value);item.textContent=name+' · £'+box.value;list.append(item);
  });
  q('parts').textContent=names.length?'In red · '+names.join(', '):'No repairs marked';
  document.querySelector('#ticket strong').textContent='Pair total · £'+total;q('print').disabled=!names.length;
}
q('work').addEventListener('change',update);q('print').addEventListener('click',()=>window.print());
q('clear').addEventListener('click',()=>{for(const box of work)box.checked=false;update()});update();

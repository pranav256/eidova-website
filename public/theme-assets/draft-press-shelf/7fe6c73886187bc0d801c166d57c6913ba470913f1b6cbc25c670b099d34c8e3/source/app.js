const appearance = matchMedia('(prefers-color-scheme: dark)');
function applyMode(){ document.body.dataset.mode = appearance.matches ? 'dark' : 'light'; }
applyMode();
appearance.addEventListener('change',applyMode);

const books = [...document.querySelectorAll('figure button')];
const format = document.querySelector('select'), list = document.querySelector('ol');
const copy = document.querySelector('#select'), text = document.querySelector('textarea');
const imprints = [[2019,'Marsh Road'],[2022,'Anchor Press'],[2016,'Dusk Editions'],[2024,'Orchard Desk']];
function arrange(){
  const chosen = [];
  books.forEach((button,i)=>{
    if(button.getAttribute('aria-pressed')!=='true') return;
    const [first,last] = button.querySelector('span').textContent.split(' ');
    const title = button.querySelector('strong').textContent;
    const [year,publisher] = imprints[i];
    const author = last+', '+first;
    const entry = document.createElement('li'), work = document.createElement('i');
    work.textContent = title;
    if(format.selectedIndex===0) entry.append(author+' ('+year+'). ',work,'. '+publisher+'.');
    else entry.append(author+'. ',work,'. '+publisher+', '+year+'.');
    chosen.push(entry);
  });
  chosen.sort((a,b)=>a.textContent.localeCompare(b.textContent,'en'));
  list.replaceChildren(...chosen);
  text.value = chosen.map(entry=>entry.textContent).join('\n\n');
  text.hidden = true;
  copy.disabled = !chosen.length;
  document.querySelector('[role=status]').textContent = chosen.length ? chosen.length+' of 4 books selected' : 'Choose a book to begin.';
}
books.forEach(button=>button.onclick=()=>{
  button.setAttribute('aria-pressed',String(button.getAttribute('aria-pressed')!=='true'));
  arrange();
});
format.onchange = arrange;
copy.onclick = ()=>{ text.hidden=false; text.focus(); text.select(); };
arrange();

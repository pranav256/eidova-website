const scheme = matchMedia('(prefers-color-scheme: dark)');
function appearance() {
  const mode = new URLSearchParams(location.search).get('mode');
  document.documentElement.dataset.mode = ['dark','light'].includes(mode) ? mode : scheme.matches ? 'dark' : 'light';
}
scheme.addEventListener('change', appearance);
appearance();

const get = selector => document.querySelector(selector);
const details=['Sun','Boat','Flag','Waves','Window','Buoy','Hills','Birds'];
const differences=new Map([['Sun','The sun sits further left.'],['Flag','The flag now points to the left.'],['Window','A second window appears on the lighthouse.'],['Birds','One of the three gulls has gone.']]);
const selected=new Set();
const statusLine=get('[role=status]');
document.querySelectorAll('figure').forEach((figure,i)=>{
  figure.insertAdjacentHTML('beforeend','<svg viewBox="0 0 540 310" role="img" aria-label="Harbour '+(i?'B, sun at left, two gulls, left flag, two windows':'A, sun in centre, three gulls, right flag, one window')+', boat, waves, hills and buoy">'+
  '<rect width="540" height="310" fill="#eeeadd"/><circle cx="'+(i?108:236)+'" cy="78" r="43" fill="#f17b43"/>'+
  '<path fill="#95a08e" d="M0 180L70 123L133 150L174 134L265 185L359 138L447 168L500 145L540 153V220H0Z"/>'+
  '<path d="M0 194H540V310H0Z" fill="#3a4b9c"/><path d="M325 211L381 52H428L465 211Z" fill="#fffefa"/><path d="M368 65L404 35L442 65Z" fill="#22241f"/><path d="M404 39V9" stroke="#22241f" stroke-width="4"/>'+
  '<path fill="#f17b43" d="M404 9l'+(i?'-47':'47')+' 10L404 31Z"/><path d="M392 84h25v24h-25Z'+(i?'M392 140h25v24h-25Z':'')+'" fill="#22241f"/>'+
  '<path d="M58 235H218L191 262H84Z" fill="#22241f"/><path d="M131 132L69 225H131ZM142 152L193 225H142Z" fill="#fffefa"/><circle cx="300" cy="256" r="14" fill="#f17b43"/>'+
  '<path fill="none" stroke="#fffefa" stroke-width="4" d="M12 282h117m28 0h131m25 0h197M249 224h49m163 13h53"/>'+
  '<path fill="none" stroke="#22241f" stroke-width="5" d="M266 67q11 -9 23 2q10 -12 24 -5M300 42q11 -9 23 2q10 -12 24 -5'+(i?'':'M270 103q11 -9 23 2q10 -12 24 -5')+'"/></svg>');
});
const buttons=details.map(name=>{
  const button=document.createElement('button');
  button.textContent=name;
  button.onclick=()=>{
    if(selected.has(name)) selected.delete(name);
    else selected.add(name);
    render();
  };
  get('.objects').append(button);
  return button;
});
function render(){
  buttons.forEach((b,i)=>{
    const picked=selected.has(details[i]);
    b.setAttribute('aria-pressed',String(picked));
    b.disabled=!picked&&selected.size===4;
  });
  get('ol').hidden=true;
  get('#check').disabled=selected.size!==4;
  statusLine.textContent=selected.size+' of 4 selected';
}
get('#check').onclick=()=>{
  const correct=[...selected].filter(s=>differences.has(s)).length;
  statusLine.textContent=correct===4?'All four changes found.':correct+' correct. Deselect a detail to try another.';
  get('ol').hidden=correct!==4;
};
get('#hint').onclick=()=>{
  const missing=[...differences.keys()].find(key=>!selected.has(key));
  statusLine.textContent=missing?'Look again at this detail · '+missing:'Ready to check.';
};
get('#reset').onclick=()=>{selected.clear();render()};
for(const text of differences.values()){
  const item=document.createElement('li');
  item.textContent=text;
  get('ol').append(item);
}
render();

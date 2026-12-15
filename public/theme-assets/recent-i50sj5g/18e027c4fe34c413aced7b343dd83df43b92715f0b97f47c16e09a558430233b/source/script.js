const scheme = matchMedia('(prefers-color-scheme: dark)');
function appearance() {
  const mode = new URLSearchParams(location.search).get('mode');
  document.documentElement.dataset.mode = ['dark','light'].includes(mode) ? mode : scheme.matches ? 'dark' : 'light';
}
scheme.addEventListener('change', appearance);
appearance();

const acts = [
  {name:'Ada on the wire',kind:'High wire',town:'Northshore',ink:'#e58058',story:'Ada Bell crossed the ring under a paper parasol. On the return walk she closed it, let the band fall silent and slipped one red shoe into a pocket.',art:'<path d="M20 353Q220 374 420 353M58 133L374 169" stroke="#101010" stroke-width="5"/><path d="M80 135Q214 -10 354 166Z" fill="#101010"/><path d="M216 103L205 223" stroke="#101010" stroke-width="6"/><circle cx="214" cy="198" r="16"/><path d="M209 220L166 299H260L223 219Z"/><path d="M214 234L151 200M220 229L297 246M201 282L224 363M224 284L293 313" stroke="#101010" stroke-width="12" fill="none"/>'},
  {name:'The Alder Wheel',kind:'One-wheel cycling',town:'Rook Vale',ink:'#9cbda4',story:'Silas Alder began with one tight circle on the sawdust. Each lap widened until his tyre traced the rim of the ring. The final lap went backwards.',art:'<circle cx="220" cy="313" r="98" stroke="#101010" stroke-width="13" fill="none"/><path d="M220 216V412M123 313H317M151 244L289 382M151 382L289 244" stroke="#101010" stroke-width="3"/><path d="M219 191V313M183 187H251" stroke="#101010" stroke-width="10"/><circle cx="200" cy="103" r="22"/><path d="M190 128L216 183L252 184L215 121Z"/><path d="M205 139L99 150M208 143L331 126M217 184L171 249L215 313M240 180L269 219L221 256" stroke="#101010" stroke-width="12" fill="none"/>'},
  {name:'Night Ladder',kind:'Stilt dance',town:'Black Mare',ink:'#aaa1d0',story:'In a coat sewn with silver bells, Ren Moss climbed onto two painted stilts behind the curtain. A slow waltz began with the first bell and ended with a bow.',art:'<path d="M133 414L176 196M307 414L264 196M143 356H184M256 356H297" stroke="#101010" stroke-width="11"/><circle cx="220" cy="117" r="23"/><path d="M219 65L191 99H249ZM191 143L146 271H294L249 143Z"/><path d="M207 157L134 209L81 164M233 157L306 209L359 164M201 259L164 355M239 259L276 355" stroke="#101010" stroke-width="15" fill="none"/><path d="M200 175H240M185 210H255M167 245H273" stroke="#fff3cc" stroke-width="8" stroke-dasharray="9 8"/>'},
  {name:'A little higher',kind:'Flying trapeze',town:'Willow End',ink:'#e3b94f',story:'Mara West asked the drummer for one extra beat before each swing. For the last pass the drummer held the silence while she turned and caught the bar again.',art:'<path d="M75 55L175 220M266 55L366 220M165 225H378" fill="none" stroke="#101010" stroke-width="8"/><circle cx="240" cy="291" r="22"/><path d="M213 275L180 327L226 346L244 318Z"/><path d="M218 292L201 226M235 307L298 226M205 332L124 334L91 279M214 336L158 401L80 389" fill="none" stroke="#101010" stroke-width="14"/>'}
];
const find = s => document.querySelector(s);
const years = [...document.querySelectorAll('nav button')];
const programme = [];
const add = find('#add');
const save = find('#save');
let active=0;
function render() {
  const act=acts[active];
  years.forEach((b,i) => b.setAttribute('aria-pressed',String(i===active)));
  find('#paper').setAttribute('fill',act.ink);
  find('#picture').innerHTML=act.art;
  find('svg').setAttribute('aria-label',act.kind+' poster, '+years[active].textContent);
  find('#title').textContent=act.name;
  find('#act').textContent=act.name;
  find('#kind').textContent=act.kind+' · '+years[active].textContent;
  find('#story').textContent=act.story;
  find('figcaption').textContent=act.town+' · Plate 0'+(active+1);
  const included=programme.includes(active);
  const full=programme.length===3;
  add.disabled=full && !included;
  add.textContent=included?'Remove from playbill':'Add to playbill';
  find('#note').textContent=add.disabled?'Your playbill is full. Remove an act below to open a place.':included?'Act '+(programme.indexOf(active)+1)+' in your show.':'';
  find('#total').textContent=programme.length+' / 3';
  const lines=programme.map((n,i)=>(i+1)+'. '+acts[n].name+' ('+years[n].textContent+')');
  find('ol').replaceChildren(...lines.map((text,i)=>{
    const row=document.createElement('li');
    const remove=document.createElement('button');
    remove.textContent='Remove';
    remove.setAttribute('aria-label','Remove '+acts[programme[i]].name);
    remove.onclick=() => {programme.splice(i,1); render();};
    row.append(text,remove);
    return row;
  }));
  find('#prompt').textContent=['Choose your opening act.','Choose the middle act.','Choose a finale.','Your three acts are ready.'][programme.length];
  save.hidden=!full;
  save.href='data:text/plain;charset=utf-8,'+encodeURIComponent('Under Canvas · My playbill\n'+lines.join('\n'));
}
years.forEach((button,i) => button.onclick=() => {active=i; render();});
add.onclick=() => {
  const at=programme.indexOf(active);
  if (at<0) programme.push(active); else programme.splice(at,1);
  render();
};
render();

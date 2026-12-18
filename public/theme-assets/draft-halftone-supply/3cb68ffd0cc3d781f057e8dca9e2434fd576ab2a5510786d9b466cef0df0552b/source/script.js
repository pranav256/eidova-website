const scheme = matchMedia('(prefers-color-scheme: dark)');
function appearance() {
  const mode = new URLSearchParams(location.search).get('mode');
  document.documentElement.dataset.mode = ['dark','light'].includes(mode) ? mode : scheme.matches ? 'dark' : 'light';
}
scheme.addEventListener('change', appearance);
appearance();

const get = selector => document.querySelector(selector);
const wings=[
  'M284 165Q210 70 174 10Q349 22 464 159Z',
  'M284 164Q193 92 102 88Q285 57 465 160Z',
  'M284 171Q202 254 130 276Q339 281 464 163Z',
  'M284 173Q234 281 209 333Q395 295 465 160Z'
];
const poses=['raised','sweeping forward','sweeping back','lowered'];
const picture=get('#picture');
const frame=get('#frame');
let mode='mask';
get('#plates').innerHTML=wings.map((d,i)=>
  '<g id="pose'+i+'" fill="currentColor"><use href="#bird"/><path d="'+d+'"/><circle cx="612" cy="130" r="7" fill="var(--surface)"/></g>'+
  '<clipPath id="strip'+i+'">'+Array.from({length:100},(_,k)=>'<rect x="'+(8*k+2*i)+'" width="2" height="340"/>').join('')+'</clipPath>'
).join('');
function draw(){
  const index=Number(frame.value)-1;
  picture.innerHTML=mode==='plain'?'<use href="#pose'+index+'"/>':wings.map((_,i)=>'<use href="#pose'+i+'" clip-path="url(#strip'+i+')"/>').join('');
  get('#screen').style.display=mode==='mask'?'':'none';
  get('#bars').setAttribute('x',index*2);
  get('#lift').textContent=mode==='mask'?'Lift screen':'Lower screen';
  get('#plain').textContent=mode==='plain'?'Striped view':'Plain view';
  frame.disabled=mode==='lift';
  const description=mode==='lift'?'All four poses':frame.value+' / 4 · '+poses[index];
  get('output').textContent=description;
  get('svg').setAttribute('aria-label','Swallow print. '+description);
}
frame.oninput=draw;
get('#lift').onclick=()=>{mode=mode==='mask'?'lift':'mask';draw()};
get('#plain').onclick=()=>{mode=mode==='plain'?'mask':'plain';draw()};
draw();

const scheme = matchMedia('(prefers-color-scheme: dark)');
function appearance() {
  const mode = new URLSearchParams(location.search).get('mode');
  document.documentElement.dataset.mode = ['dark','light'].includes(mode) ? mode : scheme.matches ? 'dark' : 'light';
}
scheme.addEventListener('change', appearance);
appearance();

const get = selector => document.querySelector(selector);
const editions=[
  [['TENT','Canvas shelter at a campsite'],['INK','Liquid in a fountain pen'],['DRUM','Instrument played with sticks'],['EGG','What a hen lays'],'TIDE · The sea leaves a pale strip of sand as it retreats.'],
  [['PEN','Writing tool with a nib'],['ICE','Frozen water'],['NEST','A home built by birds'],['EAST','Where the sun rises'],'PINE · The trees on the ridge keep their needles all winter.']
];
const select=get('select');
const statusLine=get('[role=status]');
let edition;
let fields;
function update(){
  get('output').textContent=fields.map(f=>f.value.trim().toUpperCase()[0]||'·').join('');
  statusLine.textContent='';
}
function start(){
  edition=editions[select.selectedIndex];
  get('#sea').style.display=select.selectedIndex?'none':'';
  get('#hill').style.display=select.selectedIndex?'':'none';
  get('svg').setAttribute('aria-label',select.selectedIndex?'Evergreen trees on a ridge at dusk':'A strip of sand and waves below a headland');
  get('#clues').innerHTML=edition.slice(0,4).map(([answer,clue],i)=>'<label>'+(i+1)+'. '+clue+' ('+answer.length+')<input maxlength="'+answer.length+'" autocomplete="off" spellcheck="false"></label>').join('');
  fields=[...document.querySelectorAll('input')];
  fields.forEach(f=>f.oninput=()=>{f.removeAttribute('aria-invalid');update()});
  update();
}
const matches=(field,i)=>field.value.trim().toUpperCase()===edition[i][0];
get('form').onsubmit=e=>{
  e.preventDefault();
  const missed=[];
  fields.forEach((f,i)=>{
    const incorrect=!matches(f,i);
    f.setAttribute('aria-invalid',String(incorrect));
    if(incorrect) missed.push(i+1);
  });
  statusLine.textContent=missed.length?'Try clues '+missed.join(', ')+'. Check the word lengths.':edition[4];
};
get('#hint').onclick=()=>{
  const i=fields.findIndex((field,index)=>!matches(field,index));
  if(i===-1){statusLine.textContent='All four are ready to check.';return}
  statusLine.textContent='Clue '+(i+1)+' starts with '+edition[i][0][0]+'.';
  fields[i].focus();
};
select.onchange=start;
start();

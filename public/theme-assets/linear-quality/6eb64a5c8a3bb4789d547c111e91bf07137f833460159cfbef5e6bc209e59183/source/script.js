const scheme = matchMedia('(prefers-color-scheme: dark)');
function appearance() {
  const mode = new URLSearchParams(location.search).get('mode');
  document.documentElement.dataset.mode = ['dark','light'].includes(mode) ? mode : scheme.matches ? 'dark' : 'light';
}
scheme.addEventListener('change', appearance);
appearance();

const get = selector => document.querySelector(selector);
const field = get('#values');
const back = get('#back');
const next = get('#next');
let stage = 0;
function sortRound(before,index) {
  const after = before.slice();
  const pairs = [];
  for (let i=index%2; i<before.length-1; i+=2) {
    const a=before[i], b=before[i+1];
    if (a>b) [after[i],after[i+1]] = [b,a];
    pairs.push({a,b,position:i});
  }
  return {after,pairs};
}
function draw() {
  const raw = field.value.trim().split(/\s+/);
  const valid = raw.length===6 && raw.every(s => /^\d{1,2}$/.test(s));
  field.setAttribute('aria-invalid',String(!valid));
  back.disabled = stage===0;
  next.disabled = !valid || stage===6;
  get('#round').textContent = stage===6 ? 'Sorted in six rounds' : 'Round '+stage+' of 6';
  get('#network').replaceChildren();
  get('ul').replaceChildren();
  if (!valid) {
    get('#order').textContent = 'Use six values from 0 to 99.';
    return;
  }
  let values = raw.map(Number);
  let log = [];
  let art = '';
  const x = i => i*100+50;
  for (let row=0; row<=6; row++) {
    const y = 30+row*60;
    if (row>0) {
      const {after,pairs} = sortRound(values,row-1);
      if (row<=stage) { values=after; log=pairs; }
      for (let i=0; i<6; i++) {
        const swap = row<=stage && pairs.find(p=>p.a>p.b && (p.position===i || p.position+1===i));
        const dest = swap ? (i===swap.position ? i+1 : i-1) : i;
        art += '<line x1="'+x(i)+'" x2="'+x(dest)+'" y1="'+(y-41)+'" y2="'+(y-19)+'" class="'+(swap?'exchange':'')+'"/>';
      }
    }
    values.forEach((value,i) => {
      art += '<rect x="'+(x(i)-34)+'" y="'+(y-19)+'" width="68" height="38" rx="7" class="'+(row===stage?'selected':'')+'"/>';
      if (row<=stage) art += '<text x="'+x(i)+'" y="'+(y+8)+'">'+value+'</text>';
    });
  }
  get('#network').innerHTML=art;
  get('#order').textContent=values.join(' ');
  const notes=log.length ? log.map(({a,b})=>a+' and '+b+(a>b?' swapped':' stayed in order')) : ['Choose Next round to compare the first three pairs.'];
  for (const text of notes) {
    const item=document.createElement('li');
    item.textContent=text;
    get('ul').append(item);
  }
}
field.oninput=() => {stage=0; draw();};
back.onclick=() => {stage--; draw();};
next.onclick=() => {stage++; draw();};
get('#reset').onclick=() => {field.value=field.defaultValue; stage=0; draw();};
draw();

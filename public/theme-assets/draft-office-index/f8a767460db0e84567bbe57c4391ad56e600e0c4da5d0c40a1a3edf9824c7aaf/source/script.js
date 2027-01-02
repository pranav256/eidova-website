const scheme = matchMedia('(prefers-color-scheme: dark)');
function appearance() { document.documentElement.dataset.mode=['light', 'dark'].includes(new URLSearchParams(location.search).get('mode')) ? new URLSearchParams(location.search).get('mode') : (scheme.matches ? 'dark' : 'light'); }
scheme.onchange=appearance;
appearance();
const get = id => document.getElementById(id);
const values = {M:1000,CM:900,D:500,CD:400,C:100,XC:90,L:50,XL:40,X:10,IX:9,V:5,IV:4,I:1};
for (const [key,value] of Object.entries(values)) {
  if (key.length>1) continue;
  const row=document.createElement('div');
  const dt=document.createElement('dt'),dd=document.createElement('dd');
  dt.textContent=key;
  dd.textContent=value;
  row.append(dt,dd);
  document.querySelector('dl').append(row);
}
function roman(number) {
  const parts=[];
  for (const [symbol,value] of Object.entries(values)) {
    while (number>=value) { parts.push(symbol); number-=value; }
  }
  return parts;
}
function engrave() {
  const input=get('year');
  const parts=input.validity.valid ? roman(input.valueAsNumber) : [];
  get('roman').value=parts.join('') || '—';
  get('result').textContent=parts.length ? parts.map(key=>values[key]).join(' + ') : 'Enter a whole year from 1 to 3999.';
}
get('year').oninput=engrave;
engrave();
const buildings=[['Assembly rooms',1849,1844,1861],['Municipal library',1912,1907,1922],['Covered market',1994,1984,1996]];
let index=0;
function ask() {
  get('answers').replaceChildren();
  get('again').hidden=index<buildings.length;
  if(index===buildings.length){
    get('place').textContent='All three buildings dated.';
    get('date').textContent='';
    get('again').focus();
    return;
  }
  const [place,year,a,b]=buildings[index];
  get('place').textContent=`${index+1} of 3 / ${place}`;
  get('date').textContent=roman(year).join('');
  const options=[[a,year,b],[year,a,b],[a,b,year]][index];
  for(const guess of options){
    const button=document.createElement('button');
    button.textContent=guess;
    button.onclick=()=>{
      if(guess!==year){ get('feedback').textContent='Try again. Look for a smaller value before a larger one.'; return; }
      get('feedback').textContent=`Correct. ${place}, ${year}.`;
      index++;
      ask();
      get('answers').firstChild?.focus();
    };
    get('answers').append(button);
  }
}
get('again').onclick=()=>{ index=0;get('feedback').textContent='';ask();get('answers').firstChild.focus(); };
ask();

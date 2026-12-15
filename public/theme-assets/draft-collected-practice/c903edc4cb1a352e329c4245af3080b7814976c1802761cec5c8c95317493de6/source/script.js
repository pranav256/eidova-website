const media = matchMedia('(prefers-color-scheme: dark)');
function mode() {
  const requested = new URLSearchParams(location.search).get('mode');
  document.documentElement.dataset.mode = ['light', 'dark'].includes(requested) ? requested : media.matches ? 'dark' : 'light';
}
media.addEventListener('change', mode);
mode();
const year = document.getElementById('year');
const samples = [
  ['Brook willow',[4,6,5,5,2,3,7,4,5,6]],
  ['Field birch',[3,2,4,3,1,4,4,3,6,4]],
  ['Ridge oak',[2,3,1,2,3,2,3,5,2,2]]
];
const figures = [...document.querySelectorAll('figure')];
function outline(radius,seed) {
  const points = [];
  for (let i=0;i<160;i++) {
    const angle = i*Math.PI/80;
    const r = radius*(1+.04*Math.cos(angle*3+seed)+.026*Math.sin(angle*5+seed)+.009*Math.cos(angle*13+radius*.025));
    points.push(`${(160+r*Math.cos(angle)).toFixed(2)} ${(158+r*Math.sin(angle)).toFixed(2)}`);
  }
  return 'M'+points.join('L')+'Z';
}
figures.forEach((figure,index)=>{
  const svg = figure.querySelector('svg');
  const widths = samples[index][1];
  const scale = 130/widths.reduce((a,b)=>a+b,0);
  let radius = 4;
  const boundaries = widths.map(width=>radius+=width*scale);
  for (const r of [144,...boundaries.reverse(),4]) {
    const path = document.createElementNS(svg.namespaceURI,'path');
    path.setAttribute('d',outline(r,index*2));
    svg.append(path);
  }
});
function show() {
  const i = year.valueAsNumber-2014;
  const sizes = samples.map(([,values])=>values[i]);
  figures.forEach((figure,j)=>{
    figure.querySelectorAll('path').forEach((p,k)=>p.classList.toggle('chosen',k===10-i));
    figure.querySelector('strong').textContent = sizes[j]+' mm';
  });
  document.getElementById('when').value = year.value;
  const largest = Math.max(...sizes);
  const names = samples.filter((_,j)=>sizes[j]===largest).map(([name])=>name);
  document.getElementById('note').textContent = `${year.value} / ${names.join(' and ')} ${names.length===1?'has the widest ring':'share the widest ring'} at ${largest} mm.`;
}
year.oninput = show;
show();

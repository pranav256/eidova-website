const branches={'West End':[74,206],'East Bank':[460,206],'North Hill':[270,62],Central:[270,206]};
const pickup=document.querySelector('#pickup');
const buttons=[...document.querySelectorAll('#books button')];
const stops=document.querySelector('#stops');
let origin='West End';
function draw(){
  const target=pickup.value;
  const route=[...new Set(origin===target?[origin]:[origin,'Central',target])];
  document.querySelector('#path').setAttribute('d','M'+route.map(name=>branches[name].join(' ')).join('L'));
  stops.replaceChildren();
  for(const [name,[x,y]] of Object.entries(branches)){
    const dot=document.createElementNS(stops.namespaceURI,'circle');
    dot.setAttribute('cx',x);dot.setAttribute('cy',y);dot.setAttribute('r',name===target?18:11);
    dot.setAttribute('fill',route.includes(name)?'#86c99b':'#71817a');
    stops.append(dot);
  }
  for(const b of buttons)b.setAttribute('aria-pressed',String(b.querySelector('small').textContent===origin));
  document.querySelector('#route').textContent=origin===target?`Collect at ${target}. No transfer needed.`:route.join(' → ')+` · ${route.length-1} courier ${route.length===2?'leg':'legs'}`;
}
for(const b of buttons)b.addEventListener('click',()=>{origin=b.querySelector('small').textContent;draw()});
pickup.addEventListener('change',draw);draw();

const sites = [
  ['West rim','A black pebble with tiny holes. Gas bubbles left pockets as the lava cooled.'],
  ['Boulder bend','A pale boulder with sparkling grains of feldspar.'],
  ['Ash flats','Fine dark dust surrounds a bead of glass.'],
  ['Twin pits','Angular fragments sit in one rock, fused by an impact.'],
  ['East rim','A glossy crust covers a rough grey core.']
];
const [west,east,inspect] = document.querySelectorAll('button');
const log = new Set();
let station = 0;
function draw(){
  document.querySelector('#rover').setAttribute('transform','translate('+(110+200*station)+' 0)');
  west.disabled = station===0;
  east.disabled = station===sites.length-1;
  const [name,note] = sites[station];
  document.querySelector('h2').textContent = '0'+(station+1)+' / '+name;
  document.querySelector('#total').textContent = log.size+' of 5 logged';
  const list = document.querySelector('ol');
  list.replaceChildren(...[...log].sort((a,b)=>a-b).map(index=>{
    const line = document.createElement('li');
    line.textContent = sites[index].join(' — ');
    return line;
  }));
  document.querySelector('[role=status]').textContent = name+'. '+(log.has(station)?note:'Inspect the rock to add an observation.')+(log.size===5?' Survey complete.':'');
}
east.onclick = () => { station++; draw(); };
west.onclick = () => { station--; draw(); };
inspect.onclick = () => {
  if(log.has(station)) {
    document.querySelector('[role=status]').textContent = sites[station][0]+'. Already logged; no duplicate was added.';
    return;
  }
  log.add(station);
  draw();
};
draw();

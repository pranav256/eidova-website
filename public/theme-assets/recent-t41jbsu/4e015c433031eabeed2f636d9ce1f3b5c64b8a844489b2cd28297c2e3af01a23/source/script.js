const points = [[78,217],[248,62],[252,368],[467,111],[517,324]];
const links = ['AB','AC','BC','BD','CD','CE','DE'];
const costs = [[2,5,1,4,3,6,2],[6,3,4,2,5,1,3]];
const name = i => 'ABCDE'[i];
const pos = letter => 'ABCDE'.indexOf(letter);
const selected = new Set();
const routes = document.querySelector('#routes');
let round = 0;
links.forEach((pair,i) => {
  const button = document.createElement('button');
  button.addEventListener('click', () => {
    if (selected.has(i)) selected.delete(i);
    else selected.add(i);
    show();
  });
  routes.append(button);
});
function show() {
  const reached = new Set(['A']);
  for (const station of reached) {
    for (const i of selected) if (links[i].includes(station)) {
      for (const end of links[i]) reached.add(end);
    }
  }
  let cost = 0;
  const wires = links.map(([a,b],i) => {
    const [[x,y],[u,v]] = [points[pos(a)],points[pos(b)]];
    const length = costs[round][i];
    const used = selected.has(i);
    if (used) cost += length;
    const button = routes.children[i];
    button.textContent = a + '–' + b + ' (' + length + ')';
    button.setAttribute('aria-pressed',used);
    return '<line class="' + (used ? 'used' : '') + '" x1="'+x+'" x2="'+u+'" y1="'+y+'" y2="'+v+'"/><g transform="translate('+(x+u)/2+' '+(y+v)/2+')"><rect x="-18" y="-17" width="36" height="34" rx="6"/><text y="2">'+length+'</text></g>';
  });
  document.querySelector('#links').innerHTML = wires.join('');
  document.querySelector('#nodes').innerHTML = points.map(([x,y],i) => '<g transform="translate('+x+' '+y+')"><circle r="32" class="'+(reached.has(name(i))?'reached':'')+'"/><text y="2">'+name(i)+'</text></g>').join('');
  const message = cost > 10 ? 'Over budget by ' + (cost - 10) + '.' : reached.size === 5 ? 'All connected within budget.' : 'Reach ' + [...'ABCDE'].filter(n => !reached.has(n)).join(', ') + '.';
  document.querySelector('#score').textContent = reached.size + ' of 5 reached. Cable used ' + cost + ' of 10. ' + message;
  document.querySelector('#network').textContent = 'Connected to A: ' + [...reached].join(', ');
  document.querySelector('#map').textContent = round ? 'Lake circuit' : 'Hill circuit';
}
document.querySelector('#clear').onclick = () => { selected.clear(); show(); };
document.querySelector('#change').onclick = () => { round = 1 - round; selected.clear(); show(); };
show();

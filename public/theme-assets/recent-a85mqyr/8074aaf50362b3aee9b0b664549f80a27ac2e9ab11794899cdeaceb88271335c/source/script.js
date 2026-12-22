const obstacles = [[1,5,8,14],[4,6,10,13],[2,5,8,10]];
const $ = id => document.getElementById(id);
const moves = [...document.querySelectorAll('.arrows button')];
const routes = obstacles.map(() => []);
const cartridges = [...document.querySelectorAll('nav button')];
let level = 0;
function paint(cart = 12, message = '') {
  const route = routes[level];
  const blocked = obstacles[level];
  const cells = Array.from({length:16}, (_,i) => {
    const tile = document.createElement('span');
    tile.className = blocked.includes(i) ? 'crate' : i === 3 ? 'depot' : '';
    if (i === cart) tile.textContent = '▣';
    return tile;
  });
  $('board').replaceChildren(...cells);
  const position = i => `row ${Math.floor(i/4)+1} column ${i%4+1}`;
  $('board').ariaLabel = `Four rows and columns. Cart at ${position(cart)}. Depot at row 1 column 4. Crates at ${blocked.map(position).join(', ')}.`;
  $('queue').textContent = route.map(i=>moves[i].textContent).join(' ') || 'Empty';
  $('queue').ariaLabel = route.map(i=>moves[i].ariaLabel).join(', ') || 'Empty';
  $('undo').disabled = $('clear').disabled = $('run').disabled = !route.length;
  moves.forEach(button=>button.disabled = route.length === 12);
  document.querySelector('output').textContent = message;
}
cartridges.forEach((button,i)=>button.onclick=()=>{
  level=i;
  cartridges.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
  paint();
});
moves.forEach((button,i)=>button.onclick=()=>{routes[level].push(i);paint()});
$('undo').onclick=()=>{routes[level].pop();paint()};
$('clear').onclick=()=>{routes[level]=[];paint()};
$('run').onclick=()=>{
  let cart=12;
  for(const [step,i] of routes[level].entries()){
    const next=cart+[-4,-1,4,1][i];
    if(next<0 || next>15 || (i===1 && cart%4===0) || (i===3 && cart%4===3)) return paint(cart,`Wall at move ${step+1}.`);
    if(obstacles[level].includes(next)) return paint(cart,`Crate at move ${step+1}.`);
    cart=next;
    if(cart===3) return paint(cart,`Delivered in ${step+1} moves.`);
  }
  paint(cart,'Route ended short. Add another move.');
};
paint();

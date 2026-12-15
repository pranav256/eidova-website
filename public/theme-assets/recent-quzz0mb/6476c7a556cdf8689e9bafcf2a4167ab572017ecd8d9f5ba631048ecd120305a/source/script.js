const get = id => document.getElementById(id);
const gates = ['low','high'];
let start = 0, level, boat, gate, moves, done;
function render() {
  const heights = [268,151];
  const side = boat === 1 ? level : boat/2;
  const location = boat === 1 ? 'in the lock' : 'on the '+gates[side]+' canal';
  const state = 'Penny is '+location+'. Water is '+gates[level]+'.';
  get('view').textContent = state + (gate === null ? ' Both gates closed.' : ' The '+gates[gate]+' gate is open.');
  get('position').textContent = state;
  get('count').textContent = moves + (moves === 1 ? ' move' : ' moves');
  get('boat').setAttribute('transform','translate('+[148,500,852][boat]+' '+heights[side]+')');
  get('water').setAttribute('transform','translate(0 '+heights[level]+')');
  gates.forEach((id,i) => {
    get(id+'Gate').setAttribute('y',gate === i ? 321 : 117);
    get(id).textContent = (gate === i ? 'Close ' : 'Open ')+id+' gate';
    get(id).disabled = done || i !== level;
  });
  get('waterKey').textContent = level ? 'Drain lock' : 'Fill lock';
  get('waterKey').disabled = done || gate !== null;
  const canMove = gate !== null && (boat === 1 || gate === boat/2);
  get('move').disabled = !done && !canMove;
  get('move').textContent = done ? 'Return trip' : 'Move boat';
  const target = boat === 1 ? 1-start : start;
  get('hint').textContent = done ? 'Across in '+moves+' moves. Can you make the return trip in six?' : gate !== null ? gate === target ? 'Move Penny through the open gate.' : 'Close the gate before changing the water level.' : level === target ? 'Open the '+gates[target]+' gate.' : 'Match the level of the '+gates[target]+' canal.';
}
function reset() {
  boat = start*2; level = start; gate = null; moves = 0; done = false;
  document.querySelector('h1').textContent = start ? 'Lower the boat' : 'Lift the boat';
  get('goal').textContent = 'Take Penny from the '+gates[start]+' canal to the '+gates[1-start]+' canal.';
  render();
}
gates.forEach((id,i) => get(id).onclick = () => { gate = gate === i ? null : i; moves++; render(); });
get('waterKey').onclick = () => { level = 1-level; moves++; render(); };
get('move').onclick = () => {
  if (done) { start = 1-start; reset(); return; }
  boat = boat === 1 ? gate*2 : 1;
  done = boat === (1-start)*2;
  moves++; render();
};
get('restart').onclick = reset;
reset();

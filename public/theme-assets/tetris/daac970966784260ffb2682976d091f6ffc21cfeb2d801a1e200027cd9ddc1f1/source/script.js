const get = id => document.getElementById(id);
const totals = [1, 6, 15, 20, 15, 6, 1];
const found = new Set();
const bins = totals.map(() => 0);
let turns = '';
function shape(tag, attrs) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  get('board').append(node);
  return node;
}
for (let row = 0; row < 6; row++) {
  for (let column = 0; column <= row; column++) {
    shape('rect', {x:194 - row * 28 + column * 56, y:25 + row * 46, width:12, height:12, fill:'var(--ink)'});
  }
}
const tracks = totals.map((total, i) => {
  const x = 32 + i * 56;
  shape('path', {d:'M' + (x - 25) + ' 288v62h50v-62', fill:'var(--paper)', stroke:'var(--frame)', 'stroke-width':3});
  shape('text', {x, y:341, fill:'var(--ink)', 'text-anchor':'middle', 'font-size':20}).textContent = i;
  const item = document.createElement('li');
  const track = document.createElement('span');
  track.className = 'track';
  const possible = document.createElement('i');
  possible.style.width = total / 20 * 100 + '%';
  const bar = document.createElement('b');
  possible.append(bar);
  track.append(possible);
  const label = document.createElement('span');
  item.append('Bin ' + i, track, label);
  get('chart').append(item);
  return {bar, label};
});
function show() {
  let x = 200;
  let y = 31;
  let path = 'M200 31';
  let bin = 0;
  for (const turn of turns) {
    if (turn === 'R') bin++;
    x += turn === 'R' ? 28 : -28;
    y += 46;
    path += 'L' + x + ' ' + y;
  }
  get('route').setAttribute('d', path);
  get('ball').setAttribute('transform', 'translate(' + x + ' ' + y + ')');
  let message = turns ? turns.split('').join(' ') + ' · Turn ' + (turns.length + 1) + ' of 6' : 'Choose the first turn.';
  if (turns.length === 6) {
    const known = found.has(turns);
    if (!known) {
      found.add(turns);
      bins[bin]++;
    }
    message = turns + ' · Bin ' + bin + (known ? ' · Seen before.' : ' · New path!') + ' Choose again.';
    if (found.size === 64) message = 'All 64 paths found! Clear the board to replay.';
  }
  get('message').value = message;
  get('description').textContent = 'Marble on a six-row pegboard. ' + message;
  get('score').value = found.size + ' of 64 paths';
  tracks.forEach(({bar, label}, i) => {
    bar.style.width = bins[i] / totals[i] * 100 + '%';
    label.textContent = bins[i] + ' of ' + totals[i];
  });
  get('left').disabled = get('right').disabled = found.size === 64;
}
function turn(letter) {
  if (turns.length === 6) turns = '';
  turns += letter;
  show();
}
get('left').onclick = () => turn('L');
get('right').onclick = () => turn('R');
get('clear').onclick = () => {
  found.clear();
  bins.fill(0);
  turns = '';
  show();
};
show();

const byId = id => document.getElementById(id);
let sheets, current, side;

function proof() {
  const pair = sheets[current][side];
  byId('left').textContent = pair[0];
  byId('right').textContent = pair[1];
  for (const id of ['left','right']) byId(id).toggleAttribute('data-blank', byId(id).textContent === 'Blank');
  byId('number').textContent = `Sheet ${current + 1} of ${sheets.length} · ${side}`;
  byId('turn').textContent = side === 'front' ? 'Show back ↻' : 'Show front ↻';
  byId('prev').disabled = current === 0;
  byId('next').disabled = current === sheets.length - 1;
}

function compose() {
  if (!byId('settings').reportValidity()) return;
  const count = byId('pages').valueAsNumber;
  const padded = Math.ceil(count / 4) * 4;
  const edge = byId('edge').value;
  const pair = (a, b) => (edge === 'left' ? [a, b] : [b, a]).map(page => page > count ? 'Blank' : page);
  const rows = document.querySelector('tbody');
  rows.replaceChildren();
  const csv = ['Sheet,Front left,Front right,Back left,Back right'];
  sheets = Array.from({length: padded / 4}, (_, index) => {
    const low = 2 * index + 1;
    const high = padded - 2 * index;
    const front = pair(high, low);
    const back = pair(low + 1, high - 1);
    const row = rows.insertRow();
    for (const value of [index + 1, front.join(' / '), back.join(' / ')]) row.insertCell().textContent = value;
    csv.push([index + 1, ...front, ...back].join(','));
    return {front, back};
  });
  byId('download').href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv.join('\r\n'));
  byId('status').textContent = `${sheets.length} ${sheets.length === 1 ? 'sheet' : 'sheets'} · ${padded - count} blank pages added`;
  byId('spec').textContent = `${count} pages · ${edge} binding · outermost sheet first`;
  current = 0;
  side = 'front';
  byId('turn').disabled = false;
  proof();
}

byId('settings').addEventListener('submit', event => { event.preventDefault(); compose(); });
byId('settings').addEventListener('input', () => {
  byId('status').textContent = 'Lay out sheets to update the proof and print order.';
  byId('download').removeAttribute('href');
  for (const id of ['turn', 'prev', 'next']) byId(id).disabled = true;
});
byId('turn').onclick = () => { side = side === 'front' ? 'back' : 'front'; proof(); };
byId('prev').onclick = () => { current--; proof(); };
byId('next').onclick = () => { current++; proof(); };
compose();

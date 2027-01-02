const intended = Array.from({ length: 12 }, (_, i) => i % 4 + 1);
const faulty = [...intended];
faulty[6] = 2;
const lifts = [[1, 2], [2, 3], [3, 4], [4, 1]];
const end = document.querySelector('#end');
const shaft = document.querySelector('#shaft');
const result = document.querySelector('#result');
const sampleState = document.querySelector('#sample-state');
let current = [...faulty];
let attempts = 0;

function draw(svg, threading, selected = -1) {
  const ns = 'http://www.w3.org/2000/svg';
  svg.replaceChildren();
  function add(tag, attrs, text) {
    const node = document.createElementNS(ns, tag);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
    if (text) node.textContent = text;
    svg.append(node);
  }
  add('rect', { x: 20, y: 40, width: 440, height: 256, fill: '#073b25' });
  for (let column = 0; column < 12; column++) {
    const x = 34 + column * 36;
    add('text', { x: x + 8, y: 24, fill: '#2e3b13', 'text-anchor': 'middle', 'font-size': 13, 'font-family': 'Inter, sans-serif' }, String(column + 1));
    add('path', { d: `M${x + 8} 31V313`, stroke: '#144b30', 'stroke-width': 15 });
    add('path', { d: `M${x + 5} 31V313`, stroke: '#357646', 'stroke-width': 2 });
  }
  for (let row = 0; row < 8; row++) {
    const y = 51 + row * 30;
    add('path', { d: `M21 ${y + 9}H459`, stroke: '#bc8c52', 'stroke-width': 20 });
    add('path', { d: `M21 ${y + 7}H459`, stroke: '#ffe3b8', 'stroke-width': 13 });
    for (let column = 0; column < 12; column++) {
      if (!lifts[row % 4].includes(threading[column])) continue;
      const x = 34 + column * 36;
      add('rect', { x, y: y - 4, width: 16, height: 27, rx: 3, fill: '#144b30' });
      add('path', { d: `M${x + 4} ${y - 3}V${y + 22}`, stroke: '#357646', 'stroke-width': 2 });
    }
  }
  if (selected >= 0) add('rect', { x: 28 + selected * 36, y: 35, width: 28, height: 270, rx: 4, fill: 'none', stroke: '#2e3b13', 'stroke-width': 2, 'stroke-dasharray': '4 4' });
}

draw(document.querySelector('#reference'), intended);
draw(document.querySelector('#sample'), current);
end.addEventListener('change', () => draw(document.querySelector('#sample'), current, Number(end.value) - 1));
document.querySelector('#diagnosis').addEventListener('submit', event => {
  event.preventDefault();
  const column = Number(end.value) - 1;
  const assigned = Number(shaft.value);
  if (!Number.isInteger(column) || column < 0 || column >= 12 || !Number.isInteger(assigned) || assigned < 1 || assigned > 4) return;
  current = [...faulty];
  current[column] = assigned;
  attempts++;
  const mismatches = current.reduce((count, value, i) => count + lifts.filter(lift => lift.includes(value) !== lift.includes(intended[i])).length * 2, 0);
  draw(document.querySelector('#sample'), current, column);
  const repaired = mismatches === 0;
  sampleState.textContent = repaired ? 'Threading repaired' : 'Trial cloth';
  document.querySelector('#sample-description').textContent = repaired ? 'The corrected cloth matches the reference across all 96 crossings.' : `${mismatches} of 96 crossings differ from the reference after this trial.`;
  result.textContent = repaired
    ? `Repaired in ${attempts} ${attempts === 1 ? 'trial' : 'trials'}. End 7 belonged on shaft 3, not shaft 2. The diagonal now continues across the cloth.`
    : `Trial ${attempts}: end ${column + 1} on shaft ${assigned} leaves ${mismatches} crossings different. Follow the broken column and compare the repeating shaft order. Try another correction.`;
  result.dataset.outcome = repaired ? 'repaired' : 'incorrect';
});
document.querySelector('#reset').addEventListener('click', () => {
  current = [...faulty];
  attempts = 0;
  end.value = '1';
  shaft.value = '1';
  sampleState.textContent = 'Faulty setup';
  document.querySelector('#sample-description').textContent = 'One column breaks the diagonal. Numbers identify warp ends.';
  result.textContent = 'Case reset. No correction tested yet.';
  delete result.dataset.outcome;
  draw(document.querySelector('#sample'), current);
});

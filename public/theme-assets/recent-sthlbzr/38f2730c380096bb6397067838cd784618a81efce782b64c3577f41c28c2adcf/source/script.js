const get = id => document.getElementById(id);
const chooser = get('window');
const bands = [...document.querySelectorAll('.band')];
const windows = [
  { start: [2, 8, 6], bends: [2, -1, 2] },
  { start: [5, 11, 9], bends: [-2, 2, -3] },
  { start: [8, 5, 2], bends: [3, -3, 1] }
];
const radii = [28, 82, 139, 202];
const solved = new Set();
let starts;

function append(group, name, attributes) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  get(group).append(node);
  return node;
}

function point(hour, radius) {
  const angle = hour * Math.PI / 6;
  return [radius * Math.sin(angle), -radius * Math.cos(angle)];
}

for (let hour = 0; hour < 12; hour++) {
  append('glass', 'use', { href: '#petals', transform: `rotate(${hour * 30})` });
  const [x,y] = point(hour, 226);
  append('marks', 'text', { x, y }).textContent = hour || 12;
}

function draw(changed) {
  const { bends } = windows[chooser.selectedIndex];
  const ends = starts.map((hour, i) => (hour + bends[i] + 12) % 12);
  get('paths').replaceChildren();
  let joined = 0;
  bands.forEach((band, i) => {
    const from = starts[i];
    const to = ends[i];
    const arc = (radii[i] + radii[i+1]) / 2;
    const path = `M${point(from, radii[i])} L${point(from, arc)} A${arc} ${arc} 0 0 ${bends[i] > 0 ? 1 : 0} ${point(to, arc)} L${point(to, radii[i+1])}`;
    append('paths', 'path', { d: path, class: 'border' });
    append('paths', 'path', { d: path, class: 'thread' });
    const connected = to === (starts[i+1] ?? 0);
    if (connected) joined++;
    const [cx,cy] = point(to, radii[i+1]);
    append('paths', 'circle', { cx, cy, r: 6, class: connected ? 'join' : 'end' });
    band.querySelector('span').textContent = `${from || 12} to ${to || 12}`;
  });
  const update = changed ? `${changed.innerText.replace(/\s+/g, ' ')}. ` : '';
  get('result').textContent = update + `${joined} of 3 connections made.`;
  if (joined === 3) {
    solved.add(chooser.value);
    get('result').textContent = `${chooser.value} complete. The path reaches 12.`;
    get('count').textContent = `${solved.size} of 3 joined`;
  }
}

function reset() {
  starts = [...windows[chooser.selectedIndex].start];
  draw();
}
bands.forEach((band, i) => {
  band.querySelectorAll('button').forEach((button, side) => {
    button.onclick = () => {
      starts[i] = (starts[i] + (side ? 1 : 11)) % 12;
      draw(band.querySelector('div'));
    };
  });
});
get('light').onclick = event => {
  const amber = document.body.classList.toggle('amber');
  event.currentTarget.textContent = amber ? 'Use violet glass' : 'Use amber glass';
};
get('reset').onclick = reset;
chooser.onchange = reset;
reset();

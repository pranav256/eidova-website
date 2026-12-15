const a = document.querySelector('#a');
const b = document.querySelector('#b');
const target = document.querySelector('#target');
const markers = [[45,45],[60,30],[30,60]];
function intersect(left, right) {
  const slopeA = Math.tan(left * Math.PI / 180);
  const slopeB = Math.tan(right * Math.PI / 180);
  const east = 100 * slopeB / (slopeA + slopeB);
  return {east, north:east * slopeA};
}
function coordinates(point) {
  return point.east.toFixed(1) + ' m east, ' + point.north.toFixed(1) + ' m north';
}
function plot(id, point) {
  const dot = document.querySelector(id);
  const x = 60 + 3.6 * point.east;
  const y = 346 - 3.6 * point.north;
  dot.setAttribute('cx', x);
  dot.setAttribute('cy', y);
  return {x,y};
}
function update() {
  const goal = intersect(...markers[target.selectedIndex]);
  const hit = intersect(a.valueAsNumber,b.valueAsNumber);
  plot('#goal', goal);
  const {x,y} = plot('#mark', hit);
  document.querySelector('#rays').setAttribute('d', 'M60 346L' + x + ' ' + y + 'L420 346');
  document.querySelector('#drop').setAttribute('d', 'M' + x + ' ' + y + 'V346');
  document.querySelector('#alpha').textContent = a.value + '°';
  document.querySelector('#beta').textContent = b.value + '°';
  a.setAttribute('aria-valuetext', a.value + ' degrees');
  b.setAttribute('aria-valuetext', b.value + ' degrees');
  document.querySelector('#aim').textContent = coordinates(goal);
  document.querySelector('#reading').textContent = coordinates(hit);
  const distance = Math.hypot(hit.east - goal.east, hit.north - goal.north);
  document.querySelector('#result').textContent = distance <= 1 ? 'Marker found within one metre.' : distance.toFixed(1) + ' m from the marker.';
}
function reset() {
  a.value = a.defaultValue;
  b.value = b.defaultValue;
  update();
}
a.oninput = b.oninput = update;
target.onchange = reset;
document.querySelector('button').onclick = reset;
update();

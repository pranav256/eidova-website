const get = id => document.getElementById(id);
const radians = degrees => degrees * Math.PI / 180;
const radius = 168;
for (let angle = 0; angle < 90; angle += 15) {
  const offset = radius * Math.sin(radians(angle));
  const half = radius * Math.cos(radians(angle));
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', 'M-' + half + ' ' + offset + 'h' + half * 2 + 'M-' + half + ' -' + offset + 'h' + half * 2 + 'M0 -168a' + offset + ' 168 0 0 1 0 336a' + offset + ' 168 0 0 1 0 -336');
  get('grid').append(path);
}
const latitude = n => Math.abs(n) + '°' + (n ? n > 0 ? ' N' : ' S' : '');
const longitude = n => Math.abs(n) + '°' + (n && Math.abs(n) !== 180 ? n > 0 ? ' E' : ' W' : '');
const across = n => n < 0 ? n + 180 : n - 180;
function plot() {
  const lat = get('lat').valueAsNumber;
  const lon = get('lon').valueAsNumber;
  const x = radius * Math.cos(radians(lat)) * Math.sin(radians(lon));
  const y = -radius * Math.sin(radians(lat));
  for (const [id, sign] of [['origin', 1], ['opposite', -1]]) {
    get(id).setAttribute('cx', sign * x);
    get(id).setAttribute('cy', sign * y);
  }
  get('axis').setAttribute('d', 'M' + x + ' ' + y + 'L' + -x + ' ' + -y);
  get('north').textContent = latitude(lat);
  get('east').textContent = longitude(lon);
  get('pair').value = latitude(-lat) + String.fromCharCode(10) + longitude(across(lon));
  get('desc').textContent = latitude(lat) + ', ' + longitude(lon) + ' opposite ' + get('pair').value;
  get('lat').setAttribute('aria-valuetext', latitude(lat));
  get('lon').setAttribute('aria-valuetext', longitude(lon));
}
get('lat').oninput = plot;
get('lon').oninput = plot;
get('swap').onclick = () => {
  get('lat').value = -get('lat').valueAsNumber;
  get('lon').value = across(get('lon').valueAsNumber);
  plot();
};
plot();

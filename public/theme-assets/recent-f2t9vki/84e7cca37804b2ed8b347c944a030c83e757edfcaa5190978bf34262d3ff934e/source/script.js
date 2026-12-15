const count = document.querySelector('#count');
const jump = document.querySelector('#jump');
const progress = document.querySelector('#progress');
const ring = document.querySelector('#ring');
const save = document.querySelector('#save');
const advance = document.querySelector('#advance');
let pins, route;

function wind() {
  const n = Number(count.value);
  jump.max = n / 2 - 1;
  const step = Number(jump.value);
  document.querySelector('#gap').value = step;
  pins = Array.from({length:n}, (_, i) => {
    const angle = 2 * Math.PI * i / n;
    return [320 + 278 * Math.sin(angle), 320 - 278 * Math.cos(angle)].map(x => x.toFixed(2));
  });
  route = [0];
  do { route.push((route.at(-1) + step) % n); } while (route.at(-1) !== 0);
  progress.max = route.length - 1;
  progress.value = progress.max;
  document.querySelector('#order').textContent = route.map(i => i + 1).join(' → ');
  document.querySelector('#pins').innerHTML = pins.map(([x,y],i) => {
    const label = i % (n / 12) === 0 ? `<text x="${320 + (x-320)*1.095}" y="${320 + (y-320)*1.095}" font-size="15" font-family="Arial,sans-serif" dominant-baseline="middle" text-anchor="middle">${i+1}</text>` : '';
    return `<circle cx="${x}" cy="${y}" r="${i===0?6:3.5}"/>${label}`;
  }).join('');
  draw();
}

function draw() {
  const end = Number(progress.value);
  const path = route.slice(0,end + 1).map(i => pins[i].join(',')).join(' ');
  document.querySelector('#strings').innerHTML = `<polyline points="${path}"/><polyline points="${pins[route[end-1]]} ${pins[route[end]]}" stroke-width="4"/>`;
  document.querySelector('#total').value = `${end} of ${progress.max}`;
  advance.disabled = end === route.length - 1;
  const message = `Pin ${route[end-1]+1} to pin ${route[end]+1}. ${advance.disabled ? 'Loop closed.' : `Next pin ${route[end+1]+1}.`}`;
  document.querySelector('#direction').textContent = message;
  document.querySelector('#shape').textContent = `${pins.length} pins, ${end} segments. ${message}`;
  save.href = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(ring.outerHTML);
}

count.addEventListener('change', wind);
jump.addEventListener('input', wind);
progress.addEventListener('input', draw);
document.querySelector('#rewind').addEventListener('click', () => {
  progress.value = 1;
  draw();
});
advance.addEventListener('click', () => {
  progress.stepUp();
  draw();
});
wind();

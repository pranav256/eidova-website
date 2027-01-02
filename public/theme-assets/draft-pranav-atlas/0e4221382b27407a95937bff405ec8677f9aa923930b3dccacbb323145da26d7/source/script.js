const form = document.querySelector('form');
const aim = document.querySelector('#aim');
const weight = document.querySelector('#weight');
const curl = document.querySelector('#curl');
const route = document.querySelector('#route');
const runner = document.querySelector('#runner');
const marks = document.querySelector('#marks');
const slide = document.querySelector('#slide');
const message = document.querySelector('#message');
const list = document.querySelector('ol');
const results = [];
let frame;

function line() {
  const offset = aim.valueAsNumber;
  const x = 407 + 3 * weight.valueAsNumber;
  const y = 180 + offset + Number(curl.value);
  document.querySelector('#offset').value = offset ? `${Math.abs(offset)} ${offset < 0 ? 'up' : 'down'}` : 'Centre';
  document.querySelector('#power').value = weight.value;
  route.setAttribute('d', `M84 180Q${(84 + x) / 2} ${180 + offset} ${x} ${y}`);
  return {x,y};
}
function lock(disabled) {
  for (const control of [aim, weight, curl, slide]) control.disabled = disabled;
}
function finish({x,y}) {
  const distance = Math.round(Math.hypot(x - 617, y - 180));
  const rank = results.push(distance);
  const best = Math.min(...results);
  const label = distance === 0 ? 'Dead centre' : distance <= 22 ? 'On the button' : distance <= 122 ? 'In the house' : 'Outside the house';
  const item = document.createElement('li');
  item.textContent = `${label} · ${distance} units from centre`;
  list.append(item);
  document.querySelector('#empty').hidden = true;
  document.querySelector('#best').textContent = `Best distance · ${best}`;
  const nearby = [...marks.children].find(mark => Math.hypot(x - mark.getAttribute('x'), y - mark.getAttribute('y')) < 30);
  if (nearby) nearby.textContent += `·${rank}`;
  else {
    const mark = document.createElementNS(runner.namespaceURI,'text');
    mark.setAttribute('x', x);
    mark.setAttribute('y', y);
    mark.textContent = rank;
    marks.append(mark);
  }
  document.querySelector('#turn').textContent = rank === 3 ? 'End complete' : `Stone ${rank + 1} of 3`;
  runner.setAttribute('transform', 'translate(84 180)');
  message.textContent = rank === 3 ? `End complete. Best stone ${results.indexOf(best) + 1} finished ${best} units from centre.` : `${label}. Stone ${rank} stopped ${distance} units from centre.`;
  if (rank === 3) {
    runner.style.visibility = route.style.visibility = 'hidden';
    document.querySelector('#again').focus({preventScroll:true});
  } else {
    lock(false);
    slide.focus({preventScroll:true});
  }
}
form.addEventListener('input', line);
form.addEventListener('submit', event => {
  event.preventDefault();
  if (slide.disabled) return;
  lock(true);
  const endpoint = line();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    finish(endpoint);
    return;
  }
  const length = route.getTotalLength();
  const start = performance.now();
  function glide(now) {
    const elapsed = Math.min(1, Math.max(0, (now - start) / 1050));
    const point = route.getPointAtLength(length * (1 - (1 - elapsed) ** 2));
    runner.setAttribute('transform', `translate(${point.x} ${point.y}) rotate(${elapsed * Number(curl.value) * 6})`);
    if (elapsed < 1) frame = requestAnimationFrame(glide);
    else finish(endpoint);
  }
  frame = requestAnimationFrame(glide);
});
document.querySelector('#again').addEventListener('click', () => {
  cancelAnimationFrame(frame);
  lock(false);
  form.reset();
  results.length = 0;
  marks.replaceChildren();
  list.replaceChildren();
  runner.style.visibility = route.style.visibility = 'visible';
  runner.setAttribute('transform','translate(84 180)');
  document.querySelector('#empty').hidden = false;
  document.querySelector('#turn').textContent = 'Stone 1 of 3';
  document.querySelector('#best').textContent = 'Best finish pending';
  message.textContent = 'Fresh ice. Set the first stone.';
  line();
  aim.focus({preventScroll:true});
});
const scheme = matchMedia('(prefers-color-scheme: dark)');
function appearance() {
  document.documentElement.dataset.mode = new URLSearchParams(location.search).get('mode') || (scheme.matches ? 'dark' : 'light');
}
scheme.addEventListener('change', appearance);
appearance();
line();
